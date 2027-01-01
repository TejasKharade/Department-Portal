import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL, apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import FilePreviewActions from "../Components/FilePreviewActions";
import pictLogo from "../assets/pict-logo.png";
import "./StudentAchievementsPage.css";
import "./FacultyAchievementsPage.css";

export default function FacultyAchievementsPage() {
  const { user, isLoading: restoring } = useAuth();
  const [category, setCategory] = useState("internship");
  const [categories, setCategories] = useState({});
  const [counts, setCounts] = useState({});
  const [records, setRecords] = useState([]);
  const [loadedCategory, setLoadedCategory] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("ALL");
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [downloading, setDownloading] = useState(false);

  function toggleExpanded(id) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function renderDetailValue(value) {
    const text = String(value || "");
    if (/^https?:\/\/\S+$/i.test(text)) {
      return <a href={text} target="_blank" rel="noreferrer">{text}</a>;
    }
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      return <a href={`mailto:${text}`}>{text}</a>;
    }
    return text;
  }

  useEffect(() => {
    if (!user?.facultyId) return undefined;
    let active = true;
    apiRequest(`/faculty/achievements?category=${encodeURIComponent(category)}`)
      .then((result) => {
        if (!active) return;
        setCategories(result.categories);
        setCounts(result.counts);
        setRecords(result.data);
        setLoadedCategory(category);
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [category, user?.facultyId]);

  async function downloadReport() {
    setDownloading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE_URL}/faculty/achievements/report?category=${encodeURIComponent(category)}`, {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Could not download the Excel report.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `${category}-achievements.xlsx`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDownloading(false);
    }
  }

  if (restoring) return <main className="ach-page ach-page-state">Loading your account…</main>;
  if (!user?.facultyId) return (
    <main className="ach-page ach-page-state">
      <p>Sign in as faculty to view student achievements.</p>
      <Link className="ach-state-link" to="/login/faculty">Faculty login</Link>
    </main>
  );

  const query = search.trim().toLowerCase();
  const visible = records.filter((record) => {
    if (batchFilter !== "ALL" && String(record.student?.batch || "").toUpperCase() !== batchFilter) {
      return false;
    }
    if (!query) return true;
    return [record.student?.name, record.student?.prn, record.student?.rollNo]
      .some((value) => String(value || "").toLowerCase().includes(query));
  });
  const fields = categories[category]?.fields || [];

  return (
    <main className="ach-page faculty-achievements">
      <header className="faculty-ach-brand">
        <img src={pictLogo} alt="PICT logo" />
        <div><strong>Pune Institute of Computer Technology</strong><span>AI &amp; DS Department Portal</span></div>
      </header>
      <Link className="ach-back-link" to="/faculty">← Faculty dashboard</Link>
      <header className="ach-heading">
        <p className="ach-kicker">Student records</p>
        <h1>Student achievements</h1>
        <p className="ach-heading-sub">Browse student achievements by category and export Excel reports.</p>
      </header>
      {error && <p role="alert" className="ach-message ach-message--error">{error}</p>}
      <section aria-label="Achievement categories">
        <div className="ach-section-heading"><h2>Choose a category</h2><p>Select a category to view its records.</p></div>
        <div className="ach-grid">
          {Object.entries(categories).map(([key, value]) => {
            const count = counts[key] || 0;
            return (
              <button type="button" key={key} aria-pressed={category === key}
                className={`ach-tile ${category === key ? "active" : ""} ${count > 0 ? "has-records" : "is-empty"}`}
                onClick={() => { setCategory(key); setSearch(""); setBatchFilter("ALL"); setExpandedIds(new Set()); setError(""); }}>
                <strong>{value.label}</strong>
                <span className="faculty-ach-count">{count} record{count === 1 ? "" : "s"}</span>
              </button>
            );
          })}
        </div>
      </section>
      <section className="ach-records" aria-label="Student achievement records">
        <div className="faculty-ach-toolbar">
          <div className="ach-section-heading">
            <h2>{categories[category]?.label || "Achievements"}</h2>
            <p>Sorted by roll number · {loadedCategory === category ? records.length : 0} record{records.length === 1 ? "" : "s"}</p>
          </div>
          <button type="button" className="ach-submit" onClick={downloadReport}
            disabled={downloading || loadedCategory !== category || !records.length}>
            {downloading ? "Preparing report…" : "Download Excel report"}
          </button>
        </div>
        <div className="faculty-ach-filters">
          <label className="faculty-ach-search">Search student
            <div className="faculty-ach-search-row">
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, PRN or roll number" />
              {search && (
                <button type="button" className="faculty-ach-clear" onClick={() => setSearch("")}>Clear</button>
              )}
            </div>
          </label>
          <div className="faculty-ach-batches" role="group" aria-label="Filter by batch">
            <span>Batch</span>
            <div className="faculty-ach-batch-pills">
              {["ALL", "K", "L", "M", "N"].map((b) => (
                <button
                  key={b}
                  type="button"
                  aria-pressed={batchFilter === b}
                  className={`faculty-ach-batch-btn ${batchFilter === b ? "active" : ""}`}
                  onClick={() => setBatchFilter(b)}
                >
                  {b === "ALL" ? "All" : b}
                </button>
              ))}
            </div>
          </div>
        </div>
        {loadedCategory !== category ? <p className="ach-loading">Loading records…</p> : visible.length === 0 ? (
          <p className="ach-empty">No matching records.</p>
        ) : <div className="ach-card-list">{visible.map((record) => {
          const isExpanded = expandedIds.has(record._id);
          const summaryTitle = record.details?.title || record.details?.eventName || record.details?.activity ||
            record.details?.institute || record.details?.subEvent || record.details?.companyName || "";
          const fileCount = record.files?.length || 0;
          return (
          <article className="ach-card" key={record._id}>
            <header className="ach-card-header faculty-ach-card-head">
              <div>
                <p className="ach-card-meta">Roll {record.student?.rollNo || "—"} · PRN {record.student?.prn || "—"} · Batch {record.student?.batch || "—"}</p>
                <h3>{record.student?.name || "Student unavailable"}</h3>
                <p className="ach-card-meta">
                  {summaryTitle ? `${summaryTitle} · ` : ""}
                  {record.createdAt ? `Saved ${new Date(record.createdAt).toLocaleDateString("en-IN")}` : ""}
                  {fileCount > 0 ? ` · ${fileCount} attachment${fileCount === 1 ? "" : "s"}` : ""}
                </p>
              </div>
              <button
                type="button"
                className="faculty-ach-toggle"
                aria-expanded={isExpanded}
                onClick={() => toggleExpanded(record._id)}
              >
                {isExpanded ? "Hide details" : "View details"}
              </button>
            </header>
            {isExpanded && (
              <>
                <dl className="ach-details">{fields.filter((field) => record.details?.[field.name]).map((field) => (
                  <div key={field.name}><dt>{field.label}</dt><dd>{renderDetailValue(record.details[field.name])}</dd></div>
                ))}</dl>
                {fileCount > 0 && <div className="ach-files"><h4>Attachments</h4><ul>
                  {record.files.map((file) => <li key={file._id}>
                    <span>{file.fileName}</span>
                    <FilePreviewActions file={file}
                      path={`/faculty/achievements/${record._id}/files/${file._id}`} showDownload />
                  </li>)}
                </ul></div>}
              </>
            )}
          </article>
          );
        })}</div>}
        <p className="faculty-ach-note">Excel exports include all records in the selected category, regardless of search.</p>
      </section>
    </main>
  );
}
