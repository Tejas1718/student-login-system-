import React, { useState, useEffect } from 'react';
import './App.css';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetchCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchCurrentUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCurrentUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      localStorage.removeItem('token');
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setCurrentUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!token || !currentUser) {
    return <LoginPage setToken={setToken} setCurrentUser={setCurrentUser} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={currentUser} onLogout={handleLogout} />
      {currentUser.role === 'admin' && <AdminDashboard token={token} />}
      {currentUser.role === 'teacher' && <TeacherDashboard token={token} />}
      {currentUser.role === 'student' && <StudentDashboard token={token} />}
    </div>
  );
}

// ==================== LOGIN PAGE ====================
function LoginPage({ setToken, setCurrentUser }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, { email, password });
      const { access_token, user } = response.data;
      localStorage.setItem('token', access_token);
      setToken(access_token);
      setCurrentUser(user);
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-2 text-gray-800" data-testid="login-title">Attendance System</h1>
        <p className="text-center text-gray-600 mb-6">Student Attendance Management</p>
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your email"
              required
              data-testid="email-input"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your password"
              required
              data-testid="password-input"
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm" data-testid="error-message">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition disabled:bg-gray-400"
            data-testid="login-button"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="mt-6 p-4 bg-gray-50 rounded-md text-sm text-gray-600">
          <p className="font-semibold mb-2">Demo Credentials:</p>
          <p>Admin: admin@test.com / admin123</p>
          <p>Teacher: teacher@test.com / teacher123</p>
          <p>Student: student@test.com / student123</p>
        </div>
      </div>
    </div>
  );
}

// ==================== HEADER ====================
function Header({ user, onLogout }) {
  return (
    <header className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900" data-testid="header-title">Attendance System</h1>
          <p className="text-sm text-gray-500 capitalize" data-testid="user-role">{user.role} Dashboard</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-medium text-gray-900" data-testid="user-name">{user.name}</p>
            <p className="text-sm text-gray-500" data-testid="user-email">{user.email}</p>
          </div>
          <button
            onClick={onLogout}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition"
            data-testid="logout-button"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

// ==================== ADMIN DASHBOARD ====================
function AdminDashboard({ token }) {
  const [activeTab, setActiveTab] = useState('students');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            {['students', 'teachers', 'subjects', 'attendance'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-6 text-sm font-medium capitalize ${
                  activeTab === tab
                    ? 'border-b-2 border-blue-500 text-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                data-testid={`tab-${tab}`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'students' && <ManageStudents token={token} />}
          {activeTab === 'teachers' && <ManageTeachers token={token} />}
          {activeTab === 'subjects' && <ManageSubjects token={token} />}
          {activeTab === 'attendance' && <ViewAllAttendance token={token} />}
        </div>
      </div>
    </div>
  );
}

function ManageStudents({ token }) {
  const [students, setStudents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', roll_number: '', class_name: '', department: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await axios.get(`${API}/admin/students`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStudents(response.data);
    } catch (error) {
      console.error('Failed to fetch students:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await axios.post(`${API}/admin/students`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFormData({ name: '', email: '', password: '', roll_number: '', class_name: '', department: '' });
      setShowForm(false);
      fetchStudents();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create student');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    
    try {
      await axios.delete(`${API}/admin/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchStudents();
    } catch (error) {
      alert('Failed to delete student');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold" data-testid="students-title">Manage Students</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          data-testid="add-student-button"
        >
          {showForm ? 'Cancel' : 'Add Student'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 p-4 rounded-md mb-6 grid grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Name"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="student-name-input"
          />
          <input
            type="email"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="student-email-input"
          />
          <input
            type="password"
            placeholder="Password"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="student-password-input"
          />
          <input
            type="text"
            placeholder="Roll Number"
            value={formData.roll_number}
            onChange={(e) => setFormData({...formData, roll_number: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="student-roll-input"
          />
          <input
            type="text"
            placeholder="Class (e.g., CSE-A)"
            value={formData.class_name}
            onChange={(e) => setFormData({...formData, class_name: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="student-class-input"
          />
          <input
            type="text"
            placeholder="Department"
            value={formData.department}
            onChange={(e) => setFormData({...formData, department: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="student-department-input"
          />
          {error && <div className="col-span-2 text-red-600 text-sm">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="col-span-2 bg-green-600 text-white py-2 rounded-md hover:bg-green-700 disabled:bg-gray-400"
            data-testid="submit-student-button"
          >
            {loading ? 'Creating...' : 'Create Student'}
          </button>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Roll No</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200" data-testid="students-table-body">
            {students.map((student) => (
              <tr key={student.id}>
                <td className="px-6 py-4 whitespace-nowrap">{student.name}</td>
                <td className="px-6 py-4 whitespace-nowrap">{student.email}</td>
                <td className="px-6 py-4 whitespace-nowrap">{student.roll_number}</td>
                <td className="px-6 py-4 whitespace-nowrap">{student.class_name}</td>
                <td className="px-6 py-4 whitespace-nowrap">{student.department}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button
                    onClick={() => handleDelete(student.id)}
                    className="text-red-600 hover:text-red-800"
                    data-testid="delete-student-button"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {students.length === 0 && (
          <div className="text-center py-8 text-gray-500" data-testid="no-students-message">No students found</div>
        )}
      </div>
    </div>
  );
}

function ManageTeachers({ token }) {
  const [teachers, setTeachers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', department: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      const response = await axios.get(`${API}/admin/teachers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTeachers(response.data);
    } catch (error) {
      console.error('Failed to fetch teachers:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await axios.post(`${API}/admin/teachers`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFormData({ name: '', email: '', password: '', department: '' });
      setShowForm(false);
      fetchTeachers();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create teacher');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this teacher?')) return;
    
    try {
      await axios.delete(`${API}/admin/teachers/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchTeachers();
    } catch (error) {
      alert('Failed to delete teacher');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold" data-testid="teachers-title">Manage Teachers</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          data-testid="add-teacher-button"
        >
          {showForm ? 'Cancel' : 'Add Teacher'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 p-4 rounded-md mb-6 grid grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Name"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="teacher-name-input"
          />
          <input
            type="email"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="teacher-email-input"
          />
          <input
            type="password"
            placeholder="Password"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="teacher-password-input"
          />
          <input
            type="text"
            placeholder="Department"
            value={formData.department}
            onChange={(e) => setFormData({...formData, department: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="teacher-department-input"
          />
          {error && <div className="col-span-2 text-red-600 text-sm">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="col-span-2 bg-green-600 text-white py-2 rounded-md hover:bg-green-700 disabled:bg-gray-400"
            data-testid="submit-teacher-button"
          >
            {loading ? 'Creating...' : 'Create Teacher'}
          </button>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200" data-testid="teachers-table-body">
            {teachers.map((teacher) => (
              <tr key={teacher.id}>
                <td className="px-6 py-4 whitespace-nowrap">{teacher.name}</td>
                <td className="px-6 py-4 whitespace-nowrap">{teacher.email}</td>
                <td className="px-6 py-4 whitespace-nowrap">{teacher.department}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button
                    onClick={() => handleDelete(teacher.id)}
                    className="text-red-600 hover:text-red-800"
                    data-testid="delete-teacher-button"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {teachers.length === 0 && (
          <div className="text-center py-8 text-gray-500" data-testid="no-teachers-message">No teachers found</div>
        )}
      </div>
    </div>
  );
}

function ManageSubjects({ token }) {
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', code: '', teacher_id: '', class_name: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSubjects();
    fetchTeachers();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await axios.get(`${API}/admin/subjects`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubjects(response.data);
    } catch (error) {
      console.error('Failed to fetch subjects:', error);
    }
  };

  const fetchTeachers = async () => {
    try {
      const response = await axios.get(`${API}/admin/teachers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTeachers(response.data);
    } catch (error) {
      console.error('Failed to fetch teachers:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await axios.post(`${API}/admin/subjects`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFormData({ name: '', code: '', teacher_id: '', class_name: '' });
      setShowForm(false);
      fetchSubjects();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create subject');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this subject?')) return;
    
    try {
      await axios.delete(`${API}/admin/subjects/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSubjects();
    } catch (error) {
      alert('Failed to delete subject');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold" data-testid="subjects-title">Manage Subjects</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          data-testid="add-subject-button"
        >
          {showForm ? 'Cancel' : 'Add Subject'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 p-4 rounded-md mb-6 grid grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Subject Name"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="subject-name-input"
          />
          <input
            type="text"
            placeholder="Subject Code"
            value={formData.code}
            onChange={(e) => setFormData({...formData, code: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="subject-code-input"
          />
          <select
            value={formData.teacher_id}
            onChange={(e) => setFormData({...formData, teacher_id: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="subject-teacher-select"
          >
            <option value="">Select Teacher</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Class (e.g., CSE-A)"
            value={formData.class_name}
            onChange={(e) => setFormData({...formData, class_name: e.target.value})}
            className="px-3 py-2 border rounded-md"
            required
            data-testid="subject-class-input"
          />
          {error && <div className="col-span-2 text-red-600 text-sm">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="col-span-2 bg-green-600 text-white py-2 rounded-md hover:bg-green-700 disabled:bg-gray-400"
            data-testid="submit-subject-button"
          >
            {loading ? 'Creating...' : 'Create Subject'}
          </button>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Teacher</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200" data-testid="subjects-table-body">
            {subjects.map((subject) => (
              <tr key={subject.id}>
                <td className="px-6 py-4 whitespace-nowrap">{subject.name}</td>
                <td className="px-6 py-4 whitespace-nowrap">{subject.code}</td>
                <td className="px-6 py-4 whitespace-nowrap">{subject.teacher_name || 'N/A'}</td>
                <td className="px-6 py-4 whitespace-nowrap">{subject.class_name}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button
                    onClick={() => handleDelete(subject.id)}
                    className="text-red-600 hover:text-red-800"
                    data-testid="delete-subject-button"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {subjects.length === 0 && (
          <div className="text-center py-8 text-gray-500" data-testid="no-subjects-message">No subjects found</div>
        )}
      </div>
    </div>
  );
}

function ViewAllAttendance({ token }) {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchAttendance = async () => {
    try {
      const response = await axios.get(`${API}/admin/attendance/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAttendance(response.data);
    } catch (error) {
      console.error('Failed to fetch attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6" data-testid="all-attendance-title">All Attendance Records</h2>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200" data-testid="attendance-table-body">
            {attendance.map((record) => (
              <tr key={record.id}>
                <td className="px-6 py-4 whitespace-nowrap">{record.date}</td>
                <td className="px-6 py-4 whitespace-nowrap">{record.student_name || 'N/A'}</td>
                <td className="px-6 py-4 whitespace-nowrap">{record.subject_name || 'N/A'}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    record.status === 'present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {record.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {attendance.length === 0 && (
          <div className="text-center py-8 text-gray-500" data-testid="no-attendance-message">No attendance records found</div>
        )}
      </div>
    </div>
  );
}

// ==================== TEACHER DASHBOARD ====================
function TeacherDashboard({ token }) {
  const [activeTab, setActiveTab] = useState('mark');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            {['mark', 'reports'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-6 text-sm font-medium capitalize ${
                  activeTab === tab
                    ? 'border-b-2 border-blue-500 text-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                data-testid={`teacher-tab-${tab}`}
              >
                {tab === 'mark' ? 'Mark Attendance' : 'View Reports'}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'mark' && <MarkAttendance token={token} />}
          {activeTab === 'reports' && <TeacherReports token={token} />}
        </div>
      </div>
    </div>
  );
}

function MarkAttendance({ token }) {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await axios.get(`${API}/teacher/subjects`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubjects(response.data);
    } catch (error) {
      console.error('Failed to fetch subjects:', error);
    }
  };

  const fetchStudents = async (className) => {
    try {
      const response = await axios.get(`${API}/teacher/students?class_name=${className}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStudents(response.data);
      // Initialize attendance as all present
      const initialAttendance = {};
      response.data.forEach(student => {
        initialAttendance[student.id] = 'present';
      });
      setAttendance(initialAttendance);
    } catch (error) {
      console.error('Failed to fetch students:', error);
    }
  };

  const handleSubjectChange = (subjectId) => {
    const subject = subjects.find(s => s.id === subjectId);
    setSelectedSubject(subject);
    if (subject) {
      fetchStudents(subject.class_name);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSubject) return;

    setLoading(true);
    try {
      const studentsData = Object.keys(attendance).map(studentId => ({
        student_id: studentId,
        status: attendance[studentId]
      }));

      await axios.post(`${API}/teacher/attendance`, {
        subject_id: selectedSubject.id,
        date: date,
        students: studentsData
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert('Attendance marked successfully!');
    } catch (error) {
      alert('Failed to mark attendance');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6" data-testid="mark-attendance-title">Mark Attendance</h2>
      
      <div className="mb-6 grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Select Subject</label>
          <select
            onChange={(e) => handleSubjectChange(e.target.value)}
            className="w-full px-3 py-2 border rounded-md"
            data-testid="select-subject"
          >
            <option value="">Choose a subject</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name} ({subject.code}) - {subject.class_name}
              </option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 border rounded-md"
            data-testid="attendance-date"
          />
        </div>
      </div>

      {selectedSubject && students.length > 0 && (
        <form onSubmit={handleSubmit}>
          <div className="bg-gray-50 p-4 rounded-md mb-4">
            <h3 className="font-medium mb-3">Students in {selectedSubject.class_name}</h3>
            <div className="space-y-2" data-testid="students-attendance-list">
              {students.map((student) => (
                <div key={student.id} className="flex items-center justify-between bg-white p-3 rounded-md">
                  <div>
                    <p className="font-medium">{student.name}</p>
                    <p className="text-sm text-gray-500">Roll: {student.roll_number}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAttendance({...attendance, [student.id]: 'present'})}
                      className={`px-4 py-2 rounded-md ${
                        attendance[student.id] === 'present'
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                      data-testid="mark-present"
                    >
                      Present
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttendance({...attendance, [student.id]: 'absent'})}
                      className={`px-4 py-2 rounded-md ${
                        attendance[student.id] === 'absent'
                          ? 'bg-red-600 text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                      data-testid="mark-absent"
                    >
                      Absent
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-md hover:bg-blue-700 disabled:bg-gray-400"
            data-testid="submit-attendance"
          >
            {loading ? 'Submitting...' : 'Submit Attendance'}
          </button>
        </form>
      )}

      {selectedSubject && students.length === 0 && (
        <div className="text-center py-8 text-gray-500">No students found in this class</div>
      )}
    </div>
  );
}

function TeacherReports({ token }) {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await axios.get(`${API}/teacher/subjects`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubjects(response.data);
    } catch (error) {
      console.error('Failed to fetch subjects:', error);
    }
  };

  const fetchReport = async (subjectId) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/teacher/attendance/report?subject_id=${subjectId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAttendance(response.data);
    } catch (error) {
      console.error('Failed to fetch report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubjectChange = (subjectId) => {
    setSelectedSubject(subjectId);
    if (subjectId) {
      fetchReport(subjectId);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6" data-testid="teacher-reports-title">Attendance Reports</h2>
      
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">Select Subject</label>
        <select
          value={selectedSubject}
          onChange={(e) => handleSubjectChange(e.target.value)}
          className="w-full px-3 py-2 border rounded-md"
          data-testid="select-report-subject"
        >
          <option value="">Choose a subject</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name} ({subject.code})
            </option>
          ))}
        </select>
      </div>

      {loading && <div>Loading...</div>}

      {!loading && attendance.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200" data-testid="teacher-report-table">
              {attendance.map((record) => (
                <tr key={record.id}>
                  <td className="px-6 py-4 whitespace-nowrap">{record.date}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{record.student_name || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      record.status === 'present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && selectedSubject && attendance.length === 0 && (
        <div className="text-center py-8 text-gray-500">No attendance records found</div>
      )}
    </div>
  );
}

// ==================== STUDENT DASHBOARD ====================
function StudentDashboard({ token }) {
  const [activeTab, setActiveTab] = useState('attendance');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            {['attendance', 'percentage'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-6 text-sm font-medium capitalize ${
                  activeTab === tab
                    ? 'border-b-2 border-blue-500 text-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                data-testid={`student-tab-${tab}`}
              >
                {tab === 'attendance' ? 'My Attendance' : 'Attendance Percentage'}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'attendance' && <StudentAttendance token={token} />}
          {activeTab === 'percentage' && <StudentPercentage token={token} />}
        </div>
      </div>
    </div>
  );
}

function StudentAttendance({ token }) {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchAttendance = async () => {
    try {
      const response = await axios.get(`${API}/student/attendance`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAttendance(response.data);
    } catch (error) {
      console.error('Failed to fetch attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6" data-testid="student-attendance-title">My Attendance Records</h2>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200" data-testid="student-attendance-table">
            {attendance.map((record) => (
              <tr key={record.id}>
                <td className="px-6 py-4 whitespace-nowrap">{record.date}</td>
                <td className="px-6 py-4 whitespace-nowrap">{record.subject_name || 'N/A'}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    record.status === 'present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {record.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {attendance.length === 0 && (
          <div className="text-center py-8 text-gray-500" data-testid="no-student-attendance">No attendance records found</div>
        )}
      </div>
    </div>
  );
}

function StudentPercentage({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPercentage();
  }, []);

  const fetchPercentage = async () => {
    try {
      const response = await axios.get(`${API}/student/percentage`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch percentage:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (!data) return <div>No data available</div>;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6" data-testid="student-percentage-title">Attendance Percentage</h2>
      
      {/* Overall Percentage Card */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6 rounded-lg mb-6">
        <h3 className="text-lg font-medium mb-2">Overall Attendance</h3>
        <div className="flex items-end gap-4">
          <div className="text-5xl font-bold" data-testid="overall-percentage">{data.overall.percentage}%</div>
          <div className="text-lg pb-2" data-testid="overall-stats">
            {data.overall.attended} / {data.overall.total_classes} classes
          </div>
        </div>
      </div>

      {/* Subject-wise Percentage */}
      <h3 className="text-lg font-semibold mb-4">Subject-wise Breakdown</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="subject-percentage-cards">
        {data.subjects.map((subject) => (
          <div key={subject.subject_id} className="border rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-2">{subject.subject_name}</h4>
            <div className="flex justify-between items-center">
              <span className="text-2xl font-bold text-blue-600">{subject.percentage}%</span>
              <span className="text-sm text-gray-500">
                {subject.attended} / {subject.total_classes} classes
              </span>
            </div>
            <div className="mt-2 bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${
                  subject.percentage >= 75 ? 'bg-green-500' : subject.percentage >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
                style={{ width: `${subject.percentage}%` }}
              ></div>
            </div>
          </div>
        ))}
      </div>

      {data.subjects.length === 0 && (
        <div className="text-center py-8 text-gray-500">No attendance data available</div>
      )}
    </div>
  );
}

export default App;
