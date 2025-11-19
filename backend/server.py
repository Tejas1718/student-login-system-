from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get("SECRET_KEY", "your-secret-key-change-this-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

# User Models
class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: str  # admin, teacher, student

class UserCreate(UserBase):
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserInDB(User):
    password_hash: str

# Auth Models
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User

# Student Models
class StudentCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    roll_number: str
    class_name: str
    department: str

class Student(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    roll_number: str
    class_name: str
    department: str
    name: str
    email: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Teacher Models
class TeacherCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    department: str

class Teacher(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    department: str
    name: str
    email: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Subject Models
class SubjectCreate(BaseModel):
    name: str
    code: str
    teacher_id: str
    class_name: str

class Subject(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    code: str
    teacher_id: str
    teacher_name: Optional[str] = None
    class_name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Attendance Models
class AttendanceMarkRequest(BaseModel):
    subject_id: str
    date: str  # YYYY-MM-DD
    students: List[dict]  # [{"student_id": "id", "status": "present/absent"}]

class Attendance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    student_name: Optional[str] = None
    subject_id: str
    subject_name: Optional[str] = None
    date: str
    status: str  # present, absent
    marked_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user_doc is None:
        raise credentials_exception
    
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return User(**user_doc)

async def get_current_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized. Admin access required.")
    return current_user

async def get_current_teacher_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "teacher":
        raise HTTPException(status_code=403, detail="Not authorized. Teacher access required.")
    return current_user

async def get_current_student_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Not authorized. Student access required.")
    return current_user

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=User)
async def register(user_create: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_create.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_dict = user_create.model_dump()
    password = user_dict.pop("password")
    user_obj = User(**user_dict)
    user_in_db = UserInDB(**user_obj.model_dump(), password_hash=hash_password(password))
    
    doc = user_in_db.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    return user_obj

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(login_req: LoginRequest):
    user_doc = await db.users.find_one({"email": login_req.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(login_req.password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Create access token
    access_token = create_access_token(data={"sub": user_doc["id"]})
    
    # Remove password_hash and convert datetime
    user_doc.pop("password_hash", None)
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**user_doc)
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user
    )

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ==================== ADMIN ROUTES ====================

@api_router.post("/admin/students", response_model=Student)
async def create_student(student_create: StudentCreate, current_user: User = Depends(get_current_admin_user)):
    # Check if user exists
    existing_user = await db.users.find_one({"email": student_create.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user account
    user_create = UserCreate(
        name=student_create.name,
        email=student_create.email,
        password=student_create.password,
        role="student"
    )
    user_dict = user_create.model_dump()
    password = user_dict.pop("password")
    user_obj = User(**user_dict)
    user_in_db = UserInDB(**user_obj.model_dump(), password_hash=hash_password(password))
    
    user_doc = user_in_db.model_dump()
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    await db.users.insert_one(user_doc)
    
    # Create student profile
    student_obj = Student(
        user_id=user_obj.id,
        roll_number=student_create.roll_number,
        class_name=student_create.class_name,
        department=student_create.department,
        name=student_create.name,
        email=student_create.email
    )
    
    student_doc = student_obj.model_dump()
    student_doc['created_at'] = student_doc['created_at'].isoformat()
    await db.students.insert_one(student_doc)
    
    return student_obj

@api_router.get("/admin/students", response_model=List[Student])
async def get_students(current_user: User = Depends(get_current_admin_user)):
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    for student in students:
        if isinstance(student.get('created_at'), str):
            student['created_at'] = datetime.fromisoformat(student['created_at'])
    return students

@api_router.delete("/admin/students/{student_id}")
async def delete_student(student_id: str, current_user: User = Depends(get_current_admin_user)):
    student = await db.students.find_one({"id": student_id})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Delete user account
    await db.users.delete_one({"id": student["user_id"]})
    # Delete student profile
    await db.students.delete_one({"id": student_id})
    
    return {"message": "Student deleted successfully"}

@api_router.post("/admin/teachers", response_model=Teacher)
async def create_teacher(teacher_create: TeacherCreate, current_user: User = Depends(get_current_admin_user)):
    # Check if user exists
    existing_user = await db.users.find_one({"email": teacher_create.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user account
    user_create = UserCreate(
        name=teacher_create.name,
        email=teacher_create.email,
        password=teacher_create.password,
        role="teacher"
    )
    user_dict = user_create.model_dump()
    password = user_dict.pop("password")
    user_obj = User(**user_dict)
    user_in_db = UserInDB(**user_obj.model_dump(), password_hash=hash_password(password))
    
    user_doc = user_in_db.model_dump()
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    await db.users.insert_one(user_doc)
    
    # Create teacher profile
    teacher_obj = Teacher(
        user_id=user_obj.id,
        department=teacher_create.department,
        name=teacher_create.name,
        email=teacher_create.email
    )
    
    teacher_doc = teacher_obj.model_dump()
    teacher_doc['created_at'] = teacher_doc['created_at'].isoformat()
    await db.teachers.insert_one(teacher_doc)
    
    return teacher_obj

@api_router.get("/admin/teachers", response_model=List[Teacher])
async def get_teachers(current_user: User = Depends(get_current_admin_user)):
    teachers = await db.teachers.find({}, {"_id": 0}).to_list(1000)
    for teacher in teachers:
        if isinstance(teacher.get('created_at'), str):
            teacher['created_at'] = datetime.fromisoformat(teacher['created_at'])
    return teachers

@api_router.delete("/admin/teachers/{teacher_id}")
async def delete_teacher(teacher_id: str, current_user: User = Depends(get_current_admin_user)):
    teacher = await db.teachers.find_one({"id": teacher_id})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    # Delete user account
    await db.users.delete_one({"id": teacher["user_id"]})
    # Delete teacher profile
    await db.teachers.delete_one({"id": teacher_id})
    
    return {"message": "Teacher deleted successfully"}

@api_router.post("/admin/subjects", response_model=Subject)
async def create_subject(subject_create: SubjectCreate, current_user: User = Depends(get_current_admin_user)):
    # Verify teacher exists
    teacher = await db.teachers.find_one({"id": subject_create.teacher_id})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    subject_obj = Subject(
        name=subject_create.name,
        code=subject_create.code,
        teacher_id=subject_create.teacher_id,
        teacher_name=teacher.get("name"),
        class_name=subject_create.class_name
    )
    
    subject_doc = subject_obj.model_dump()
    subject_doc['created_at'] = subject_doc['created_at'].isoformat()
    await db.subjects.insert_one(subject_doc)
    
    return subject_obj

@api_router.get("/admin/subjects", response_model=List[Subject])
async def get_subjects(current_user: User = Depends(get_current_admin_user)):
    subjects = await db.subjects.find({}, {"_id": 0}).to_list(1000)
    for subject in subjects:
        if isinstance(subject.get('created_at'), str):
            subject['created_at'] = datetime.fromisoformat(subject['created_at'])
    return subjects

@api_router.delete("/admin/subjects/{subject_id}")
async def delete_subject(subject_id: str, current_user: User = Depends(get_current_admin_user)):
    result = await db.subjects.delete_one({"id": subject_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Subject not found")
    return {"message": "Subject deleted successfully"}

@api_router.get("/admin/attendance/all")
async def get_all_attendance(current_user: User = Depends(get_current_admin_user)):
    attendance_records = await db.attendance.find({}, {"_id": 0}).to_list(10000)
    for record in attendance_records:
        if isinstance(record.get('created_at'), str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
    return attendance_records

# ==================== TEACHER ROUTES ====================

@api_router.get("/teacher/subjects", response_model=List[Subject])
async def get_teacher_subjects(current_user: User = Depends(get_current_teacher_user)):
    # Get teacher profile
    teacher = await db.teachers.find_one({"user_id": current_user.id})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher profile not found")
    
    # Get subjects assigned to this teacher
    subjects = await db.subjects.find({"teacher_id": teacher["id"]}, {"_id": 0}).to_list(1000)
    for subject in subjects:
        if isinstance(subject.get('created_at'), str):
            subject['created_at'] = datetime.fromisoformat(subject['created_at'])
    return subjects

@api_router.get("/teacher/students")
async def get_students_by_class(class_name: str, current_user: User = Depends(get_current_teacher_user)):
    students = await db.students.find({"class_name": class_name}, {"_id": 0}).to_list(1000)
    for student in students:
        if isinstance(student.get('created_at'), str):
            student['created_at'] = datetime.fromisoformat(student['created_at'])
    return students

@api_router.post("/teacher/attendance")
async def mark_attendance(attendance_req: AttendanceMarkRequest, current_user: User = Depends(get_current_teacher_user)):
    # Get teacher profile
    teacher = await db.teachers.find_one({"user_id": current_user.id})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher profile not found")
    
    # Verify subject belongs to this teacher
    subject = await db.subjects.find_one({"id": attendance_req.subject_id})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    if subject["teacher_id"] != teacher["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to mark attendance for this subject")
    
    # Delete existing attendance for this date and subject (to allow re-marking)
    await db.attendance.delete_many({
        "subject_id": attendance_req.subject_id,
        "date": attendance_req.date
    })
    
    # Mark attendance for all students
    attendance_records = []
    for student_data in attendance_req.students:
        student = await db.students.find_one({"id": student_data["student_id"]})
        if student:
            attendance_obj = Attendance(
                student_id=student_data["student_id"],
                student_name=student.get("name"),
                subject_id=attendance_req.subject_id,
                subject_name=subject.get("name"),
                date=attendance_req.date,
                status=student_data["status"],
                marked_by=teacher["id"]
            )
            
            attendance_doc = attendance_obj.model_dump()
            attendance_doc['created_at'] = attendance_doc['created_at'].isoformat()
            attendance_records.append(attendance_doc)
    
    if attendance_records:
        await db.attendance.insert_many(attendance_records)
    
    return {"message": f"Attendance marked for {len(attendance_records)} students", "count": len(attendance_records)}

@api_router.get("/teacher/attendance/report")
async def get_attendance_report(subject_id: str, current_user: User = Depends(get_current_teacher_user)):
    # Get teacher profile
    teacher = await db.teachers.find_one({"user_id": current_user.id})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher profile not found")
    
    # Verify subject
    subject = await db.subjects.find_one({"id": subject_id})
    if not subject or subject["teacher_id"] != teacher["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get all attendance for this subject
    attendance_records = await db.attendance.find({"subject_id": subject_id}, {"_id": 0}).to_list(10000)
    
    for record in attendance_records:
        if isinstance(record.get('created_at'), str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
    
    return attendance_records

# ==================== STUDENT ROUTES ====================

@api_router.get("/student/profile")
async def get_student_profile(current_user: User = Depends(get_current_student_user)):
    student = await db.students.find_one({"user_id": current_user.id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    
    if isinstance(student.get('created_at'), str):
        student['created_at'] = datetime.fromisoformat(student['created_at'])
    
    return student

@api_router.get("/student/subjects")
async def get_student_subjects(current_user: User = Depends(get_current_student_user)):
    # Get student profile
    student = await db.students.find_one({"user_id": current_user.id})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    
    # Get subjects for student's class
    subjects = await db.subjects.find({"class_name": student["class_name"]}, {"_id": 0}).to_list(1000)
    for subject in subjects:
        if isinstance(subject.get('created_at'), str):
            subject['created_at'] = datetime.fromisoformat(subject['created_at'])
    return subjects

@api_router.get("/student/attendance")
async def get_student_attendance(current_user: User = Depends(get_current_student_user)):
    # Get student profile
    student = await db.students.find_one({"user_id": current_user.id})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    
    # Get all attendance records for this student
    attendance_records = await db.attendance.find({"student_id": student["id"]}, {"_id": 0}).to_list(10000)
    
    for record in attendance_records:
        if isinstance(record.get('created_at'), str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
    
    return attendance_records

@api_router.get("/student/percentage")
async def get_student_percentage(current_user: User = Depends(get_current_student_user)):
    # Get student profile
    student = await db.students.find_one({"user_id": current_user.id})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    
    # Get all attendance records
    attendance_records = await db.attendance.find({"student_id": student["id"]}, {"_id": 0}).to_list(10000)
    
    # Calculate percentage per subject
    subject_stats = {}
    for record in attendance_records:
        subject_id = record["subject_id"]
        if subject_id not in subject_stats:
            subject_stats[subject_id] = {
                "subject_name": record.get("subject_name", "Unknown"),
                "total": 0,
                "present": 0
            }
        subject_stats[subject_id]["total"] += 1
        if record["status"] == "present":
            subject_stats[subject_id]["present"] += 1
    
    # Calculate percentages
    result = []
    overall_total = 0
    overall_present = 0
    
    for subject_id, stats in subject_stats.items():
        percentage = (stats["present"] / stats["total"] * 100) if stats["total"] > 0 else 0
        result.append({
            "subject_id": subject_id,
            "subject_name": stats["subject_name"],
            "total_classes": stats["total"],
            "attended": stats["present"],
            "percentage": round(percentage, 2)
        })
        overall_total += stats["total"]
        overall_present += stats["present"]
    
    overall_percentage = (overall_present / overall_total * 100) if overall_total > 0 else 0
    
    return {
        "subjects": result,
        "overall": {
            "total_classes": overall_total,
            "attended": overall_present,
            "percentage": round(overall_percentage, 2)
        }
    }

# ==================== COMMON ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Attendance Management System API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
