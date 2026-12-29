import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import pictLogo from "../assets/pict-logo.png";
import "./StudentCourseSyllabusPage.css";

export default function StudentCourseSyllabusPage() {
  const { courseCode } = useParams();
  const { user, isLoading: restoring } = useAuth();
  const [response, setResponse] = useState(null);
  const key = `${user?.prn || ""}:${courseCode}`;
  const current = response?.key === key ? response : null;
  const data = current?.data;

  useEffect(() => {
    if (!user?.prn) return undefined;
    let active = true;
    apiRequest(`/students/${encodeURIComponent(user.prn)}/courses/${encodeURIComponent(courseCode)}/syllabus`)
      .then((result) => { if (active) setResponse({ key, data: result.data }); })
      .catch((error) => {
        if (active) setResponse({ key, error: error.message || "Could not load the syllabus." });
      });
    return () => { active = false; };
  }, [user?.prn, courseCode, key]);

  if (restoring) return <main className="syllabus-page">Loading your account…</main>;
  if (!user?.prn) return (
    <main className="syllabus-page">
      <h1>Course syllabus</h1>
      <p>Sign in as a student to view your syllabus.</p>
      <Link to="/login/student">Student login</Link>
    </main>
  );

  return (
    <main className="syllabus-page">
      <header className="syllabus-brand">
        <Link to="/student">
          <img src={pictLogo} alt="PICT logo" />
          <span><strong className="portal-college-name">Pune Institute of Computer Technology</strong><small>AI &amp; DS Department Portal</small></span>
        </Link>
      </header>
      <Link className="syllabus-back" to="/student/courses">← All courses</Link>
      <section className="syllabus-hero">
        <p>COURSE SYLLABUS</p>
        <h1>{data?.course.name || "Course syllabus"}</h1>
        <span>{data?.course.code || courseCode}</span>
      </section>
      {!current ? <p role="status">Loading syllabus…</p>
        : current.error ? <p role="alert" className="syllabus-error">{current.error}</p>
        : !data?.sections?.length ? <p className="syllabus-empty">No syllabus has been added for this course yet.</p>
        : data.sections.map((section) => (
          <section className="syllabus-section" key={section.key}>
            <h2>{section.title}</h2>
            <div className="syllabus-entries">
              {section.entries.map((entry) => (
                <article className="syllabus-entry" key={entry._id}>
                  <div className="syllabus-entry-heading">
                    <h3>{entry.title}</h3>
                    {entry.hours != null && <span>{entry.hours} Hrs.</span>}
                  </div>
                  <p>{entry.description}</p>
                </article>
              ))}
            </div>
          </section>
        ))}
    </main>
  );
}
