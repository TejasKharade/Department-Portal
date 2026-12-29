import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import FilePreviewActions from "../Components/FilePreviewActions";
import pictLogo from "../assets/pict-logo.png";
import "./FacultyAssignmentSubmissionsPage.css";

const batches = ["K", "L", "M", "N"];

function formatSubmitted(value) {
  return value ? new Date(value).toLocaleString(undefined, {
    dateStyle: "medium", timeStyle: "short",
  }) : "Unknown time";
}

export default function FacultyAssignmentSubmissionsPage() {
  const { assignmentId } = useParams();
  const { user, isLoading: restoring } = useAuth();
  const [batch, setBatch] = useState("K");
  const [response, setResponse] = useState(null);
  const requestKey = `${user?.facultyId || ""}:${assignmentId}:${batch}`;
  const current = response?.key === requestKey ? response : null;
  const result = current?.data;
  const error = current?.error;
  const loading = !current;

  useEffect(() => {
    if (!user?.facultyId) return undefined;
    let active = true;
    apiRequest(`/faculty/lab-assignments/${encodeURIComponent(assignmentId)}/submissions?batch=${batch}`)
      .then((data) => { if (active) setResponse({ key: requestKey, data }); })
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
          <span><strong>PICT</strong><small>AI &amp; DS Department Portal</small></span>
        </Link>
      </header>
      <Link className="faculty-sub-back" to="/faculty/lab-assignments">← Lab assignments</Link>
      <section className="faculty-sub-hero">
        <p>LAB SUBMISSIONS</p>
        <h1>{result?.assignment?.title || "Student submissions"}</h1>
        <div>
          {result?.assignment?.courseCode && <span>{result.assignment.courseCode}</span>}
          {result?.assignment?.part && <span>{result.assignment.part.replace("_", "-")}</span>}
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
          <h2>Batch {batch} submissions</h2>
          {!loading && !error && <span>{result?.count || 0} submitted</span>}
        </div>
        {loading ? <p role="status">Loading submissions…</p>
          : error ? <p role="alert" className="faculty-sub-error">{error}</p>
          : !result?.data?.length ? <p className="faculty-sub-empty">No submissions from Batch {batch} for this experiment yet.</p>
          : <div className="faculty-sub-list">
            {result.data.map((submission) => (
              <article key={submission._id} className="faculty-sub-card">
                <div className="faculty-sub-student">
                  <div>
                    <h3>{submission.student.name}</h3>
                    <p>PRN: {submission.student.prn} · Roll: {submission.student.rollNo} · Batch: {submission.student.batch}</p>
                    <p>Submitted {formatSubmitted(submission.submittedAt)}</p>
                  </div>
                  <span className={submission.status === "LATE" ? "faculty-sub-late" : "faculty-sub-on-time"}>
                    {submission.status === "LATE" ? "Late" : "Submitted"}
                  </span>
                </div>
                <ul className="faculty-sub-files">
                  {submission.files.map((file) => (
                    <li key={file._id}>
                      <span>{file.fileName}</span>
                      <FilePreviewActions file={file} showDownload
                        path={`/faculty/submissions/${submission._id}/files/${file._id}/download`} />
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>}
      </section>
    </main>
  );
}
