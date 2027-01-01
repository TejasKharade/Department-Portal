import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import pictLogo from "../assets/pict-logo.png";
import "./FacultyDashboard.css";

const facultySections = [
  {
    number: "01",
    title: "Leave requests",
    description: "Review requests sent specifically to you.",
    path: "/faculty/leave-requests",
    label: "STUDENT SERVICES",
  },
  {
    number: "02",
    title: "Notices",
    description: "Publish and manage department announcements.",
    path: "/faculty/notices",
    label: "UPDATES",
  },
  {
    number: "03",
    title: "Study materials",
    description: "Share and manage resources for courses.",
    path: "/faculty/study-materials",
    label: "COURSE RESOURCES",
  },
  {
    number: "04",
    title: "Lab assignments",
    description: "Choose experiments, set deadlines, and post work to students.",
    path: "/faculty/lab-assignments",
    label: "PRACTICAL WORK",
  },
  {
    number: "05",
    title: "Student achievements",
    description: "Browse student records by category and download Excel reports.",
    path: "/faculty/achievements",
    label: "STUDENT RECORDS",
  },
];

function FacultyDashboard() {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();
  const [badges, setBadges] = useState({});

  useEffect(() => {
    if (!user?.facultyId) return undefined;
    let active = true;

    Promise.allSettled([
      apiRequest("/faculty/leave-requests/pending"),
      apiRequest("/faculty/achievements"),
    ]).then(([leaveRes, achRes]) => {
      if (!active) return;
      const next = {};
      if (leaveRes.status === "fulfilled") {
        const pendingCount = leaveRes.value?.count ?? leaveRes.value?.data?.length ?? 0;
        next["/faculty/leave-requests"] = pendingCount > 0
          ? { text: `${pendingCount} pending`, tone: "alert" }
          : { text: "All caught up", tone: "calm" };
      }
      if (achRes.status === "fulfilled") {
        const total = Object.values(achRes.value?.counts || {}).reduce((sum, n) => sum + Number(n || 0), 0);
        next["/faculty/achievements"] = {
          text: `${total} record${total === 1 ? "" : "s"}`,
          tone: "calm",
        };
      }
      setBadges(next);
    });

    return () => { active = false; };
  }, [user?.facultyId]);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate("/login/faculty", { replace: true });
    }
  }

  if (isLoading) {
    return (
      <main className="faculty-dashboard faculty-dashboard-state">
        <p>Loading your account…</p>
      </main>
    );
  }

  if (!user?.facultyId) {
    return (
      <main className="faculty-dashboard faculty-dashboard-state">
        <h1>Faculty portal</h1>
        <p>Sign in as faculty to open your portal.</p>
        <Link to="/login/faculty">Go to faculty login</Link>
      </main>
    );
  }

  return (
    <main className="faculty-dashboard">
      <header className="faculty-topbar">
        <Link className="faculty-brand" to="/faculty">
          <span className="faculty-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="portal-brand-text">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>

        <div className="faculty-account">
          <span className="faculty-avatar" aria-hidden="true">
            {user.name?.slice(0, 1).toUpperCase() || "F"}
          </span>
          <span className="faculty-account-identity">
            <span>Faculty name</span>
            <strong>{user.name}</strong>
          </span>
          <Link to="/change-password">Change password</Link>
          <button type="button" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </header>

      <section className="faculty-welcome">
        <div>
          <p className="faculty-kicker">FACULTY PORTAL</p>
          <h1>Welcome, {user.name}</h1>
          <p>Choose an area to manage your department work.</p>
        </div>
        <span className="faculty-id-badge">{user.facultyId}</span>
      </section>

      <section className="faculty-sections" aria-label="Faculty portal sections">
        {facultySections.map((section) => {
          const badge = badges[section.path];
          return (
            <Link
              className="faculty-section-card"
              key={section.path}
              to={section.path}
            >
              <span className="faculty-card-topline">
                <span className="faculty-card-number">{section.number}</span>
                <span className="faculty-card-label">{section.label}</span>
              </span>
              <span className="faculty-card-title">{section.title}</span>
              <span className="faculty-card-description content-description">
                {section.description}
              </span>
              {badge && (
                <span className={`faculty-card-badge faculty-card-badge--${badge.tone}`}>
                  {badge.text}
                </span>
              )}
              <span className="faculty-card-arrow" aria-hidden="true">→</span>
            </Link>
          );
        })}
      </section>
    </main>
  );
}

export default FacultyDashboard;
