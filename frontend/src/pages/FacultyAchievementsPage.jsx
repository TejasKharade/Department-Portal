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
  const [downloading, setDownloading] = useState(false);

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
  const visible = records.filter((record) => [record.student?.name, record.student?.prn, record.student?.rollNo]
    .some((value) => String(value || "").toLowerCase().includes(query)));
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
          {Object.entries(categories).map(([key, value]) => (
            <button type="button" key={key} aria-pressed={category === key}
              className={`ach-tile ${category === key ? "active" : ""}`}
              onClick={() => { setCategory(key); setSearch(""); setError(""); }}>
              <strong>{value.label}</strong><span className="faculty-ach-count">{counts[key] || 0} records</span>
            </button>
          ))}
        </div>
      </section>
      <section className="ach-records" aria-label="Student achievement records">
        <div className="faculty-ach-toolbar">
          <div className="ach-section-heading">
            <h2>{categories[category]?.label || "Achievements"}</h2>
            <p>Sorted by roll number · {loadedCategory === category ? records.length : 0} records</p>
          </div>
          <button type="button" className="ach-submit" onClick={downloadReport}
            disabled={downloading || loadedCategory !== category || !records.length}>
            {downloading ? "Preparing report…" : "Download Excel report"}
          </button>
        </div>
        <label className="faculty-ach-search">Search student
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, PRN or roll number" />
        </label>
        {loadedCategory !== category ? <p className="ach-loading">Loading records…</p> : visible.length === 0 ? (
          <p className="ach-empty">No matching records.</p>
        ) : <div className="ach-card-list">{visible.map((record) => (
          <article className="ach-card" key={record._id}>
            <header className="ach-card-header"><div>
              <p className="ach-card-meta">Roll {record.student?.rollNo || "—"} · PRN {record.student?.prn || "—"} · Batch {record.student?.batch || "—"}</p>
              <h3>{record.student?.name || "Student unavailable"}</h3>
              {record.createdAt && <p className="ach-card-meta">Saved {new Date(record.createdAt).toLocaleDateString("en-IN")}</p>}
            </div></header>
            <dl className="ach-details">{fields.filter((field) => record.details?.[field.name]).map((field) => (
              <div key={field.name}><dt>{field.label}</dt><dd>{record.details[field.name]}</dd></div>
            ))}</dl>
            {record.files?.length > 0 && <div className="ach-files"><h4>Attachments</h4><ul>
              {record.files.map((file) => <li key={file._id}>
                <span>{file.fileName}</span>
                <FilePreviewActions file={file}
                  path={`/faculty/achievements/${record._id}/files/${file._id}`} showDownload />
              </li>)}
            </ul></div>}
          </article>
        ))}</div>}
        <p className="faculty-ach-note">Excel exports include all records in the selected category, regardless of search.</p>
      </section>
    </main>
  );
}
