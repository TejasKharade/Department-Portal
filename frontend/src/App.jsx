import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import ChangePasswordPage from "./pages/ChangePasswordPage.jsx";
import StudentDashboard from "./pages/StudentDashboard.jsx";
import StudentCoursesPage from "./pages/StudentCoursesPage.jsx";
import StudentCourseSyllabusPage from "./pages/StudentCourseSyllabusPage.jsx";
import StudentNoticesPage from "./pages/StudentNoticesPage.jsx";
import StudentStudyMaterialsPage from "./pages/StudyMaterialsPage.jsx";
import StudentLeaveRequestsPage from "./pages/StudentLeaveRequestsPage.jsx";
import StudentLabAssignmentsPage from "./pages/StudentLabAssignmentsPage.jsx";
import FacultyDashboard from "./pages/FacultyDashboard.jsx";
import FacultyLeaveRequestsPage from "./pages/FacultyLeaveRequestsPage.jsx";
import FacultyNoticesPage from "./pages/FacultyNoticesPage.jsx";
import FacultyStudyMaterialsPage from "./pages/FacultyStudyMaterialsPage.jsx";
import FacultyLabAssignmentsPage from "./pages/FacultyLabAssignmentsPage.jsx";
import FacultyAssignmentSubmissionsPage from "./pages/FacultyAssignmentSubmissionsPage.jsx";
import ThemeToggle from "./Components/ThemeToggle.jsx";
import StudentAchievementsPage from "./pages/StudentAchievementsPage.jsx";
import FacultyAchievementsPage from "./pages/FacultyAchievementsPage.jsx";


function PagePlaceholder({ title, role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate(`/login/${role}`, { replace: true });
  }

  return (
    <main>
      <h1>{title}</h1>
      <p>
        Signed in as {user?.name || user?.prn || user?.facultyId || role}.
      </p>

      <button type="button" onClick={handleLogout}>
        Sign out
      </button>

      <p>
        <Link to="/change-password">Change password</Link>
      </p>

      <nav aria-label="Preview routes">
        <Link to="/login/student">Student login</Link>{" | "}
        <Link to="/login/faculty">Faculty login</Link>{" | "}
        <Link to="/student">Student portal</Link>{" | "}
        <Link to="/faculty">Faculty portal</Link>
      </nav>
    </main>
  );
}

 

function FacultySectionPlaceholder({ title }) {
  return (
    <main>
      <p>
        <Link to="/faculty">← Back to faculty dashboard</Link>
      </p>
      <h1>{title}</h1>
      <p>This section will be built as its own page.</p>
    </main>
  );
}

function App() {
  return (
    <>
    <ThemeToggle />
    <Routes>
      <Route path="/" element={<Navigate to="/login/student" replace />} />
      <Route
        path="/login/student"
        element={<LoginPage role="student" />}
        />
      <Route
        path="/login/faculty"
        element={<LoginPage role="faculty" />}
        />
      <Route
        path="/student"
        element={<StudentDashboard />}
      />
      <Route
        path="/student/courses"
        element={<StudentCoursesPage />}
      />
      <Route path="/student/courses/:courseCode/syllabus" element={<StudentCourseSyllabusPage />} />
      <Route
        path="/student/notices"
        element={<StudentNoticesPage />}
      />
      <Route
        path="/student/study-materials"
        element={<StudentStudyMaterialsPage />}
      />
      <Route
        path="/student/study-materials/:courseCode"
        element={<StudentStudyMaterialsPage />}
      />
      <Route
        path="/student/leave-requests"
        element={<StudentLeaveRequestsPage />}
      />
      <Route
        path="/student/lab-assignments"
        element={<StudentLabAssignmentsPage />}
      />
      <Route path="/faculty" element={<FacultyDashboard />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route path="/student/achievements" element={<StudentAchievementsPage />} />
      <Route path="/faculty/achievements" element={<FacultyAchievementsPage />} />

        <Route
        path="/faculty/leave-requests"
        element={<FacultyLeaveRequestsPage />}
        />
        <Route
        path="/faculty/notices"
        element={<FacultyNoticesPage />}
        />
        <Route
        path="/faculty/study-materials"
        element={<FacultyStudyMaterialsPage />}
        />      
        <Route
        path="/faculty/lab-assignments"
        element={<FacultyLabAssignmentsPage />}
        />
      <Route
        path="/faculty/lab-assignments/:assignmentId/submissions"
        element={<FacultyAssignmentSubmissionsPage />}
      />
 
      <Route path="*" element={<PagePlaceholder title="Page not found" />} />
    </Routes>
    </>
  );
}

export default App;
