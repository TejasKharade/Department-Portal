import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import "./ChangePasswordPage.css";

function ChangePasswordPage() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const portalPath = user?.role === "faculty" ? "/faculty" : "/student";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await apiRequest("/auth/password", {
        method: "PATCH",
        body: { currentPassword, newPassword },
      });

      setSuccess(result.message || "Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (requestError) {
      setError(requestError.message || "Could not change the password.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="password-page">
      <Link className="password-back-link" to={portalPath}>
        ← Back to portal
      </Link>

      <p className="password-kicker">ACCOUNT SETTINGS</p>
      <h1>Change password</h1>
      <p className="password-intro">
        Confirm your current password, then choose a new password with at least
        8 characters.
      </p>

      <form className="password-form" onSubmit={handleSubmit}>
        <label htmlFor="current-password">Current password</label>
        <input
          id="current-password"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
        />

        <label htmlFor="new-password">New password</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          required
        />

        <label htmlFor="confirm-password">Confirm new password</label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />

        {error && <p className="password-error" role="alert">{error}</p>}
        {success && <p className="password-success" role="status">{success}</p>}

        <button className="password-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Updating…" : "Update password"}
        </button>
      </form>
    </main>
  );
}

export default ChangePasswordPage;