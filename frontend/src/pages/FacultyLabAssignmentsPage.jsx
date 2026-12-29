import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import pictLogo from "../assets/pict-logo.png";
import "./FacultyLabAssignmentsPage.css";

function toDateInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return "No deadline";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatTrack(track) {
  if (track === "FDE_BDF") return "FDE / BDF";
  if (track === "IRT_3DV") return "IRT / 3DV";
  return "All tracks";
}

function getExperimentNumber(title = "") {
  const match = title.match(/^\s*(?:experiment|expt\.?|tutorial)[\s#]*(\d+)/i);
  return match ? Number(match[1]) : null;
}

function FacultyLabAssignmentsPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState("");
  const [unpublishingId, setUnpublishingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!user?.facultyId) {
      setIsLoading(false);
      return undefined;
    }

    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setError("");
      try {
        const [assignmentResult, courseResult] = await Promise.all([
          apiRequest("/faculty/lab-assignments"),
          apiRequest("/faculty/courses"),
        ]);
        if (isMounted) {
          setAssignments(assignmentResult.data || []);
          setCourses(courseResult.data || []);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(requestError.message || "Could not load lab experiments.");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadPage();
    return () => {
      isMounted = false;
    };
  }, [user?.facultyId]);

  const groups = useMemo(() => {
    const courseByCode = new Map(
      courses.map((course) => [course.code.toUpperCase(), course])
    );
    const grouped = new Map();

    for (const assignment of assignments) {
      const courseCode = assignment.courseCode.toUpperCase();
      const part = assignment.part || "";
      const track = assignment.track || "ALL";
      const key = `${courseCode}|${part}|${track}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          courseCode,
          course: courseByCode.get(courseCode),
          part,
          track,
          assignments: [],
        });
      }
      grouped.get(key).assignments.push(assignment);
    }

    return [...grouped.values()]
      .map((group) => ({
        ...group,
        assignments: [...group.assignments].sort((left, right) => {
          const leftNumber = getExperimentNumber(left.title) ?? Number.MAX_SAFE_INTEGER;
          const rightNumber = getExperimentNumber(right.title) ?? Number.MAX_SAFE_INTEGER;
          const numberDifference = leftNumber - rightNumber;
          return numberDifference || left.title.localeCompare(right.title);
        }),
      }))
      .sort((left, right) => {
      const leftLabel = `${left.course?.name || left.courseCode} ${left.part} ${left.track}`;
      const rightLabel = `${right.course?.name || right.courseCode} ${right.part} ${right.track}`;
      return leftLabel.localeCompare(rightLabel);
      });
  }, [assignments, courses]);

  const visibleGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return groups;

    return groups
      .map((group) => {
        const matchesCourse = `${group.course?.name || ""} ${group.courseCode}`
          .toLowerCase().includes(query);
        return {
          ...group,
          assignments: matchesCourse ? group.assignments : group.assignments.filter((assignment) =>
            `${assignment.title} ${assignment.description} ${assignment.courseCode}`
              .toLowerCase().includes(query)
          ),
          matchesCourse
        };
      })
      .filter((group) => group.matchesCourse || group.assignments.length > 0);
  }, [groups, search]);

  const publishedCount = assignments.filter((item) => item.isPublished).length;

  async function handlePost(event, assignment) {
    event.preventDefault();
    const dueDate = event.currentTarget.elements.dueDate.value;
    setSavingId(assignment._id);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest(
        `/faculty/lab-assignments/${assignment._id}`,
        {
          method: "PATCH",
          body: {
            dueDate: dueDate || null,
            isPublished: true,
          },
        }
      );
      setAssignments((current) =>
        current.map((item) => (item._id === assignment._id ? result.data : item))
      );
      setSuccess(
        assignment.isPublished
          ? "Assignment deadline updated."
          : "Assignment posted to students."
      );
    } catch (requestError) {
      setError(requestError.message || "Could not post this assignment.");
    } finally {
      setSavingId("");
    }
  }

  async function handleUnpublish(assignment) {
    if (!window.confirm(`Unpublish “${assignment.title}” from students?`)) return;

    setUnpublishingId(assignment._id);
    setError("");
    setSuccess("");
    try {
      const result = await apiRequest(
        `/faculty/lab-assignments/${assignment._id}`,
        { method: "PATCH", body: { isPublished: false } }
      );
      setAssignments((current) =>
        current.map((item) => (item._id === assignment._id ? result.data : item))
      );
      setSuccess("Assignment removed from the student page.");
    } catch (requestError) {
      setError(requestError.message || "Could not unpublish this assignment.");
    } finally {
      setUnpublishingId("");
    }
  }

  if (isRestoringSession) {
    return <main className="faculty-lab-state">Loading your account…</main>;
  }

  if (!user?.facultyId) {
    return (
      <main className="faculty-lab-state">
        <h1>Lab assignments</h1>
        <p>Sign in as faculty to post lab work for students.</p>
        <Link to="/login/faculty">Go to faculty login</Link>
      </main>
    );
  }

  return (
    <main className="faculty-lab-page">
      <header className="faculty-lab-brandbar">
        <Link className="faculty-lab-brand" to="/faculty">
          <span className="faculty-lab-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="faculty-lab-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>
        <span className="faculty-lab-brand-context">FACULTY PORTAL · SEMESTER 6</span>
      </header>

      <Link className="faculty-lab-back" to="/faculty">← Faculty dashboard</Link>

      <header className="faculty-lab-heading">
        <div>
          <p className="faculty-lab-kicker">PRACTICAL WORK</p>
          <h1>Lab assignments</h1>
          <p>Choose an experiment, set its deadline, and post it to the matching students.</p>
        </div>
        <div className="faculty-lab-count">
          <strong>{publishedCount}</strong>
          <span>posted</span>
        </div>
      </header>

      {error && <p className="faculty-lab-alert faculty-lab-error" role="alert">{error}</p>}
      {success && <p className="faculty-lab-alert faculty-lab-success" role="status">{success}</p>}

      <label className="faculty-lab-search">
        <span aria-hidden="true">⌕</span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search experiments or course codes"
          aria-label="Search lab experiments"
        />
      </label>

      {isLoading ? (
        <p className="faculty-lab-empty">Loading lab experiments…</p>
      ) : visibleGroups.length === 0 ? (
        <p className="faculty-lab-empty">
          {assignments.length ? "No experiments match your search." : "No lab experiments are available."}
        </p>
      ) : (
        <div className="faculty-lab-groups">
          {visibleGroups.map((group) => (
            <section className="faculty-lab-group" key={group.key}>
              <header className="faculty-lab-group-heading">
                <div>
                  <p>LAB COURSE</p>
                  <h2>{group.course?.name || group.courseCode}</h2>
                  <div className="faculty-lab-group-meta">
                    <span>{group.courseCode}</span>
                    {group.part && <strong>{group.part === "PE_II" ? "PE-II" : "PE-III"}</strong>}
                    <span>{formatTrack(group.track)}</span>
                  </div>
                </div>
                <span className="faculty-lab-group-count">{group.assignments.length} experiments</span>
              </header>

              <div className="faculty-lab-experiment-list">
                {group.assignments.map((assignment) => (
                  <article className="faculty-lab-experiment" key={assignment._id}>
                    <div className="faculty-lab-experiment-heading">
                      <div className="faculty-lab-experiment-title">
                        {getExperimentNumber(assignment.title) !== null && (
                          <span aria-label={`Experiment ${getExperimentNumber(assignment.title)}`}>
                            {String(getExperimentNumber(assignment.title)).padStart(2, "0")}
                          </span>
                        )}
                        <h3>{assignment.title}</h3>
                      </div>
                      <span className={assignment.isPublished ? "faculty-lab-posted" : "faculty-lab-draft"}>
                        {assignment.isPublished ? "Posted" : "Not posted"}
                      </span>
                    </div>
                    <p className="content-description">{assignment.description}</p>
                    <form onSubmit={(event) => handlePost(event, assignment)}>
                      <label>
                        Due date <span>(optional)</span>
                        <input
                          name="dueDate"
                          type="date"
                          defaultValue={toDateInputValue(assignment.dueDate)}
                        />
                      </label>
                      <div className="faculty-lab-actions">
                        <button type="submit" disabled={savingId === assignment._id}>
                          {savingId === assignment._id
                            ? "Saving…"
                            : assignment.isPublished
                              ? "Save deadline"
                              : "Post to students"}
                        </button>
                        {assignment.isPublished && (
                          <button
                            type="button"
                            className="faculty-lab-unpublish"
                            onClick={() => handleUnpublish(assignment)}
                            disabled={unpublishingId === assignment._id}
                          >
                            {unpublishingId === assignment._id ? "Removing…" : "Unpublish"}
                          </button>
                        )}
                        {assignment.isPublished && (
                          <span className="faculty-lab-current-deadline">
                            Current: {formatDate(assignment.dueDate)}
                          </span>
                        )}
                        {assignment.isPublished && (
                          <Link
                            className="faculty-lab-submissions-link"
                            to={`/faculty/lab-assignments/${assignment._id}/submissions`}
                          >
                            View submissions →
                          </Link>
                        )}
                      </div>
                    </form>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

export default FacultyLabAssignmentsPage;
