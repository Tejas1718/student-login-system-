# Student Attendance Management System

एक सरल और आसान Student Attendance Management System जो Python (FastAPI) और React में बनाया गया है।

## 🎯 Features

### 👨‍💼 Admin Dashboard
- Students को add/delete करना
- Teachers को add/delete करना  
- Subjects बनाना और manage करना
- सभी attendance records देखना

### 👨‍🏫 Teacher Dashboard
- Subjects के लिए attendance mark करना
- Date-wise attendance marking
- Attendance reports देखना
- अपने subjects और students को manage करना

### 👨‍🎓 Student Dashboard
- अपनी attendance records देखना
- Subject-wise attendance percentage
- Overall attendance percentage with progress bars
- Visual representation (green/yellow/red based on %)

## 🔑 Demo Credentials

### Admin
- Email: `admin@test.com`
- Password: `admin123`

### Teacher
- Email: `sharma@test.com`
- Password: `sharma123`

### Student
- Email: `rahul@test.com`
- Password: `rahul123`

## 🛠️ Tech Stack

### Backend
- **Framework:** FastAPI (Python)
- **Database:** MongoDB
- **Authentication:** JWT (JSON Web Tokens)
- **Password Hashing:** bcrypt

### Frontend
- **Framework:** React 19
- **Styling:** Tailwind CSS
- **HTTP Client:** Axios
- **UI Components:** Custom components with Radix UI

## 📁 Project Structure

```
/app
├── backend/
│   ├── server.py          # Main FastAPI application
│   ├── requirements.txt   # Python dependencies
│   └── .env              # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.js        # Main React application
│   │   ├── App.css       # Styles
│   │   └── index.js      # Entry point
│   ├── package.json      # Node dependencies
│   └── .env             # Frontend environment
└── PROJECT_INFO.md       # This file
```

## 🚀 API Endpoints

### Authentication
- `POST /api/auth/register` - New user registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user info

### Admin APIs
- `POST /api/admin/students` - Create student
- `GET /api/admin/students` - Get all students
- `DELETE /api/admin/students/{id}` - Delete student
- `POST /api/admin/teachers` - Create teacher
- `GET /api/admin/teachers` - Get all teachers
- `DELETE /api/admin/teachers/{id}` - Delete teacher
- `POST /api/admin/subjects` - Create subject
- `GET /api/admin/subjects` - Get all subjects
- `DELETE /api/admin/subjects/{id}` - Delete subject
- `GET /api/admin/attendance/all` - View all attendance

### Teacher APIs
- `GET /api/teacher/subjects` - Get teacher's subjects
- `GET /api/teacher/students?class_name=CSE-A` - Get students by class
- `POST /api/teacher/attendance` - Mark attendance
- `GET /api/teacher/attendance/report?subject_id=xxx` - Get attendance report

### Student APIs
- `GET /api/student/profile` - Get student profile
- `GET /api/student/subjects` - Get student's subjects
- `GET /api/student/attendance` - Get attendance records
- `GET /api/student/percentage` - Get attendance percentage

## 📊 Database Collections

1. **users** - All user accounts (admin, teacher, student)
2. **students** - Student profiles with roll number, class, department
3. **teachers** - Teacher profiles with department
4. **subjects** - Subjects with teacher assignment and class
5. **attendance** - Attendance records with date, status, student, subject

## 🎨 UI Features

- Clean and modern design with Tailwind CSS
- Responsive layout
- Tab-based navigation for different sections
- Color-coded attendance status (Present/Absent)
- Progress bars for attendance percentages
- Real-time data updates
- Form validation
- Error handling with user-friendly messages

## 💡 How to Use

### As Admin:
1. Login with admin credentials
2. Navigate to "Students" tab to add students
3. Navigate to "Teachers" tab to add teachers  
4. Navigate to "Subjects" tab to create subjects and assign teachers
5. View all attendance in "Attendance" tab

### As Teacher:
1. Login with teacher credentials
2. Go to "Mark Attendance" tab
3. Select your subject from dropdown
4. Mark students as Present/Absent
5. Submit attendance
6. View reports in "View Reports" tab

### As Student:
1. Login with student credentials
2. View your attendance records in "My Attendance" tab
3. Check attendance percentage in "Attendance Percentage" tab
4. See subject-wise breakdown with visual progress bars

## 🔐 Security Features

- Password hashing using bcrypt
- JWT-based authentication
- Role-based access control (Admin, Teacher, Student)
- Protected API endpoints
- Secure HTTP-only operations

## 🌟 Key Advantages Over Original Project

1. **Simpler Technology:** Web-based instead of Android app
2. **No Complex Setup:** No Firebase, no Android Studio needed
3. **Cross-Platform:** Works on any device with a browser
4. **Easier to Understand:** Clean Python code, straightforward React
5. **No Biometric Complexity:** Simple username/password login
6. **Quick Development:** Complete working system in minimal time

## 📝 Notes

- यह आपके college mini project का एक simplified web version है
- Original Android app की सभी core features included हैं
- Python और React में होने से समझना और modify करना आसान है
- MongoDB database locally run कर रहा है
- सभी APIs fully functional हैं और tested हैं

## 🎓 Perfect for:
- College mini projects
- Learning full-stack development
- Understanding REST APIs
- Database modeling practice
- React state management practice
- Authentication implementation

---
**Made with ❤️ using FastAPI + React + MongoDB**
