import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import FilePreviewActions from "../Components/FilePreviewActions";
import pictLogo from "../assets/pict-logo.png";
import "./FacultyAssignmentSubmissionsPage.css";

const batches = ["K", "L", "M", "N"];
const statuses = [
  { key: "SUBMITTED", label: "Submitted", count: "submitted" },
  { key: "LATE", label: "Late", count: "late" },
  { key: "PENDING", label: "Pending", count: "pending" },
];

function formatSubmitted(value) {
  return value ? new Date(value).toLocaleString(undefined, {
    dateStyle: "medium", timeStyle: "short",
  }) : "Unknown time";
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FacultyAssignmentSubmissionsPage() {
  const { assignmentId } = useParams();
  const { user, isLoading: restoring } = useAuth();
  const [batch, setBatch] = useState("K");
  const [status, setStatus] = useState("SUBMITTED");
  const [response, setResponse] = useState(null);
  const [assignmentInfo, setAssignmentInfo] = useState(null);
  const requestKey = `${user?.facultyId || ""}:${assignmentId}:${batch}`;
  const current = response?.key === requestKey ? response : null;
  const result = current?.data;
  const assignment = assignmentInfo?.id === assignmentId ? assignmentInfo.data : null;
  const error = current?.error;
  const loading = !current;
  const visibleStudents = (result?.data || []).filter((item) => item.status === status);

  useEffect(() => {
    if (!user?.facultyId) return undefined;
    let active = true;
    apiRequest(`/faculty/lab-assignments/${encodeURIComponent(assignmentId)}/submissions?batch=${batch}`)
      .then((data) => {
        if (active) {
          setAssignmentInfo({ id: assignmentId, data: data.assignment });
          setResponse({ key: requestKey, data });
        }
      })
      .catch((err) => {
        if (active) setResponse({ key: requestKey, error: err.message || "Could not load submissions." });
      });
    return () => { active = false; };
  }, [assignmentId, batch, user?.facultyId, requestKey]);

  if (restoring) return <main className="faculty-sub-page">Loading your account…</main>;
  if (!user?.facultyId) return (
    <main className="faculty-sub-page">
      <h1>Student submissions</h1>
      <p>Sign in as faculty to view submissions.</p>
      <Link to="/login/faculty">Faculty login</Link>
    </main>
  );

  return (
    <main className="faculty-sub-page">
      <header className="faculty-sub-brand">
        <Link to="/faculty">
          <img src={pictLogo} alt="PICT logo" />
          <span><strong className="portal-college-name">Pune Institute of Computer Technology</strong><small>AI &amp; DS Department Portal</small></span>
        </Link>
      </header>
      <Link className="faculty-sub-back" to="/faculty/lab-assignments">← Lab assignments</Link>
      <section className="faculty-sub-hero">
        <p>LAB SUBMISSIONS</p>
        <h1>{assignment?.title || "Student submissions"}</h1>
        <div>
          {assignment?.courseCode && <span>{assignment.courseCode}</span>}
          {assignment?.part && <span>{assignment.part.replace("_", "-")}</span>}
        </div>
      </section>
      <section className="faculty-sub-content">
        <h2>Select a batch</h2>
        <div className="faculty-sub-batches" aria-label="Filter by batch">
          {batches.map((item) => (
            <button key={item} type="button" aria-pressed={batch === item}
              onClick={() => {
                if (item !== batch) {
                  setResponse(null);
                  setBatch(item);
                }
              }}>Batch {item}</button>
          ))}
        </div>
        <div className="faculty-sub-list-heading">
          <h2>Batch {batch} progress</h2>
          {!loading && !error && <span>{result?.count || 0} eligible students</span>}
        </div>
        {!error && (
          <div className="faculty-sub-statuses" aria-label="Filter by submission status">
            {statuses.map((item) => (
              <button key={item.key} type="button" className={`faculty-sub-filter-${item.count}`}
                aria-pressed={status === item.key} onClick={() => setStatus(item.key)}>
                {item.label} <strong>{loading ? "—" : result?.counts?.[item.count] || 0}</strong>
              </button>
            ))}
          </div>
        )}
        {!loading && !error && status === "PENDING" && result?.counts?.overdue > 0 && (
          <p className="faculty-sub-overdue-summary">{result.counts.overdue} pending students are overdue.</p>
        )}
        {loading ? <p role="status">Loading submissions…</p>
          : error ? <p role="alert" className="faculty-sub-error">{error}</p>
          : !visibleStudents.length ? <p className="faculty-sub-empty">No {status === "SUBMITTED" ? "on-time submissions" : status === "LATE" ? "late submissions" : "pending students"} in Batch {batch} for this experiment.</p>
          : <div className="faculty-sub-list">
            {visibleStudents.map((submission) => (
              <article key={submission.student._id} className="faculty-sub-card" data-status={submission.status}>
                <div className="faculty-sub-student">
                  <div>
                    <h3>{submission.student.name}</h3>
                    <div className="faculty-sub-student-meta">
                      <span>PRN <strong>{submission.student.prn}</strong></span>
                      <span>Roll <strong>{submission.student.rollNo}</strong></span>
                      <span>Batch <strong>{submission.student.batch}</strong></span>
                    </div>
                    {submission.status !== "PENDING" && <p>Submitted {formatSubmitted(submission.submittedAt)}</p>}
                  </div>
                  <span className={submission.status === "PENDING"
                    ? submission.overdue ? "faculty-sub-overdue" : "faculty-sub-pending"
                    : submission.status === "LATE" ? "faculty-sub-late" : "faculty-sub-on-time"}>
                    {submission.status === "PENDING" ? submission.overdue ? "Overdue" : "Pending"
                      : submission.status === "LATE" ? "Late" : "Submitted"}
                  </span>
                </div>
                {submission.files.length > 0 && <div className="faculty-sub-attachments">
                  <h4>Submitted files <span>{submission.files.length}</span></h4>
                  <ul className="faculty-sub-files">
                  {submission.files.map((file) => (
                    <li key={file._id}>
                      <div className="faculty-sub-file-info">
                        <span className="faculty-sub-file-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                            <path d="M6 3h8l5 5v13H6z" strokeLinejoin="round" />
                            <path d="M14 3v6h5M9 13h7M9 16h7" strokeLinecap="round" />
                          </svg>
                        </span>
                        <span><strong>{file.fileName}</strong><small>{formatFileSize(file.fileSize)}</small></span>
                      </div>
                      <FilePreviewActions file={file} showDownload
                        path={`/faculty/submissions/${submission._id}/files/${file._id}/download`} />
                    </li>
                  ))}
                  </ul>
                </div>}
              </article>
            ))}
          </div>}
      </section>
    </main>
  );
}
