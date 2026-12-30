import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import "./LoginPage.css";
import { Link, useNavigate } from "react-router-dom";
import pictLogo from "../assets/pict-logo.png";

const roleDetails = {
  student: {
    heading: "Your learning, in one place.",
    description:
      "Access your courses, lab work, study materials, notices and leave requests.",
    label: "PRN",
    placeholder: "Enter your PRN",
  },
  faculty: {
    heading: "Your department, connected.",
    description:
      "Share course resources, publish notices and review student leave requests.",
    label: "Faculty ID",
    placeholder: "Enter your faculty ID",
  },
};

const cooldownStorageKey = "portalLoginCooldowns";

function readCooldowns() {
  try {
    return JSON.parse(sessionStorage.getItem(cooldownStorageKey) || "{}") || {};
  } catch {
    return {};
  }
}

function formatCountdown(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function LoginPage({ role }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldowns, setCooldowns] = useState(readCooldowns);
  const [now, setNow] = useState(Date.now);

  const accountKey = `${role}:${loginId.trim().toUpperCase()}`;
  const blockedUntil = Math.max(cooldowns.ip || 0, cooldowns[accountKey] || 0);
  const remaining = Math.max(0, Math.ceil((blockedUntil - now) / 1000));

  useEffect(() => {
    const end = Math.max(0, ...Object.values(cooldowns));
    if (end <= Date.now()) return undefined;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= end) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldowns]);

  const details = roleDetails[role];

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(role, loginId.trim(), password);
      navigate(role === "student" ? "/student" : "/faculty", {
        replace: true,
      });
    } catch (requestError) {
      if (requestError.status === 429 && requestError.retryAfterSeconds > 0) {
        const time = Date.now();
        const key = requestError.scope === "ip" ? "ip" : accountKey;
        const updated = { ...cooldowns, [key]: time + requestError.retryAfterSeconds * 1000 };
        setCooldowns(updated);
        setNow(time);
        try {
          sessionStorage.setItem(cooldownStorageKey, JSON.stringify(updated));
        } catch {
          // The server still enforces the limit if browser storage is unavailable.
        }
      }
      setError(requestError.message || "Sign in failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-layout">
      <section className="login-brand-panel">
        <Link className="portal-brand" to="/" aria-label="PICT Department Portal home">
          <span className="portal-logo-frame">
            <img src={pictLogo} alt="PICT emblem" />
          </span>
          <span className="portal-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>

        <div className="brand-copy">
          <p className="department-label">DEPARTMENT OF</p>
          <h2 className="department-name">Artificial Intelligence &amp; Data Science</h2>
          <p className="brand-kicker">SEMESTER 6 · DEPARTMENT PORTAL</p>
          <h1>{details.heading}</h1>
          <p className="content-description">{details.description}</p>
          <div className="brand-feature-list" aria-label="Portal features">
            <span>Courses &amp; labs</span>
            <span>Learning resources</span>
            <span>Department updates</span>
          </div>
        </div>

        <div className="brand-footer">
          <span className="brand-footer-dot" />
          Pune, Maharashtra
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-form-wrap">
          <p className="form-kicker">PORTAL ACCESS</p>
          <h2>Welcome back</h2>
          <p className="form-intro">
            Sign in to the PICT Department of AI &amp; DS portal.
          </p>

          <div className="role-picker" aria-label="Account type">
            <Link
              className={role === "student" ? "role-option active" : "role-option"}
              to="/login/student"
            >
              Student
            </Link>
            <Link
              className={role === "faculty" ? "role-option active" : "role-option"}
              to="/login/faculty"
            >
              Faculty
            </Link>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="login-id">{details.label}</label>
            <input
              id="login-id"
              type="text"
              value={loginId}
              onChange={(event) => setLoginId(event.target.value)}
              placeholder={details.placeholder}
              autoComplete="username"
              required
            />

            <div className="password-label-row">
              <label htmlFor="password">Password</label>
            </div>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            {remaining > 0 ? (
              <div className="login-cooldown" role="status">
                <strong>Sign in temporarily paused</strong>
                <span>Try again in <b>{formatCountdown(remaining)}</b></span>
              </div>
            ) : error && error !== "Too many login attempts. Please try again after the timer ends." && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <button className="login-submit" type="submit" disabled={isSubmitting || remaining > 0}>
              {isSubmitting ? "Signing in…" : "Sign in"}
              {!isSubmitting && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <p className="login-help">
            Having trouble signing in? Contact your department administrator.
          </p>
        </div>

        <p className="login-copyright">PICT · Department of AI &amp; DS · Semester 6</p>
      </section>
    </div>
  );
}

export default LoginPage;
