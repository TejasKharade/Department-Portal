import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import pictLogo from "../assets/pict-logo.png";
import "./StudentNoticesPage.css";

function formatDate(value) {
  if (!value) return "Date unavailable";

  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function StudentNoticesPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const [notices, setNotices] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const prn = user?.prn;

  useEffect(() => {
    if (!prn) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    async function loadNotices() {
      setIsLoading(true);
      setError("");

      try {
        const result = await apiRequest(
          `/students/${encodeURIComponent(prn)}/notices`
        );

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
  }, [prn]);

  const visibleNotices = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return notices;

    return notices.filter(
      (notice) =>
        notice.title.toLowerCase().includes(query) ||
        notice.description.toLowerCase().includes(query)
    );
  }, [notices, search]);

  if (isRestoringSession) {
    return (
      <main className="notices-page-state">
        <p>Loading your account…</p>
      </main>
    );
  }

  if (!user?.prn) {
    return (
      <main className="notices-page-state">
        <h1>Notices</h1>
        <p>Sign in as a student to view notices.</p>
        <Link to="/login/student">Go to student login</Link>
      </main>
    );
  }

  return (
    <main className="notices-page">
      <header className="notices-brandbar">
        <Link className="notices-brand" to="/student">
          <span className="notices-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="notices-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>
        <span className="notices-brand-context">STUDENT PORTAL · SEMESTER 6</span>
      </header>

      <Link className="notices-back-link" to="/student">
        ← Student dashboard
      </Link>

      <header className="notices-heading">
        <p className="notices-kicker">DEPARTMENT UPDATES</p>
        <h1>Notices</h1>
        <p>Announcements shared with your track and the whole department.</p>
      </header>

      <label className="notices-search">
        <span aria-hidden="true">⌕</span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search notices"
          aria-label="Search notices"
        />
      </label>

      {error && <p className="notices-error" role="alert">{error}</p>}

      {isLoading ? (
        <p className="notices-empty">Loading notices…</p>
      ) : visibleNotices.length === 0 ? (
        <p className="notices-empty">
          {notices.length === 0
            ? "There are no notices for you yet."
            : "No notices match your search."}
        </p>
      ) : (
        <section className="notices-list" aria-label="Notices">
          <div className="notices-board-heading">
            <div>
              <span>NOTICE BOARD</span>
              <h2>Latest department updates</h2>
            </div>
            <strong>{visibleNotices.length} {visibleNotices.length === 1 ? "notice" : "notices"}</strong>
          </div>
          {visibleNotices.map((notice) => (
            <article className="notice-card" key={notice._id}>
              <span className="notice-pin" aria-hidden="true" />
              <div className="notice-card-heading">
                <div className="notice-card-kind">
                  <span className="notice-kind-mark" aria-hidden="true">N</span>
                  <div>
                    <span className="notice-kind-label">OFFICIAL DEPARTMENT NOTICE</span>
                    <p className="notice-date">Published {formatDate(notice.publishedAt)}</p>
                  </div>
                </div>

                <span className="notice-audience">
                  {notice.track === "ALL"
                    ? "All tracks"
                    : notice.track === "FDE_BDF"
                      ? "FDE / BDF"
                      : "IRT / 3DV"}
                </span>
              </div>

              <h2>{notice.title}</h2>
              <p className="notice-description content-description">{notice.description}</p>

              <footer className="notice-card-footer">
                <span className="notice-publisher">
                  <small>Published by</small>
                  <strong>{notice.createdBy?.name || "Department faculty"}</strong>
                </span>
                <span className="notice-department-signature">
                  PICT <span aria-hidden="true">·</span> AI &amp; DS Department
                </span>
              </footer>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default StudentNoticesPage;
