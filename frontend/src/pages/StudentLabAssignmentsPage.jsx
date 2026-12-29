import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import FilePreviewActions from "../Components/FilePreviewActions";
import pictLogo from "../assets/pict-logo.png";
import "./StudentLabAssignmentsPage.css";

function formatDate(value) {
  if (!value) return "No deadline";

  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function isPastDue(value) {
  return Boolean(value) && new Date(value).getTime() < Date.now();
}

function getExperimentNumber(title = "") {
  const match = title.match(/^\s*(?:experiment|expt\.?|tutorial)[\s#]*(\d+)/i);
  return match ? Number(match[1]) : null;
}

function StudentLabAssignmentsPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [busyAssignmentId, setBusyAssignmentId] = useState("");
  const [busySubmissionId, setBusySubmissionId] = useState("");
  const [removingFileId, setRemovingFileId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const prn = user?.prn;

  useEffect(() => {
    if (!prn) {
      setIsLoading(false);
      return undefined;
    }

    let isMounted = true;

    async function loadAssignments() {
      setIsLoading(true);
      setError("");

      try {
        const [assignmentResult, submissionResult, courseResult] = await Promise.all([
          apiRequest(`/students/${encodeURIComponent(prn)}/lab-assignments`),
          apiRequest(`/students/${encodeURIComponent(prn)}/submissions`),
          apiRequest(`/students/${encodeURIComponent(prn)}/courses`),
        ]);

        if (isMounted) {
          setAssignments(assignmentResult.data || []);
          setSubmissions(submissionResult.data || []);
          setCourses(courseResult.data || []);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(requestError.message || "Could not load lab assignments.");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadAssignments();
    return () => {
      isMounted = false;
    };
  }, [prn]);

  const submissionByAssignment = useMemo(() => {
    return new Map(
      submissions.map((submission) => [
        String(submission.labAssignment?._id || submission.labAssignment),
        submission,
      ])
    );
  }, [submissions]);

  const visibleAssignments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return assignments.filter((assignment) => {
      const submission = submissionByAssignment.get(String(assignment._id));
      const status = submission?.status || "PENDING";
      const matchesFilter =
        filter === "ALL" ||
        (filter === "PENDING" && !submission) ||
        (filter === "SUBMITTED" && status === "SUBMITTED") ||
        (filter === "LATE" && status === "LATE");
      const searchable = `${assignment.title} ${assignment.courseCode} ${assignment.description}`.toLowerCase();

      return matchesFilter && (!query || searchable.includes(query));
    });
  }, [assignments, filter, search, submissionByAssignment]);

  const assignmentGroups = useMemo(() => {
    const courseByCode = new Map(
      courses.map((course) => [course.code.toUpperCase(), course])
    );
    const groups = new Map();

    for (const assignment of visibleAssignments) {
      const code = assignment.courseCode.toUpperCase();
      const part = assignment.part || "";
      const groupKey = `${code}|${part}`;
      if (!groups.has(groupKey)) {
        groups.set(groupKey, { courseCode: code, part, assignments: [] });
      }
      groups.get(groupKey).assignments.push(assignment);
    }

    return [...groups.entries()]
      .map(([groupKey, group]) => ({
        ...group,
        groupKey,
        course: courseByCode.get(group.courseCode),
        assignments: [...group.assignments].sort((left, right) => {
          const leftNumber = getExperimentNumber(left.title) ?? Number.MAX_SAFE_INTEGER;
          const rightNumber = getExperimentNumber(right.title) ?? Number.MAX_SAFE_INTEGER;
          const numberDifference = leftNumber - rightNumber;
          return numberDifference || left.title.localeCompare(right.title);
        }),
      }))
      .sort((left, right) => {
        const leftName = `${left.course?.name || left.courseCode} ${left.part}`;
        const rightName = `${right.course?.name || right.courseCode} ${right.part}`;
        return leftName.localeCompare(rightName);
      });
  }, [courses, visibleAssignments]);

  async function handleCreateSubmission(event, assignment) {
    event.preventDefault();
    const form = event.currentTarget;
    const selectedFiles = form.elements.files.files;

    if (!selectedFiles.length) {
      setError("Choose at least one file to submit.");
      return;
    }

    if (selectedFiles.length > 10) {
      setError("A submission can contain at most 10 files.");
      return;
    }

    setError("");
    setSuccess("");
    setBusyAssignmentId(assignment._id);

    try {
      const result = await apiRequest(
        `/students/${encodeURIComponent(prn)}/lab-assignments/${assignment._id}/submissions`,
        { method: "POST", body: new FormData(form) }
      );
      setSubmissions((current) => [...current, result.data]);
      form.reset();
      setSuccess(`Submission sent for ${assignment.title}.`);
    } catch (requestError) {
      setError(requestError.message || "Could not submit these files.");
    } finally {
      setBusyAssignmentId("");
    }
  }

  async function handleAddFiles(event, submission) {
    event.preventDefault();
    const form = event.currentTarget;
    const selectedFiles = form.elements.files.files;

    if (!selectedFiles.length) {
      setError("Choose at least one file to add.");
      return;
    }

    if (submission.files.length + selectedFiles.length > 10) {
      setError("A submission can contain at most 10 files in total.");
      return;
    }

    setError("");
    setSuccess("");
    setBusySubmissionId(submission._id);

    try {
      const result = await apiRequest(
        `/students/${encodeURIComponent(prn)}/submissions/${submission._id}/files`,
        { method: "POST", body: new FormData(form) }
      );
      setSubmissions((current) =>
        current.map((item) => (item._id === submission._id ? result.data : item))
      );
      form.reset();
      setSuccess("Files added to your submission.");
    } catch (requestError) {
      setError(requestError.message || "Could not add these files.");
    } finally {
      setBusySubmissionId("");
    }
  }

  async function handleRemoveFile(submission, file) {
    if (!window.confirm(`Remove “${file.fileName}” from this submission?`)) return;

    setError("");
    setSuccess("");
    setRemovingFileId(file._id);

    try {
      const result = await apiRequest(
        `/students/${encodeURIComponent(prn)}/submissions/${submission._id}/files/${file._id}`,
        { method: "DELETE" }
      );

      if (result.data) {
        setSubmissions((current) =>
          current.map((item) => (item._id === submission._id ? result.data : item))
        );
      } else {
        setSubmissions((current) =>
          current.filter((item) => item._id !== submission._id)
        );
      }
      setSuccess("Submission file removed.");
    } catch (requestError) {
      setError(requestError.message || "Could not remove this file.");
    } finally {
      setRemovingFileId("");
    }
  }

  if (isRestoringSession) {
    return <main className="lab-assignments-state">Loading your account…</main>;
  }

  if (!prn) {
    return (
      <main className="lab-assignments-state">
        <h1>Lab assignments</h1>
        <p>Sign in as a student to view and submit your lab work.</p>
        <Link to="/login/student">Go to student login</Link>
      </main>
    );
  }

  const pendingCount = assignments.filter(
    (assignment) => !submissionByAssignment.has(String(assignment._id))
  ).length;

  return (
    <main className="lab-assignments-page">
      <header className="lab-assignments-brandbar">
        <Link className="lab-assignments-brand" to="/student">
          <span className="lab-assignments-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="lab-assignments-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>
        <span className="lab-assignments-brand-context">STUDENT PORTAL · SEMESTER 6</span>
      </header>

      <Link className="lab-assignments-back" to="/student">
        ← Student dashboard
      </Link>

      <header className="lab-assignments-heading">
        <div>
          <p className="lab-assignments-kicker">PRACTICAL WORK</p>
          <h1>Lab assignments</h1>
          <p>Review faculty-posted work and manage each assignment submission.</p>
        </div>
        <div className="lab-assignments-summary">
          <strong>{pendingCount}</strong>
          <span>pending</span>
        </div>
      </header>

      {error && <p className="lab-assignments-alert lab-assignments-error" role="alert">{error}</p>}
      {success && <p className="lab-assignments-alert lab-assignments-success" role="status">{success}</p>}

      <section className="lab-assignments-toolbar" aria-label="Assignment filters">
        <label className="lab-assignments-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search assignments or course codes"
            aria-label="Search assignments"
          />
        </label>
        <div className="lab-assignments-filters">
          {[
            ["ALL", "All"],
            ["PENDING", "Pending"],
            ["SUBMITTED", "Submitted"],
            ["LATE", "Late"],
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={filter === value ? "is-selected" : ""}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {isLoading ? (
        <p className="lab-assignments-empty">Loading assignments…</p>
      ) : assignmentGroups.length === 0 ? (
        <section className="lab-assignments-empty">
          <span aria-hidden="true">✓</span>
          <h2>{assignments.length ? "No matching assignments" : "No assignments posted yet"}</h2>
          <p>
            {assignments.length
              ? "Try a different search or status filter."
              : "Faculty-posted lab assignments will appear here when they are available."}
          </p>
        </section>
      ) : (
        <div className="lab-course-groups" aria-label="Lab assignments grouped by course">
          {assignmentGroups.map((group) => (
            <section className="lab-course-group" key={group.groupKey}>
              <header className="lab-course-group-heading">
                <div>
                  <p>LAB COURSE</p>
                  <h2>{group.course?.name || group.courseCode}</h2>
                  <div className="lab-course-group-subtitle">
                    <span>{group.courseCode}</span>
                    {group.part && (
                      <strong>{group.part === "PE_II" ? "PE-II" : "PE-III"}</strong>
                    )}
                  </div>
                </div>
                <span className="lab-course-group-count">
                  {group.assignments.length} {group.assignments.length === 1 ? "assignment" : "assignments"}
                </span>
              </header>
              <div className="lab-course-assignment-grid">
          {group.assignments.map((assignment) => {
            const submission = submissionByAssignment.get(String(assignment._id));
            const experimentNumber = getExperimentNumber(assignment.title);
            const status = submission?.status || "PENDING";
            const overdue = !submission && isPastDue(assignment.dueDate);
            const statusLabel = submission
              ? status === "LATE" ? "Submitted late" : "Submitted"
              : overdue ? "Past due · not submitted" : "Not submitted";

            return (
              <article className="lab-assignment-card" key={assignment._id}>
                <div className="lab-assignment-card-top">
                  <div className="lab-assignment-title-block">
                    {experimentNumber !== null && (
                      <span
                        className="lab-assignment-sequence"
                        aria-label={`Experiment ${experimentNumber}`}
                      >
                        {String(experimentNumber).padStart(2, "0")}
                      </span>
                    )}
                    <h2>{assignment.title}</h2>
                  </div>
                  <span className={`lab-assignment-status status-${status.toLowerCase()}${overdue ? " status-overdue" : ""}`}>
                    {statusLabel}
                  </span>
                </div>

                <p className="lab-assignment-description content-description">{assignment.description}</p>

                <div className="lab-assignment-meta">
                  <span><strong>Due</strong> {formatDate(assignment.dueDate)}</span>
                  {assignment.track && assignment.track !== "ALL" && (
                    <span><strong>Track</strong> {assignment.track.replaceAll("_", " / ")}</span>
                  )}
                </div>

                {submission ? (
                  <div className="lab-submission-panel">
                    <div className="lab-submission-heading">
                      <div>
                        <h3>Your submission</h3>
                        <p>Sent {formatDate(submission.submittedAt)} · {submission.files.length}/10 files</p>
                      </div>
                      {submission.status === "LATE" && <span className="lab-late-note">Late submission recorded</span>}
                    </div>

                    <ul className="lab-submission-files">
                      {submission.files.map((file) => (
                        <li key={file._id}>
                          <span title={file.fileName}>{file.fileName}</span>
                          <FilePreviewActions file={file} path={`/students/${encodeURIComponent(prn)}/submissions/${submission._id}/files/${file._id}/download`} showDownload />
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(submission, file)}
                            disabled={removingFileId === file._id}
                          >
                            {removingFileId === file._id ? "Removing…" : "Remove"}
                          </button>
                        </li>
                      ))}
                    </ul>

                    {submission.files.length < 10 && (
                      <form className="lab-assignment-upload" onSubmit={(event) => handleAddFiles(event, submission)}>
                        <label>
                          Add files
                          <input name="files" type="file" multiple required />
                        </label>
                        <button type="submit" disabled={busySubmissionId === submission._id}>
                          {busySubmissionId === submission._id ? "Uploading…" : "Add to submission"}
                        </button>
                      </form>
                    )}
                  </div>
                ) : (
                  <form className="lab-assignment-first-submit" onSubmit={(event) => handleCreateSubmission(event, assignment)}>
                    <label>
                      Choose files <span>(up to 10)</span>
                      <input name="files" type="file" multiple required />
                    </label>
                    <button type="submit" disabled={busyAssignmentId === assignment._id}>
                      {busyAssignmentId === assignment._id ? "Submitting…" : "Submit assignment"}
                    </button>
                    {overdue && <p>You can still submit; it will be marked late.</p>}
                  </form>
                )}
              </article>
            );
          })}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

export default StudentLabAssignmentsPage;
