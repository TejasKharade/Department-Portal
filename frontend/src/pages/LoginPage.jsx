import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import "./LoginPage.css";
import { Link, useNavigate } from "react-router-dom";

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

function LoginPage({ role }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      setError(requestError.message || "Sign in failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-layout">
      <section className="login-brand-panel">
        <Link className="portal-brand" to="/" aria-label="Department Portal home">
          <span className="portal-brand-mark">D</span>
          <span>Department Portal</span>
        </Link>

        <div className="brand-copy">
          <p className="brand-kicker">SEMESTER 6 · DEPARTMENT OF AI & DS</p>
          <h1>{details.heading}</h1>
          <p>{details.description}</p>
        </div>

        <div className="brand-footer">
          <span className="brand-footer-dot" />
          A shared space for learning and teaching
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-form-wrap">
          <p className="form-kicker">WELCOME BACK</p>
          <h2>Sign in to your portal</h2>
          <p className="form-intro">
            Choose your account type, then enter your sign-in details.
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

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <button className="login-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Signing in…" : "Sign in"}
              {!isSubmitting && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <p className="login-help">
            Having trouble signing in? Contact your department administrator.
          </p>
        </div>

        <p className="login-copyright">Department Portal · Semester 6</p>
      </section>
    </div>
  );
}

export default LoginPage;
