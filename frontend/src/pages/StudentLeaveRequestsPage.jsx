import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, API_BASE_URL } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import FilePreviewActions from "../Components/FilePreviewActions";
import LeaveProofPicker from "../Components/LeaveProofPicker";
import LeavePdfDownload from "../Components/LeavePdfDownload";
import UploadLimitDialog from "../Components/UploadLimitDialog";
import { uploadLimitMessage } from "../uploadLimits";
import pictLogo from "../assets/pict-logo.png";
import "./StudentLeaveRequestsPage.css";

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function toDateInputValue(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function StudentLeaveRequestsPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const [requests, setRequests] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [facultyId, setFacultyId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingRequestId, setEditingRequestId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    startDate: "",
    endDate: "",
    reason: "",
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [deletingRequestId, setDeletingRequestId] = useState("");
  const [addingProofRequestId, setAddingProofRequestId] = useState("");
  const [downloadingProofFileId, setDownloadingProofFileId] = useState("");
  const [removingProofFileId, setRemovingProofFileId] = useState("");
  const [proofError, setProofError] = useState("");
  const [limitMessage, setLimitMessage] = useState("");
  const [proofFiles, setProofFiles] = useState([]);
  const [additionalFiles, setAdditionalFiles] = useState({});
  const [downloadingPdfId, setDownloadingPdfId] = useState("");
  const [pdfError, setPdfError] = useState({ id: "", message: "" });

  const prn = user?.prn;

  useEffect(() => {
    if (!success) return undefined;

    const timeoutId = window.setTimeout(() => setSuccess(""), 4500);
    return () => window.clearTimeout(timeoutId);
  }, [success]);

  useEffect(() => {
    if (!prn) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setError("");

      try {
        const [requestResult, facultyResult] = await Promise.all([
          apiRequest(`/students/${encodeURIComponent(prn)}/leave-requests`),
          apiRequest("/faculty/available"),
        ]);

        if (isMounted) {
          setRequests(requestResult.data);
          setFaculty(facultyResult.data);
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

    loadPage();

    return () => {
      isMounted = false;
    };
  }, [prn]);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const limit = uploadLimitMessage(proofFiles, "leave");
    if (limit) { setLimitMessage(limit); return; }
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      const formData = new FormData(form);
      proofFiles.forEach((file) => formData.append("proofFiles", file));

      const result = await apiRequest(
        `/students/${encodeURIComponent(prn)}/leave-requests`,
        {
          method: "POST",
          body: formData,
        }
      );

      setRequests((currentRequests) => [
        result.data,
        ...currentRequests,
      ]);
      setSuccess("Your leave request was sent to the selected faculty member.");
      setStartDate("");
      setEndDate("");
      setReason("");
      setFacultyId("");
      setProofFiles([]);
      form.reset();
    } catch (requestError) {
      if (requestError.code === "UPLOAD_LIMIT_EXCEEDED") setLimitMessage(requestError.message);
      else setError(requestError.message || "Could not send the leave request.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function beginEdit(request) {
    setError("");
    setSuccess("");
    setEditingRequestId(request._id);
    setEditDraft({
      startDate: toDateInputValue(request.startDate),
      endDate: toDateInputValue(request.endDate),
      reason: request.reason,
    });
  }

  async function handleUpdate(event, requestId) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsUpdating(true);

    try {
      const result = await apiRequest(
        `/students/${encodeURIComponent(prn)}/leave-requests/${requestId}`,
        {
          method: "PATCH",
          body: editDraft,
        }
      );

      setRequests((currentRequests) =>
        currentRequests.map((request) =>
          request._id === requestId ? result.data : request
        )
      );
      setEditingRequestId(null);
      setSuccess("Pending leave request updated.");
    } catch (requestError) {
      setError(requestError.message || "Could not update the leave request.");
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDelete(requestId) {
    if (!window.confirm("Delete this pending leave request?")) return;

    setError("");
    setSuccess("");
    setDeletingRequestId(requestId);

    try {
      await apiRequest(
        `/students/${encodeURIComponent(prn)}/leave-requests/${requestId}`,
        { method: "DELETE" }
      );

      setRequests((currentRequests) =>
        currentRequests.filter((request) => request._id !== requestId)
      );
      setSuccess("Leave request deleted.");
    } catch (requestError) {
      setError(requestError.message || "Could not delete the leave request.");
    } finally {
      setDeletingRequestId("");
    }
  }

  async function handleAddProofFiles(event, requestId) {
    event.preventDefault();
    const form = event.currentTarget;
    const existingCount = requests.find((request) => request._id === requestId)?.proofFiles?.length || 0;
    const selected = additionalFiles[requestId] || [];
    if (!selected.length) return;
    const limit = uploadLimitMessage(selected, "leave", existingCount);
    if (limit) { setLimitMessage(limit); return; }
    const formData = new FormData();
    selected.forEach((file) => formData.append("proofFiles", file));

    setError("");
    setSuccess("");
    setProofError("");
    setAddingProofRequestId(requestId);

    try {
      const result = await apiRequest(
        `/students/${encodeURIComponent(prn)}/leave-requests/${requestId}/proof-files`,
        {
          method: "POST",
          body: formData,
        }
      );

      setRequests((currentRequests) =>
        currentRequests.map((request) =>
          request._id === requestId ? result.data : request
        )
      );
      setSuccess("Proof files added to your pending request.");
      setAdditionalFiles((current) => ({ ...current, [requestId]: [] }));
      form.reset();
    } catch (requestError) {
      if (requestError.code === "UPLOAD_LIMIT_EXCEEDED") setLimitMessage(requestError.message);
      else setProofError(requestError.message || "Could not add proof files.");
    } finally {
      setAddingProofRequestId("");
    }
  }

  async function handleDownloadProof(requestId, file) {
    setProofError("");
    setDownloadingProofFileId(file._id);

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
      setProofError(requestError.message || "Could not download this file.");
    } finally {
      setDownloadingProofFileId("");
    }
  }
  async function handleDownloadPdf(requestId) {
    setPdfError({ id: "", message: "" });
    setDownloadingPdfId(requestId);

    try {
      const response = await fetch(
        `${API_BASE_URL}/leave-requests/${requestId}/pdf`,
        { credentials: "include" }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.message || "Could not download the PDF.");
      }

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `leave-request-${requestId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) {
      setPdfError({ id: requestId, message: requestError.message });
    } finally {
      setDownloadingPdfId("");
    }
  }

  async function handleRemoveProofFile(requestId, fileId) {
    if (!window.confirm("Remove this proof file from the pending request?")) {
      return;
    }

    setProofError("");
    setError("");
    setSuccess("");
    setRemovingProofFileId(fileId);

    try {
      const result = await apiRequest(
        `/students/${encodeURIComponent(prn)}/leave-requests/${requestId}/proof-files/${fileId}`,
        { method: "DELETE" }
      );

      setRequests((currentRequests) =>
        currentRequests.map((request) =>
          request._id === requestId ? result.data : request
        )
      );
      setSuccess("Proof file removed from your pending request.");
    } catch (requestError) {
      setProofError(requestError.message || "Could not remove this proof file.");
    } finally {
      setRemovingProofFileId("");
    }
  }

  if (isRestoringSession) {
    return (
      <main className="leave-page-state">
        <p>Loading your account…</p>
      </main>
    );
  }

  if (!user?.prn) {
    return (
      <main className="leave-page-state">
        <h1>Leave requests</h1>
        <p>Sign in as a student to manage your leave requests.</p>
        <Link to="/login/student">Go to student login</Link>
      </main>
    );
  }

  return (
    <main className="leave-page">
      {limitMessage && <UploadLimitDialog message={limitMessage} onClose={() => setLimitMessage("")} />}
      <header className="leave-brandbar">
        <Link className="leave-brand" to="/student">
          <span className="leave-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="leave-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>
        <span className="leave-brand-context">STUDENT PORTAL · SEMESTER 6</span>
      </header>

      <Link className="leave-back-link" to="/student">
        ← Student dashboard
      </Link>

      <header className="leave-heading">
        <p className="leave-kicker">STUDENT SERVICES</p>
        <h1>Leave requests</h1>
        <p>Send a request to a faculty member and follow its status.</p>
      </header>

      <section className="leave-form-card">
        <div className="leave-section-heading">
          <h2>New request</h2>
          <p>Choose the faculty member who should review it.</p>
        </div>

        <form className="leave-form" onSubmit={handleSubmit}>
          <label>
            Reviewing faculty
            <select
              name="facultyId"
              value={facultyId}
              onChange={(event) => setFacultyId(event.target.value)}
              required
            >
              <option value="">Choose a faculty member</option>
              {faculty.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name} · {member.facultyId}
                </option>
              ))}
            </select>
          </label>

          <div className="leave-date-grid">
            <label>
              Start date
              <input
                name="startDate"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
              />
            </label>

            <label>
              End date
              <input
                name="endDate"
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                required
              />
            </label>
          </div>

          <label>
            Reason
            <textarea
              name="reason"
              rows="4"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain why you are requesting leave"
              required
            />
          </label>

          <LeaveProofPicker files={proofFiles} onChange={setProofFiles}
            onLimit={setLimitMessage} disabled={isSubmitting} />

          {error && <p className="leave-error" role="alert">{error}</p>}
          {success && <p className="leave-success" role="status">{success}</p>}

          <button className="leave-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sending request…" : "Send leave request"}
          </button>
        </form>
      </section>

      <section className="leave-history">
        <div className="leave-section-heading">
          <p className="leave-kicker">YOUR RECORD</p>
          <h2>Request history</h2>
        </div>

        {isLoading ? (
          <p className="leave-empty">Loading requests…</p>
        ) : requests.length === 0 ? (
          <p className="leave-empty">You haven’t sent any leave requests yet.</p>
        ) : (
          <div className="leave-request-list">
            {requests.map((request) => {
              const assignedFaculty = faculty.find(
                (member) => member._id === request.assignedFaculty
              );

              return (
                <article className="leave-request-card" key={request._id}>
                  <div className="leave-request-top">
                    <span className={`leave-status ${request.status.toLowerCase()}`}>
                      {request.status}
                    </span>
                    <span className="leave-request-date">
                      Sent {formatDate(request.createdAt)}
                    </span>
                  </div>

                  <p className="leave-request-range">
                    {formatDate(request.startDate)} – {formatDate(request.endDate)}
                  </p>
                  <p className="leave-request-reason">{request.reason}</p>
                  <p className="leave-reviewer">
                    Sent to {assignedFaculty?.name || "assigned faculty"}
                  </p>

                  <LeavePdfDownload requestId={request._id} />

                  <section className="leave-proof-section" aria-label="Proof files">
                    <h3>Supporting files</h3>

                    {request.proofFiles?.length ? (
                      <div className="leave-proof-list">
                        {request.proofFiles.map((file) => (
                          <div className="leave-proof-row" key={file._id}>
                            <div className="leave-proof-info">
                              <span aria-hidden="true">↳</span>
                              <div>
                                <strong>{file.fileName}</strong>
                                <small>
                                  {file.fileSize
                                    ? `${(file.fileSize / 1024).toFixed(1)} KB`
                                    : "File"}
                                </small>
                              </div>
                            </div>

                            <div className="leave-proof-actions">
                              <FilePreviewActions file={file} path={`/leave-requests/${request._id}/proof-files/${file._id}`} />
                              <button
                                type="button"
                                onClick={() => handleDownloadProof(request._id, file)}
                                disabled={downloadingProofFileId === file._id}
                              >
                                {downloadingProofFileId === file._id
                                  ? "Downloading…"
                                  : "Download"}
                              </button>

                              {request.status === "PENDING" && (
                                <button
                                  type="button"
                                  className="leave-proof-remove"
                                  onClick={() =>
                                    handleRemoveProofFile(request._id, file._id)
                                  }
                                  disabled={removingProofFileId === file._id}
                                >
                                  {removingProofFileId === file._id
                                    ? "Removing…"
                                    : "Remove"}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="leave-no-proof">No supporting files attached.</p>
                    )}

                    {proofError && (
                      <p className="leave-error" role="alert">
                        {proofError}
                      </p>
                    )}

                    {request.status === "PENDING" && (
                      <form
                        className="leave-add-proof-form"
                        onSubmit={(event) =>
                          handleAddProofFiles(event, request._id)
                        }
                      >
                        <LeaveProofPicker
                          files={additionalFiles[request._id] || []}
                          onChange={(files) => setAdditionalFiles((current) => ({ ...current, [request._id]: files }))}
                          onLimit={setLimitMessage}
                          existingCount={request.proofFiles?.length || 0}
                          disabled={addingProofRequestId === request._id}
                        />
                        <button
                          type="submit"
                          disabled={addingProofRequestId === request._id || !additionalFiles[request._id]?.length}
                        >
                          {addingProofRequestId === request._id
                            ? "Uploading…"
                            : "Add files"}
                        </button>
                      </form>
                    )}
                  </section>

                  <div className="leave-request-actions">
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(request._id)}
                      disabled={downloadingPdfId === request._id}
                    >
                      {downloadingPdfId === request._id ? "Preparing PDF…" : "Download application (PDF)"}
                    </button>
                  </div>
                  {pdfError.id === request._id && (
                    <p className="leave-error" role="alert">{pdfError.message}</p>
                  )}

                  {request.reviewRemarks && (
                    <p className="leave-remarks">
                      <strong>Faculty remarks:</strong> {request.reviewRemarks}
                    </p>
                  )}

                  {request.status === "PENDING" &&
                    (editingRequestId === request._id ? (
                      <form
                        className="leave-edit-form"
                        onSubmit={(event) => handleUpdate(event, request._id)}
                      >
                        <label>
                          Start date
                          <input
                            type="date"
                            value={editDraft.startDate}
                            onChange={(event) =>
                              setEditDraft((current) => ({
                                ...current,
                                startDate: event.target.value,
                              }))
                            }
                            required
                          />
                        </label>

                        <label>
                          End date
                          <input
                            type="date"
                            min={editDraft.startDate || undefined}
                            value={editDraft.endDate}
                            onChange={(event) =>
                              setEditDraft((current) => ({
                                ...current,
                                endDate: event.target.value,
                              }))
                            }
                            required
                          />
                        </label>

                        <label>
                          Reason
                          <textarea
                            rows="3"
                            value={editDraft.reason}
                            onChange={(event) =>
                              setEditDraft((current) => ({
                                ...current,
                                reason: event.target.value,
                              }))
                            }
                            required
                          />
                        </label>

                        <div className="leave-request-actions">
                          <button type="submit" disabled={isUpdating}>
                            {isUpdating ? "Saving…" : "Save changes"}
                          </button>
                          <button
                            type="button"
                            className="leave-secondary-action"
                            onClick={() => setEditingRequestId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="leave-request-actions">
                        <button type="button" onClick={() => beginEdit(request)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="leave-delete-action"
                          onClick={() => handleDelete(request._id)}
                          disabled={deletingRequestId === request._id}
                        >
                          {deletingRequestId === request._id
                            ? "Deleting…"
                            : "Delete"}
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

export default StudentLeaveRequestsPage;
