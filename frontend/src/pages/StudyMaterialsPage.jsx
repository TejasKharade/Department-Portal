import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest, API_BASE_URL } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import "./StudyMaterialsPage.css";

function formatFileSize(size = 0) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function StudentStudyMaterialsPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [materials, setMaterials] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [downloadingFileId, setDownloadingFileId] = useState("");

  const prn = user?.prn;
  const selectedCourseCode = searchParams.get("courseCode") || "All";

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
        const result = await apiRequest(
          `/students/${encodeURIComponent(prn)}/study-materials`
        );

        if (isMounted) {
          setMaterials(result.data);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(requestError.message || "Could not load study materials.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadMaterials();

    return () => {
      isMounted = false;
    };
  }, [prn]);

  const courseCodes = useMemo(() => {
    const codes = [...new Set(materials.map((material) => material.courseCode))];

    if (selectedCourseCode !== "All" && !codes.includes(selectedCourseCode)) {
      codes.push(selectedCourseCode);
    }

    return codes.sort();
  }, [materials, selectedCourseCode]);

  const visibleMaterials = useMemo(() => {
    const query = search.trim().toLowerCase();

    return materials.filter((material) => {
      const matchesCourse =
        selectedCourseCode === "All" ||
        material.courseCode === selectedCourseCode;

      const fileNames = material.files
        .map((file) => file.fileName)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query ||
        material.title.toLowerCase().includes(query) ||
        material.description.toLowerCase().includes(query) ||
        material.courseCode.toLowerCase().includes(query) ||
        fileNames.includes(query);

      return matchesCourse && matchesSearch;
    });
  }, [materials, search, selectedCourseCode]);

  function handleCourseChange(event) {
    const courseCode = event.target.value;

    setSearchParams(
      courseCode === "All" ? {} : { courseCode }
    );
  }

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

        try {
          result = await response.json();
        } catch {
          // The server might return a non-JSON error.
        }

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
    return (
      <main className="materials-page-state">
        <p>Loading your account…</p>
      </main>
    );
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
      <Link className="materials-back-link" to="/student">
        ← Student dashboard
      </Link>

      <header className="materials-heading">
        <p className="materials-kicker">COURSE RESOURCES</p>
        <h1>Study materials</h1>
        <p>Open files shared by faculty for your courses.</p>
      </header>

      <section className="materials-toolbar" aria-label="Material filters">
        <label>
          <span>Course</span>
          <select value={selectedCourseCode} onChange={handleCourseChange}>
            <option value="All">All courses</option>
            {courseCodes.map((courseCode) => (
              <option key={courseCode} value={courseCode}>
                {courseCode}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Search</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search titles, descriptions, or filenames"
          />
        </label>
      </section>

      {error && <p className="materials-error" role="alert">{error}</p>}
      {downloadError && (
        <p className="materials-error" role="alert">{downloadError}</p>
      )}

      {isLoading ? (
        <p className="materials-empty">Loading study materials…</p>
      ) : visibleMaterials.length === 0 ? (
        <p className="materials-empty">
          {materials.length === 0
            ? "No study materials have been shared yet."
            : "No materials match this course or search."}
        </p>
      ) : (
        <section className="materials-list" aria-label="Study materials">
          {visibleMaterials.map((material) => (
            <article className="material-card" key={material._id}>
              <div className="material-heading">
                <div>
                  <span className="material-course-code">
                    {material.courseCode}
                  </span>
                  <h2>{material.title}</h2>
                </div>
                <span className="material-file-count">
                  {material.files.length}{" "}
                  {material.files.length === 1 ? "file" : "files"}
                </span>
              </div>

              <p className="material-description">{material.description}</p>

              <div className="material-files">
                {material.files.map((file) => (
                  <div className="material-file-row" key={file._id}>
                    <div className="material-file-info">
                      <span className="material-file-icon" aria-hidden="true">
                        ↳
                      </span>
                      <div>
                        <strong>{file.fileName}</strong>
                        <small>{formatFileSize(file.fileSize)}</small>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownload(material._id, file)}
                      disabled={downloadingFileId === file._id}
                    >
                      {downloadingFileId === file._id
                        ? "Downloading…"
                        : "Download"}
                    </button>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default StudentStudyMaterialsPage;
