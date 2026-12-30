import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL, apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import FilePreviewActions from "../Components/FilePreviewActions";
import UploadLimitDialog from "../Components/UploadLimitDialog";
import { uploadLimitMessage } from "../uploadLimits";
import pictLogo from "../assets/pict-logo.png";
import "./FacultyStudyMaterialsPage.css";

function formatFileSize(size = 0) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function FacultyStudyMaterialsPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const [materials, setMaterials] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseCode, setCourseCode] = useState("");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [addingToId, setAddingToId] = useState("");
  const [removingFileId, setRemovingFileId] = useState("");
  const [deletingMaterialId, setDeletingMaterialId] = useState("");
  const [downloadingFileId, setDownloadingFileId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [limitMessage, setLimitMessage] = useState("");

  useEffect(() => {
    if (!user?.facultyId) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    async function loadMaterials() {
      setIsLoading(true);
      setError("");

      try {
        const [materialResult, courseResult] = await Promise.all([
          apiRequest("/faculty/study-materials"),
          apiRequest("/faculty/courses"),
        ]);

        if (isMounted) {
          setMaterials(materialResult.data);
          setCourses(courseResult.data);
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
  }, [user?.facultyId]);

  const visibleMaterials = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return materials;

    return materials.filter(
      (material) =>
        material.title.toLowerCase().includes(query) ||
        material.courseCode.toLowerCase().includes(query) ||
        material.description.toLowerCase().includes(query)
    );
  }, [materials, search]);

  const courseByCode = useMemo(
    () => new Map(courses.map((course) => [course.code.toUpperCase(), course])),
    [courses]
  );

  const materialGroups = useMemo(() => {
    const grouped = new Map();

    for (const material of visibleMaterials) {
      const code = material.courseCode.toUpperCase();
      if (!grouped.has(code)) {
        grouped.set(code, {
          courseCode: code,
          course: courseByCode.get(code),
          materials: [],
        });
      }
      grouped.get(code).materials.push(material);
    }

    return [...grouped.values()].sort((left, right) =>
      (left.course?.name || left.courseCode).localeCompare(
        right.course?.name || right.courseCode
      )
    );
  }, [courseByCode, visibleMaterials]);

  async function handleCreate(event) {
    event.preventDefault();
    const form = event.currentTarget;

    setError("");
    setSuccess("");
    if (!selectedFiles.length) {
      setError("Select at least one file to create study material.");
      return;
    }
    const limit = uploadLimitMessage(selectedFiles, "material");
    if (limit) { setLimitMessage(limit); return; }
    setIsCreating(true);

    try {
      const formData = new FormData(form);
      selectedFiles.forEach((file) => formData.append("files", file));
      const result = await apiRequest("/study-materials", {
        method: "POST",
        body: formData,
      });

      setMaterials((current) => [result.data, ...current]);
      form.reset();
      setCourseCode("");
      setSelectedFiles([]);
      setSuccess("Study material created.");
    } catch (requestError) {
      if (requestError.code === "UPLOAD_LIMIT_EXCEEDED") setLimitMessage(requestError.message);
      else setError(requestError.message || "Could not create study material.");
    } finally {
      setIsCreating(false);
    }
  }

  function handleSelectFiles(event) {
    const files = Array.from(event.target.files || []);
    const limit = uploadLimitMessage(files, "material");
    if (limit) {
      event.target.value = "";
      setLimitMessage(limit);
      return;
    }
    setSelectedFiles((current) => {
      const next = [...current];
      for (const file of files) {
        if (!next.some((item) => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified)) {
          next.push(file);
        }
      }
      return next;
    });
    event.target.value = "";
  }

  async function handleAddFiles(event, materialId) {
    event.preventDefault();
    const form = event.currentTarget;
    const limit = uploadLimitMessage(Array.from(form.elements.files.files), "material");
    if (limit) { setLimitMessage(limit); return; }

    setError("");
    setSuccess("");
    setAddingToId(materialId);

    try {
      const result = await apiRequest(
        `/study-materials/${materialId}/files`,
        {
          method: "POST",
          body: new FormData(form),
        }
      );

      setMaterials((current) =>
        current.map((material) =>
          material._id === materialId ? result.data : material
        )
      );
      form.reset();
      setSuccess("Files added.");
    } catch (requestError) {
      if (requestError.code === "UPLOAD_LIMIT_EXCEEDED") setLimitMessage(requestError.message);
      else setError(requestError.message || "Could not add files.");
    } finally {
      setAddingToId("");
    }
  }

  async function handleRemoveFile(materialId, fileId) {
    if (!window.confirm("Remove this file from the study material?")) return;

    setError("");
    setSuccess("");
    setRemovingFileId(fileId);

    try {
      const result = await apiRequest(
        `/study-materials/${materialId}/files/${fileId}`,
        { method: "DELETE" }
      );

      setMaterials((current) =>
        current.map((material) =>
          material._id === materialId ? result.data : material
        )
      );
      setSuccess("File removed.");
    } catch (requestError) {
      setError(requestError.message || "Could not remove this file.");
    } finally {
      setRemovingFileId("");
    }
  }

  async function handleDeleteMaterial(material) {
    const shouldDelete = window.confirm(
      `Delete “${material.title}” and all of its attached files?`
    );

    if (!shouldDelete) return;

    setError("");
    setSuccess("");
    setDeletingMaterialId(material._id);

    try {
      await apiRequest(`/study-materials/${material._id}`, {
        method: "DELETE",
      });

      setMaterials((current) =>
        current.filter((item) => item._id !== material._id)
      );
      setSuccess("Study material and its files deleted.");
    } catch (requestError) {
      setError(requestError.message || "Could not delete the study material.");
    } finally {
      setDeletingMaterialId("");
    }
  }

  async function handleDownload(materialId, file) {
    setError("");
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
          // The server may return a non-JSON error response.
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
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (requestError) {
      setError(requestError.message || "Could not download this file.");
    } finally {
      setDownloadingFileId("");
    }
  }

  if (isRestoringSession) {
    return (
      <main className="faculty-materials-state">
        <p>Loading your account…</p>
      </main>
    );
  }

  if (!user?.facultyId) {
    return (
      <main className="faculty-materials-state">
        <h1>Study materials</h1>
        <p>Sign in as faculty to manage course materials.</p>
        <Link to="/login/faculty">Go to faculty login</Link>
      </main>
    );
  }

  return (
    <main className="faculty-materials-page">
      {limitMessage && <UploadLimitDialog message={limitMessage} onClose={() => setLimitMessage("")} />}
      <header className="faculty-materials-brandbar">
        <Link className="faculty-materials-brand" to="/faculty">
          <span className="faculty-materials-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="faculty-materials-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>
        <span className="faculty-materials-brand-context">FACULTY PORTAL · SEMESTER 6</span>
      </header>

      <Link className="faculty-materials-back" to="/faculty">
        ← Faculty dashboard
      </Link>

      <header className="faculty-materials-heading">
        <p className="faculty-materials-kicker">COURSE RESOURCES</p>
        <h1>Study materials</h1>
        <p>Create a resource and attach one or more files for a course.</p>
      </header>

      {error && <p className="faculty-materials-error" role="alert">{error}</p>}
      {success && (
        <p className="faculty-materials-success" role="status">{success}</p>
      )}

      <section className="faculty-material-create">
        <div className="faculty-material-section-heading">
          <h2>Add study material</h2>
          <p>Enter the exact course code used by the department.</p>
        </div>

        <div className="faculty-material-create-layout">
          <form className="faculty-material-form" onSubmit={handleCreate}>
            <div className="faculty-material-form-grid">
              <label>
                Course code
                <input
                  name="courseCode"
                  value={courseCode}
                  onChange={(event) => setCourseCode(event.target.value)}
                  placeholder="e.g. 2646PC11"
                  required
                />
              </label>

              <label>
                Title
                <input name="title" placeholder="Material title" required />
              </label>
            </div>

            <label>
              Description
              <textarea
                name="description"
                rows="3"
                placeholder="Briefly describe these resources"
                required
              />
            </label>

            <label>
              Files
              <input type="file" multiple onChange={handleSelectFiles} disabled={isCreating} />
              <small>Select multiple files at once or choose more files in another selection.</small>
            </label>

            {selectedFiles.length > 0 && (
              <ul className="faculty-selected-files" aria-label="Files ready to upload">
                {selectedFiles.map((file, index) => (
                  <li key={`${file.name}-${file.size}-${file.lastModified}`}>
                    <span>{file.name} · {formatFileSize(file.size)}</span>
                    <button type="button" disabled={isCreating} onClick={() => setSelectedFiles((current) => current.filter((_, i) => i !== index))}>
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <button type="submit" disabled={isCreating}>
              {isCreating ? "Creating…" : "Create study material"}
            </button>
          </form>

          <aside className="faculty-course-reference">
          <div className="faculty-course-reference-heading">
            <div>
              <h3>Course code reference</h3>
              <p>Use the exact course code when creating a resource.</p>
            </div>
            <span>{courses.length} active courses</span>
          </div>

          {isLoading ? (
            <p className="faculty-course-reference-empty">Loading courses…</p>
          ) : courses.length === 0 ? (
            <p className="faculty-course-reference-empty">
              No active courses are available.
            </p>
          ) : (
            <div className="faculty-course-reference-list">
              {courses.map((course) => (
                <div className="faculty-course-reference-row" key={course._id}>
                  <code>{course.code}</code>
                  <span>{course.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCourseCode(course.code);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    aria-label={`Use course code ${course.code}`}
                  >
                    Use code
                  </button>
                </div>
              ))}
            </div>
          )}
          </aside>
        </div>
      </section>

      <section className="faculty-material-history">
        <div className="faculty-material-section-heading">
          <p className="faculty-materials-kicker">SHARED RESOURCES</p>
          <h2>Course materials</h2>
        </div>

        <label className="faculty-material-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by course, title, or description"
            aria-label="Search study materials"
          />
        </label>

        {isLoading ? (
          <p className="faculty-materials-empty">Loading materials…</p>
        ) : visibleMaterials.length === 0 ? (
          <p className="faculty-materials-empty">
            {materials.length === 0
              ? "No study materials have been added yet."
              : "No materials match your search."}
          </p>
        ) : (
          <div className="faculty-material-scrollbox">
            <div className="faculty-material-list">
              {materialGroups.map((group) => (
                <section className="faculty-material-course-group" key={group.courseCode}>
                  <header className="faculty-material-course-group-heading">
                    <div>
                      <span>COURSE MATERIALS</span>
                      <h3>{group.course?.name || "Course name unavailable"}</h3>
                      <code>{group.courseCode}</code>
                    </div>
                    <strong>
                      {group.materials.length} {group.materials.length === 1 ? "resource" : "resources"}
                    </strong>
                  </header>
                  <div className="faculty-material-course-resources">
                    {group.materials.map((material) => {
                      const isOwner = String(material.createdBy) === String(user.id);

                      return (
                        <article className="faculty-material-card" key={material._id}>
                    <div className="faculty-material-card-heading">
                      <div>
                        <h3>{material.title}</h3>
                      </div>
                      <div className="faculty-material-card-tools">
                        <span className="faculty-material-count">
                          {material.files.length}{" "}
                          {material.files.length === 1 ? "file" : "files"}
                        </span>
                        {isOwner && (
                          <button
                            type="button"
                            className="faculty-material-delete-record"
                            onClick={() => handleDeleteMaterial(material)}
                            disabled={deletingMaterialId === material._id}
                          >
                            {deletingMaterialId === material._id
                              ? "Deleting…"
                              : "Delete material"}
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="faculty-material-description content-description">
                      {material.description}
                    </p>

                    <div className="faculty-material-files">
                      {material.files.map((file) => (
                        <div className="faculty-material-file" key={file._id}>
                          <div>
                            <strong>{file.fileName}</strong>
                            <small>{formatFileSize(file.fileSize)}</small>
                          </div>

                          <div className="faculty-material-file-actions">
                            <FilePreviewActions file={file} path={`/study-materials/${material._id}/files/${file._id}/download`} />
                            <button
                              type="button"
                              onClick={() => handleDownload(material._id, file)}
                              disabled={downloadingFileId === file._id}
                            >
                              {downloadingFileId === file._id
                                ? "Downloading…"
                                : "Download"}
                            </button>

                            {isOwner && (
                              <button
                                type="button"
                                className="faculty-material-remove"
                                onClick={() =>
                                  handleRemoveFile(material._id, file._id)
                                }
                                disabled={removingFileId === file._id}
                              >
                                {removingFileId === file._id
                                  ? "Removing…"
                                  : "Remove"}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {isOwner && (
                      <form
                        className="faculty-material-add-files"
                        onSubmit={(event) =>
                          handleAddFiles(event, material._id)
                        }
                      >
                        <label>
                          Add files
                          <input name="files" type="file" multiple required onChange={(event) => {
                            const limit = uploadLimitMessage(Array.from(event.currentTarget.files || []), "material");
                            if (limit) { event.currentTarget.value = ""; setLimitMessage(limit); }
                          }} />
                        </label>
                        <button
                          type="submit"
                          disabled={addingToId === material._id}
                        >
                          {addingToId === material._id
                            ? "Uploading…"
                            : "Add files"}
                        </button>
                      </form>
                    )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default FacultyStudyMaterialsPage;
