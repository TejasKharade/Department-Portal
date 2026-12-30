import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL, apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import FilePreviewActions from "../Components/FilePreviewActions";
import LeavePdfDownload from "../Components/LeavePdfDownload";
import pictLogo from "../assets/pict-logo.png";
import "./FacultyLeaveRequestsPage.css";

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function FacultyLeaveRequestsPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const [requests, setRequests] = useState([]);
  const [remarks, setRemarks] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState("");
  const [downloadingFileId, setDownloadingFileId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!user?.facultyId) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    async function loadRequests() {
      setIsLoading(true);
      setError("");

      try {
        const result = await apiRequest("/faculty/leave-requests/pending");

        if (isMounted) {
          setRequests(result.data);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(requestError.message || "Could not load leave requests.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadRequests();

    return () => {
      isMounted = false;
    };
  }, [user?.facultyId]);

  async function handleReview(request, status) {
    setError("");
    setSuccess("");
    setReviewingId(request._id);

    try {
      await apiRequest(`/faculty/leave-requests/${request._id}/review`, {
        method: "PATCH",
        body: {
          status,
          remarks: remarks[request._id] || "",
        },
      });

      setRequests((currentRequests) =>
        currentRequests.filter((item) => item._id !== request._id)
      );
      setSuccess(
        status === "APPROVED"
          ? "Leave request approved."
          : "Leave request rejected."
      );
    } catch (requestError) {
      setError(requestError.message || "Could not review this request.");
    } finally {
      setReviewingId("");
    }
  }

  async function handleDownloadProof(requestId, file) {
    setError("");
    setDownloadingFileId(file._id);

    try {
      const response = await fetch(
        `${API_BASE_URL}/leave-requests/${requestId}/proof-files/${file._id}`,
        { credentials: "include" }
      );

      if (!response.ok) {
        let result = null;

        try {
          result = await response.json();
        } catch {
          // The server may return a non-JSON error response.
        }

        throw new Error(result?.message || "Could not download this file.");
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = file.fileName || "leave-proof";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (requestError) {
      setError(requestError.message || "Could not download this file.");
    } finally {
      setDownloadingFileId("");
    }
  }

  if (isRestoringSession) {
    return (
      <main className="faculty-leave-state">
        <p>Loading your account…</p>
      </main>
    );
  }

  if (!user?.facultyId) {
    return (
      <main className="faculty-leave-state">
        <h1>Leave requests</h1>
        <p>Sign in as faculty to review assigned requests.</p>
        <Link to="/login/faculty">Go to faculty login</Link>
      </main>
    );
  }

  return (
    <main className="faculty-leave-page">
      <header className="faculty-leave-brandbar">
        <Link className="faculty-leave-brand" to="/faculty">
          <span className="faculty-leave-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="faculty-leave-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>
        <span className="faculty-leave-brand-context">FACULTY PORTAL · SEMESTER 6</span>
      </header>

      <Link className="faculty-leave-back" to="/faculty">
        ← Faculty dashboard
      </Link>

      <header className="faculty-leave-heading">
        <p className="faculty-leave-kicker">STUDENT SERVICES</p>
        <h1>Leave requests</h1>
        <p>Review requests assigned to you.</p>
      </header>

      {error && <p className="faculty-leave-error" role="alert">{error}</p>}
      {success && <p className="faculty-leave-success" role="status">{success}</p>}

      {isLoading ? (
        <p className="faculty-leave-empty">Loading requests…</p>
      ) : requests.length === 0 ? (
        <p className="faculty-leave-empty">
          You have no pending leave requests.
        </p>
      ) : (
        <section className="faculty-leave-list" aria-label="Pending requests">
          {requests.map((request) => (
            <article className="faculty-leave-card" key={request._id}>
              <div className="faculty-leave-card-top">
                <div>
                  <span className="faculty-pending-badge">PENDING REVIEW</span>
                  <h2>{request.student?.name || "Student"}</h2>
                  <p className="faculty-student-meta">
                    PRN: {request.student?.prn || "—"} · Roll: {request.student?.rollNo || "—"}
                    {` · Batch: ${request.student?.batch || "—"}`}
                    {request.student?.assignedTrack &&
                      ` · Track: ${request.student.assignedTrack}`}
                  </p>
                </div>
                <span className="faculty-request-sent">
                  Sent {formatDate(request.createdAt)}
                </span>
              </div>

              <div className="faculty-leave-dates">
                <div>
                  <span>From</span>
                  <strong>{formatDate(request.startDate)}</strong>
                </div>
                <div>
                  <span>Through</span>
                  <strong>{formatDate(request.endDate)}</strong>
                </div>
              </div>

              <div className="faculty-request-reason">
                <h3>Reason</h3>
                <p>{request.reason}</p>
              </div>

              <LeavePdfDownload requestId={request._id} />

              <div className="faculty-proof-section">
                <h3>Supporting files</h3>
                {!request.proofFiles?.length ? (
                  <p className="faculty-no-proof">No files attached.</p>
                ) : (
                  <div className="faculty-proof-list">
                    {request.proofFiles.map((file) => (
                      <div className="faculty-proof-row" key={file._id}>
                        <span>{file.fileName}</span>
                        <div className="file-actions-row">
                          <FilePreviewActions file={file} path={`/leave-requests/${request._id}/proof-files/${file._id}`} />
                          <button
                            type="button"
                            onClick={() => handleDownloadProof(request._id, file)}
                            disabled={downloadingFileId === file._id}
                          >
                            {downloadingFileId === file._id ? "Downloading…" : "Download"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <label className="faculty-remarks-field">
                Remarks <span>(optional)</span>
                <textarea
                  rows="3"
                  value={remarks[request._id] || ""}
                  onChange={(event) =>
                    setRemarks((current) => ({
                      ...current,
                      [request._id]: event.target.value,
                    }))
                  }
                  placeholder="Add a note for the student"
                />
              </label>

              <div className="faculty-review-actions">
                <button
                  type="button"
                  className="faculty-approve-button"
                  onClick={() => handleReview(request, "APPROVED")}
                  disabled={reviewingId === request._id}
                >
                  {reviewingId === request._id ? "Saving…" : "Approve"}
                </button>
                <button
                  type="button"
                  className="faculty-reject-button"
                  onClick={() => handleReview(request, "REJECTED")}
                  disabled={reviewingId === request._id}
                >
                  {reviewingId === request._id ? "Saving…" : "Reject"}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default FacultyLeaveRequestsPage;
