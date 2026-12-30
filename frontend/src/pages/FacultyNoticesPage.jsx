import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import pictLogo from "../assets/pict-logo.png";
import "./FacultyNoticesPage.css";

const emptyDraft = {
  title: "",
  description: "",
  track: "ALL",
};

function trackLabel(track) {
  if (track === "ALL") return "All tracks";
  if (track === "FDE_BDF") return "FDE / BDF";
  return "IRT / 3DV";
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function FacultyNoticesPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const [notices, setNotices] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState("");
  const [editDraft, setEditDraft] = useState(emptyDraft);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!user?.facultyId) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    async function loadNotices() {
      setIsLoading(true);
      setError("");

      try {
        const result = await apiRequest("/faculty/notices");

        if (isMounted) {
          setNotices(result.data);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(requestError.message || "Could not load notices.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadNotices();

    return () => {
      isMounted = false;
    };
  }, [user?.facultyId]);

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsCreating(true);

    try {
      const result = await apiRequest("/faculty/notices", {
        method: "POST",
        body: draft,
      });

      setNotices((current) => [result.data, ...current]);
      setDraft(emptyDraft);
      setSuccess("Notice published.");
    } catch (requestError) {
      setError(requestError.message || "Could not publish the notice.");
    } finally {
      setIsCreating(false);
    }
  }

  function beginEdit(notice) {
    setError("");
    setSuccess("");
    setEditingId(notice._id);
    setEditDraft({
      title: notice.title,
      description: notice.description,
      track: notice.track,
    });
  }

  async function handleUpdate(event, noticeId) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSavingId(noticeId);

    try {
      const result = await apiRequest(`/faculty/notices/${noticeId}`, {
        method: "PATCH",
        body: editDraft,
      });

      setNotices((current) =>
        current.map((notice) =>
          notice._id === noticeId ? result.data : notice
        )
      );
      setEditingId("");
      setSuccess("Notice updated.");
    } catch (requestError) {
      setError(requestError.message || "Could not update the notice.");
    } finally {
      setSavingId("");
    }
  }

  async function handleDeactivate(noticeId) {
    if (!window.confirm("Deactivate this notice? Students will no longer see it.")) {
      return;
    }

    setError("");
    setSuccess("");
    setDeletingId(noticeId);

    try {
      await apiRequest(`/faculty/notices/${noticeId}`, {
        method: "DELETE",
      });

      setNotices((current) =>
        current.filter((notice) => notice._id !== noticeId)
      );
      setSuccess("Notice deactivated.");
    } catch (requestError) {
      setError(requestError.message || "Could not deactivate the notice.");
    } finally {
      setDeletingId("");
    }
  }

  if (isRestoringSession) {
    return (
      <main className="faculty-notices-state">
        <p>Loading your account…</p>
      </main>
    );
  }

  if (!user?.facultyId) {
    return (
      <main className="faculty-notices-state">
        <h1>Notices</h1>
        <p>Sign in as faculty to manage notices.</p>
        <Link to="/login/faculty">Go to faculty login</Link>
      </main>
    );
  }

  return (
    <main className="faculty-notices-page">
      <header className="faculty-notices-brandbar">
        <Link className="faculty-notices-brand" to="/faculty">
          <span className="faculty-notices-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="faculty-notices-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>
        <span className="faculty-notices-brand-context">FACULTY PORTAL · SEMESTER 6</span>
      </header>

      <Link className="faculty-notices-back" to="/faculty">
        ← Faculty dashboard
      </Link>

      <header className="faculty-notices-heading">
        <p className="faculty-notices-kicker">DEPARTMENT UPDATES</p>
        <h1>Notices</h1>
        <p>Publish announcements for all students or a selected track.</p>
      </header>

      {error && <p className="faculty-notices-error" role="alert">{error}</p>}
      {success && <p className="faculty-notices-success" role="status">{success}</p>}

      <section className="faculty-notice-create">
        <div className="faculty-notice-section-heading">
          <h2>Publish a notice</h2>
          <p>Choose “All tracks” for a department-wide announcement.</p>
        </div>

        <form className="faculty-notice-form" onSubmit={handleCreate}>
          <label>
            Title
            <input
              value={draft.title}
              onChange={(event) =>
                setDraft({ ...draft, title: event.target.value })
              }
              maxLength={160}
              required
            />
          </label>

          <label>
            Message
            <textarea
              rows="4"
              value={draft.description}
              onChange={(event) =>
                setDraft({ ...draft, description: event.target.value })
              }
              required
            />
          </label>

          <label>
            Audience
            <select
              value={draft.track}
              onChange={(event) =>
                setDraft({ ...draft, track: event.target.value })
              }
            >
              <option value="ALL">All tracks</option>
              <option value="FDE_BDF">FDE / BDF</option>
              <option value="IRT_3DV">IRT / 3DV</option>
            </select>
          </label>

          <button type="submit" disabled={isCreating}>
            {isCreating ? "Publishing…" : "Publish notice"}
          </button>
        </form>
      </section>

      <section className="faculty-notice-history">
        <div className="faculty-notice-section-heading">
          <p className="faculty-notices-kicker">PUBLISHED</p>
          <h2>Active notices</h2>
        </div>

        {isLoading ? (
          <p className="faculty-notices-empty">Loading notices…</p>
        ) : notices.length === 0 ? (
          <p className="faculty-notices-empty">
            There are no active notices yet.
          </p>
        ) : (
          <div className="faculty-notice-list">
            {notices.map((notice) => {
              const isOwner =
                String(notice.createdBy?._id || notice.createdBy) === String(user.id);
              const publisherName =
                notice.createdBy?.name || (isOwner ? user.name : "Faculty member");

              return (
                <article className="faculty-notice-card" key={notice._id}>
                  <span className="faculty-notice-pin" aria-hidden="true" />
                  <div className="faculty-notice-card-heading">
                    <div>
                      <span className="faculty-notice-document-label">
                        OFFICIAL DEPARTMENT NOTICE
                      </span>
                      <p className="faculty-notice-date">
                        Published {formatDate(notice.publishedAt)}
                      </p>
                      <h3>{notice.title}</h3>
                    </div>
                    <span className="faculty-notice-track">
                      {trackLabel(notice.track)}
                    </span>
                  </div>

                  <p className="faculty-notice-description content-description">
                    {notice.description}
                  </p>

                  <footer className="faculty-notice-publisher">
                    <span>
                      <small>Published by</small>
                      <strong>{publisherName}</strong>
                    </span>
                    <span className="faculty-notice-signature">PICT · AI &amp; DS Department</span>
                  </footer>

                  {isOwner &&
                    (editingId === notice._id ? (
                      <form
                        className="faculty-notice-edit-form"
                        onSubmit={(event) => handleUpdate(event, notice._id)}
                      >
                        <label>
                          Title
                          <input
                            value={editDraft.title}
                            onChange={(event) =>
                              setEditDraft({
                                ...editDraft,
                                title: event.target.value,
                              })
                            }
                            required
                          />
                        </label>

                        <label>
                          Message
                          <textarea
                            rows="4"
                            value={editDraft.description}
                            onChange={(event) =>
                              setEditDraft({
                                ...editDraft,
                                description: event.target.value,
                              })
                            }
                            required
                          />
                        </label>

                        <label>
                          Audience
                          <select
                            value={editDraft.track}
                            onChange={(event) =>
                              setEditDraft({
                                ...editDraft,
                                track: event.target.value,
                              })
                            }
                          >
                            <option value="ALL">All tracks</option>
                            <option value="FDE_BDF">FDE / BDF</option>
                            <option value="IRT_3DV">IRT / 3DV</option>
                          </select>
                        </label>

                        <div className="faculty-notice-actions">
                          <button type="submit" disabled={savingId === notice._id}>
                            {savingId === notice._id ? "Saving…" : "Save"}
                          </button>
                          <button
                            type="button"
                            className="notice-cancel-button"
                            onClick={() => setEditingId("")}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="faculty-notice-actions">
                        <button type="button" onClick={() => beginEdit(notice)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="notice-deactivate-button"
                          onClick={() => handleDeactivate(notice._id)}
                          disabled={deletingId === notice._id}
                        >
                          {deletingId === notice._id
                            ? "Deactivating…"
                            : "Deactivate"}
                        </button>
                      </div>
                    ))}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default FacultyNoticesPage;
