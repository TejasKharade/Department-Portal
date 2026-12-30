import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest, API_BASE_URL } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import FilePreviewActions from "../Components/FilePreviewActions";
import pictLogo from "../assets/pict-logo.png";
import "./StudyMaterialsPage.css";

function formatFileSize(size = 0) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function StudentStudyMaterialsPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const { courseCode } = useParams();
  const [materials, setMaterials] = useState([]);
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [downloadingFileId, setDownloadingFileId] = useState("");

  const prn = user?.prn;

  useEffect(() => {
    if (!prn) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    async function loadMaterials() {
      setIsLoading(true);
      setError("");

      try {
        const [materialsResult, coursesResult] = await Promise.all([
          apiRequest(`/students/${encodeURIComponent(prn)}/study-materials`),
          apiRequest(`/students/${encodeURIComponent(prn)}/courses`)
        ]);

        if (isMounted) {
          setMaterials(materialsResult.data || []);
          setCourses(coursesResult.data || []);
        }
      } catch (requestError) {
        if (isMounted) setError(requestError.message || "Could not load study materials.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadMaterials();
    return () => { isMounted = false; };
  }, [prn]);

  const selectedCourse = useMemo(
    () => courses.find((course) => course.code.toUpperCase() === (courseCode || "").toUpperCase()),
    [courses, courseCode]
  );

  const selectedCourseMaterials = useMemo(
    () => materials.filter(
      (material) => material.courseCode.toUpperCase() === (courseCode || "").toUpperCase()
    ),
    [materials, courseCode]
  );

  const visibleCourses = useMemo(() => {
    if (courseCode) return [];
    const query = search.trim().toLowerCase();

    return [...courses]
      .sort((a, b) => a.code.localeCompare(b.code))
      .filter((course) => {
        const courseMaterials = materials.filter(
          (material) => material.courseCode.toUpperCase() === course.code.toUpperCase()
        );
        const searchableText = [
          course.code,
          course.name,
          ...courseMaterials.flatMap((material) => [
            material.title,
            material.description || "",
            ...material.files.map((file) => file.fileName)
          ])
        ].join(" ").toLowerCase();

        return !query || searchableText.includes(query);
      });
  }, [courses, materials, search, courseCode]);

  async function handleDownload(materialId, file) {
    setDownloadError("");
    setDownloadingFileId(file._id);

    try {
      const response = await fetch(
        `${API_BASE_URL}/study-materials/${materialId}/files/${file._id}/download`,
        { credentials: "include" }
      );

      if (!response.ok) {
        let result = null;
        try { result = await response.json(); } catch { /* Server may return a non-JSON error. */ }
        throw new Error(result?.message || "Could not download this file.");
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = file.fileName || "study-material";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (requestError) {
      setDownloadError(requestError.message || "Could not download this file.");
    } finally {
      setDownloadingFileId("");
    }
  }

  if (isRestoringSession) {
    return <main className="materials-page-state"><p>Loading your account…</p></main>;
  }

  if (!user?.prn) {
    return (
      <main className="materials-page-state">
        <h1>Study materials</h1>
        <p>Sign in as a student to view course materials.</p>
        <Link to="/login/student">Go to student login</Link>
      </main>
    );
  }

  return (
    <main className="materials-page">
      <header className="materials-brandbar">
        <Link className="materials-brand" to="/student">
          <span className="materials-brand-logo"><img src={pictLogo} alt="PICT logo" /></span>
          <span className="materials-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>
        <span className="materials-brand-context">STUDENT PORTAL · SEMESTER 6</span>
      </header>

      <Link className="materials-back-link" to="/student">← Student dashboard</Link>

      <header className="materials-heading">
        <p className="materials-kicker">COURSE RESOURCES</p>
        <h1>Study materials</h1>
        <p>{courseCode ? "Course resources shared by your faculty." : "Select a course to browse notes, references, and files shared by faculty."}</p>
      </header>

      {!courseCode && <section className="materials-toolbar" aria-label="Course search">
        <label>
          <span>Find a course or resource</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by course name, code, or material title"
          />
        </label>
      </section>}

      {error && <p className="materials-error" role="alert">{error}</p>}
      {downloadError && <p className="materials-error" role="alert">{downloadError}</p>}

      {isLoading ? (
        <p className="materials-empty">Loading your courses…</p>
      ) : courseCode && !selectedCourse ? (
        <section className="materials-empty">
          <p>This course could not be found in your course list.</p>
          <Link to="/student/study-materials">Back to all courses</Link>
        </section>
      ) : courseCode && selectedCourse ? (
        <section className="course-detail">
          <Link className="materials-back-link course-detail-back" to="/student/study-materials">← All courses</Link>
          <article className="course-detail-card">
            <div className="material-course-banner">
              <span className="material-course-mark" aria-hidden="true">{selectedCourse.displayAbbr || "📚"}</span>
              <div className="material-course-identity">
                <span className="material-eyebrow">COURSE STUDY MATERIALS</span>
                <h2>{selectedCourse.name}</h2>
              </div>
              <span className="material-course-code">{selectedCourse.code}</span>
            </div>
            <div className="course-detail-content">
              {selectedCourseMaterials.length === 0 ? (
                <p className="course-no-materials">No study material is available for this course yet.</p>
              ) : (
                selectedCourseMaterials.map((material) => (
                  <section className="material-resource" key={material._id}>
                    <div className="material-resource-heading">
                      <div>
                        <span className="material-resource-label">STUDY RESOURCE</span>
                        <h3>{material.title}</h3>
                      </div>
                      <span className="material-file-count">
                        {material.files.length} {material.files.length === 1 ? "file" : "files"}
                      </span>
                    </div>
                    {material.description && <p className="material-description content-description">{material.description}</p>}
                    <div className="material-files">
                      <div className="material-files-heading">
                        <strong>Files in this resource</strong>
                        <span>View or download a file</span>
                      </div>
                      {material.files.map((file) => (
                        <div className="material-file-row" key={file._id}>
                          <div className="material-file-info">
                            <span className="material-file-icon" aria-hidden="true">▤</span>
                            <div>
                              <strong>{file.fileName}</strong>
                              <small>{formatFileSize(file.fileSize)}</small>
                            </div>
                          </div>
                          <div className="file-actions-row">
                            <FilePreviewActions file={file} path={`/study-materials/${material._id}/files/${file._id}/download`} />
                            <button
                              type="button"
                              onClick={() => handleDownload(material._id, file)}
                              disabled={downloadingFileId === file._id}
                            >
                              {downloadingFileId === file._id ? "Downloading…" : "Download"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))
              )}
            </div>
          </article>
        </section>
      ) : visibleCourses.length === 0 ? (
        <p className="materials-empty">No courses match your search.</p>
      ) : (
        <section className="course-resource-list" aria-label="Your courses and study materials">
          {visibleCourses.map((course) => {
            const courseMaterials = materials.filter(
              (material) => material.courseCode.toUpperCase() === course.code.toUpperCase()
            );
            return (
              <article className="course-resource-card" key={course._id || course.code}>
                <div className="material-course-banner">
                  <span className="material-course-mark" aria-hidden="true">{course.displayAbbr || "📚"}</span>
                  <div className="material-course-identity">
                    <span className="material-eyebrow">COURSE</span>
                    <h2>{course.name}</h2>
                  </div>
                  <span className="material-course-code">{course.code}</span>
                </div>

                <div className="course-resource-summary">
                  <span className={`course-resource-status${courseMaterials.length ? " has-materials" : ""}`}>
                    {courseMaterials.length
                      ? `${courseMaterials.length} ${courseMaterials.length === 1 ? "study resource" : "study resources"}`
                      : "No study material available"}
                  </span>
                  <Link
                    className="course-resource-toggle"
                    to={`/student/study-materials/${encodeURIComponent(course.code)}`}
                  >
                    View study materials <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

export default StudentStudyMaterialsPage;
