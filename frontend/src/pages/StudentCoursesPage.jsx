import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import pictLogo from "../assets/pict-logo.png";
import "./StudentCoursesPage.css";

const categoryLabels = {
  CORE: "Core",
  PE_II: "Program Elective II",
  PE_III: "Program Elective III",
  LAB: "Lab",
  MDM: "Multidisciplinary",
  OE: "Open Elective",
};

function StudentCoursesPage() {
  const { user, isLoading: isRestoringSession } = useAuth();
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const prn = user?.prn;

  useEffect(() => {
    if (!prn) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    async function loadCourses() {
      setIsLoading(true);
      setError("");

      try {
        const result = await apiRequest(
          `/students/${encodeURIComponent(prn)}/courses`
        );

        if (isMounted) {
          setCourses(result.data);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(requestError.message || "Could not load courses.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadCourses();

    return () => {
      isMounted = false;
    };
  }, [prn]);

  const categories = useMemo(
    () => ["All", ...new Set(courses.map((course) => course.category))],
    [courses]
  );

  const visibleCourses = courses.filter((course) => {
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      course.name.toLowerCase().includes(query) ||
      course.code.toLowerCase().includes(query) ||
      course.displayAbbr.toLowerCase().includes(query);

    const matchesCategory =
      selectedCategory === "All" || course.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  if (isRestoringSession) {
    return (
      <main className="courses-page-state">
        <p>Loading your account…</p>
      </main>
    );
  }

  if (!user?.prn) {
    return (
      <main className="courses-page-state">
        <h1>Courses</h1>
        <p>Sign in as a student to view your courses.</p>
        <Link to="/login/student">Go to student login</Link>
      </main>
    );
  }

  return (
    <main className="courses-page">
      <header className="courses-brandbar">
        <Link className="courses-brand" to="/student">
          <span className="courses-brand-logo">
            <img src={pictLogo} alt="PICT logo" />
          </span>
          <span className="courses-brand-copy">
            <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
            <span>AI &amp; DS Department Portal</span>
          </span>
        </Link>
        <span className="courses-brand-context">STUDENT PORTAL · SEMESTER 6</span>
      </header>

      <Link className="courses-back-link" to="/student">
        ← Student dashboard
      </Link>

      <header className="courses-page-heading">
        <div>
          <p className="courses-kicker">SEMESTER 6 · YOUR TRACK</p>
          <h1>Courses</h1>
          <p>Browse the courses available to your assigned track.</p>
        </div>
        <span className="courses-track-badge">
          {user.assignedTrack === "FDE_BDF" ? "FDE / BDF" : "IRT / 3DV"}
        </span>
      </header>

      <section className="courses-toolbar" aria-label="Course search and filters">
        <label className="courses-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by course name or code"
            aria-label="Search courses"
          />
        </label>

        <div className="category-filters" aria-label="Filter by category">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={
                selectedCategory === category
                  ? "category-filter active"
                  : "category-filter"
              }
              onClick={() => setSelectedCategory(category)}
            >
              {category === "All"
                ? "All courses"
                : categoryLabels[category] || category}
            </button>
          ))}
        </div>
      </section>

      {error && <p className="courses-error" role="alert">{error}</p>}

      {isLoading ? (
        <p className="courses-empty">Loading courses…</p>
      ) : visibleCourses.length === 0 ? (
        <p className="courses-empty">
          {courses.length === 0
            ? "No courses are available for your track."
            : "No courses match your search or category filter."}
        </p>
      ) : (
        <>
          <p className="courses-result-count">
            {visibleCourses.length}{" "}
            {visibleCourses.length === 1 ? "course" : "courses"}
          </p>

          <section className="courses-grid" aria-label="Available courses">
            {visibleCourses.map((course) => (
              <article className="course-card" key={course._id}>
                <div className="course-card-banner">
                  <div className="course-card-top">
                    <span className="course-card-abbr">{course.displayAbbr}</span>
                    <span className="course-category">
                      {categoryLabels[course.category] || course.category}
                    </span>
                  </div>

                  <h2>{course.name}</h2>
                  <p className="course-code">{course.code}</p>
                </div>

                <div className="course-card-body">
                  <div className="course-card-footer">
                    <span>{course.isLab ? "Practical course" : "Theory course"}</span>
                    <span>{course.track === "ALL" ? "All tracks" : course.track}</span>
                  </div>

                  <div className="course-card-actions">
                    <Link
                      className="course-action-link"
                      to={`/student/study-materials/${encodeURIComponent(course.code)}`}
                    >
                      View study materials <span aria-hidden="true">→</span>
                    </Link>
                    {(course.isLab || course.hasSyllabus) && (
                      <Link className="course-action-link"
                        to={`/student/courses/${encodeURIComponent(course.code)}/syllabus`}>
                        View course syllabus <span aria-hidden="true">→</span>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </section>
        </>
      )}
    </main>
  );
}

export default StudentCoursesPage;
