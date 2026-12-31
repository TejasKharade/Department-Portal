import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import pictLogo from "../assets/pict-logo.png";
import "./StudentDashboard.css";

const studentSections = [
  {
    number: "01",
    title: "Courses",
    description: "View the courses available for your assigned track.",
    path: "/student/courses",
    label: "ACADEMICS",
  },
  {
    number: "02",
    title: "Notices",
    description: "Read department updates and important announcements.",
    path: "/student/notices",
    label: "UPDATES",
  },
  {
    number: "03",
    title: "Study materials",
    description: "Find learning resources shared for your courses.",
    path: "/student/study-materials",
    label: "RESOURCES",
  },
  {
    number: "04",
    title: "Lab assignments",
    description: "Review posted practical work and manage your submissions.",
    path: "/student/lab-assignments",
    label: "PRACTICAL WORK",
  },
  {
    number: "05",
    title: "Leave requests",
    description: "Create a request or check the status of one you sent.",
    path: "/student/leave-requests",
    label: "STUDENT SERVICES",
  },
  {
    number: "06",
    title: "Achievements",
    description: "Add internships, publications, hackathons and more.",
    path: "/student/achievements",
    label: "STUDENT RECORD",
  },
];

function StudentDashboard() {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();
  const [badges, setBadges] = useState({});

  useEffect(() => {
    if (!user?.prn) return undefined;
    let active = true;
    const prn = encodeURIComponent(user.prn);

    Promise.allSettled([
      apiRequest(`/students/${prn}/notices`),
      apiRequest(`/students/${prn}/lab-assignments`),
      apiRequest(`/students/${prn}/leave-requests`),
      apiRequest(`/students/${prn}/achievements`),
    ]).then(([noticesRes, labsRes, leaveRes, achRes]) => {
      if (!active) return;
      const next = {};
      if (noticesRes.status === "fulfilled") {
        const count = noticesRes.value?.count ?? noticesRes.value?.data?.length ?? 0;
        next["/student/notices"] = { text: `${count} active`, tone: "calm" };
      }
      if (labsRes.status === "fulfilled") {
        const count = labsRes.value?.count ?? labsRes.value?.data?.length ?? 0;
        next["/student/lab-assignments"] = {
          text: `${count} posted`,
          tone: count > 0 ? "alert" : "calm",
        };
      }
      if (leaveRes.status === "fulfilled") {
        const pending = (leaveRes.value?.data || []).filter((r) => r.status === "PENDING").length;
        if (pending > 0) {
          next["/student/leave-requests"] = { text: `${pending} pending`, tone: "alert" };
        }
      }
      if (achRes.status === "fulfilled") {
        const count = achRes.value?.data?.length ?? 0;
        next["/student/achievements"] = {
          text: `${count} saved`,
          tone: "calm",
        };
      }
      setBadges(next);
    });

    return () => { active = false; };
  }, [user?.prn]);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate("/login/student", { replace: true });
    }
  }

  if (isLoading) {
    return (
      <main className="student-dashboard student-dashboard-state">
        <p>Loading your account…</p>
      </main>
    );
  }

  if (!user?.prn) {
    return (
      <main className="student-dashboard student-dashboard-state">
        <h1>Student portal</h1>
        <p>Sign in as a student to open your portal.</p>
        <Link to="/login/student">Go to student login</Link>
      </main>
    );
  }

  const trackLabel =
    user.assignedTrack === "FDE_BDF" ? "FDE / BDF" : "IRT / 3DV";

  return (
    <main className="student-dashboard">
      <header className="student-topbar">
        <Link className="student-brand" to="/student">
          <span className="student-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="student-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>

        <div className="student-account">
          <span className="student-avatar" aria-hidden="true">{user.prn.slice(-2)}</span>
          <span className="student-account-identity">
            <span>Student PRN</span>
            <strong>{user.prn}</strong>
          </span>
          <Link to="/change-password">Change password</Link>
          <button type="button" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </header>

      <section className="student-welcome">
        <div>
          <p className="student-kicker">STUDENT PORTAL · SEMESTER 6</p>
          <h1>Welcome back</h1>
          <p>Choose a section to continue.</p>
        </div>
        <div className="track-pill">
          <span>Your assigned track</span>
          <strong>{trackLabel}</strong>
        </div>
      </section>

      <section className="student-sections" aria-label="Student portal sections">
        {studentSections.map((section) => {
          const badge = badges[section.path];
          return (
            <Link
              className="student-section-card"
              key={section.path}
              to={section.path}
            >
              <span className="section-card-topline">
                <span className="section-card-number">{section.number}</span>
                <span className="section-card-label">{section.label}</span>
              </span>
              <span className="section-card-title">{section.title}</span>
              <span className="section-card-description content-description">
                {section.description}
              </span>
              {badge && (
                <span className={`section-card-badge section-card-badge--${badge.tone}`}>
                  {badge.text}
                </span>
              )}
              <span className="section-card-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          );
        })}
      </section>
    </main>
  );
}

export default StudentDashboard;
