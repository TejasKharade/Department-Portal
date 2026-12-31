import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, API_BASE_URL } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import "./StudentAchievementsPage.css";

const STATUS_LABELS = {
  PENDING: "Pending review",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
};

function formatValue(value) {
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

function Field({ field }) {
  const { name, label, type, required, options, max } = field;
  const title = `${label}${required ? "" : " (optional)"}`;

  if (type === "checkboxes") {
    return (
      <fieldset className="ach-field ach-field--wide">
        <legend>{title}</legend>
        <div className="ach-check-grid">
          {options.map((option) => (
            <label key={option} className="ach-check">
              <input type="checkbox" name={name} value={option} /> {option}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  let control;
  if (type === "select") {
    control = (
      <select name={name} required={required} defaultValue="">
        <option value="">Choose…</option>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    );
  } else if (type === "textarea") {
    control = <textarea name={name} rows="3" maxLength="2000" required={required} />;
  } else if (type === "file") {
    control = (
      <input name={name} type="file" required={required} multiple={max > 1}
        accept={field.pdfOnly ? ".pdf" : ".pdf,.jpg,.jpeg,.png"} />
    );
  } else {
    control = <input name={name} type={type} required={required} min={type === "number" ? 0 : undefined} />;
  }

  const wide = type === "textarea" || type === "file";

  return (
    <label className={wide ? "ach-field ach-field--wide" : "ach-field"}>
      <span className="ach-field-label">
        {label}
        {!required && <span className="ach-optional">Optional</span>}
      </span>
      {control}
      {type === "file" && (
        <span className="ach-field-hint">Up to {max} file(s), 10 MB each</span>
      )}
    </label>
  );
}

export default function StudentAchievementsPage() {
  const { user, isLoading } = useAuth();
  const [categories, setCategories] = useState(null);
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const [messageKind, setMessageKind] = useState("error");
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState({}); // drives showIf fields
  const base = `/students/${encodeURIComponent(user?.prn || "")}/achievements`;

  function showMessage(text, kind = "error") {
    setMessage(text);
    setMessageKind(kind);
  }

  useEffect(() => {
    if (!user?.prn) return;
    apiRequest(base)
      .then((res) => {
        setCategories(res.categories);
        setItems(res.data);
      })
      .catch((error) => showMessage(error.message));
  }, [base, user?.prn]);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form);
    body.append("category", selected);
    setBusy(true);
    setMessage("");
    try {
      const res = await apiRequest(base, { method: "POST", body });
      setItems((current) => [res.data, ...current]);
      form.reset();
      setAnswers({});
      showMessage("Submitted for verification.", "success");
    } catch (error) {
      showMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this record?")) return;
    try {
      await apiRequest(`${base}/${id}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item._id !== id));
    } catch (error) {
      showMessage(error.message);
    }
  }

  if (isLoading) {
    return (
      <main className="ach-page ach-page-state">
        <p className="ach-state-text">Loading your achievements…</p>
      </main>
    );
  }
  if (!user?.prn) {
    return (
      <main className="ach-page ach-page-state">
        <p className="ach-state-text">Please sign in as a student to view your achievements.</p>
        <Link className="ach-state-link" to="/login/student">Sign in as a student</Link>
      </main>
    );
  }

  const current = categories?.[selected];
  const shown = selected ? items.filter((item) => item.category === selected) : items;
  const verifiedCount = items.filter((item) => item.status === "VERIFIED").length;
  const pendingCount = items.filter((item) => item.status === "PENDING").length;

  return (
    <main className="ach-page">
      <Link className="ach-back-link" to="/student">← Student dashboard</Link>

      <header className="ach-heading">
        <p className="ach-kicker">Student portal</p>
        <h1>Achievements</h1>
        <p className="ach-heading-sub">
          Add certificates, publications, internships and more — each submission is
          reviewed and verified by the department.
        </p>
        <ul className="ach-stats">
          <li><strong>{items.length}</strong> total</li>
          <li><strong>{verifiedCount}</strong> verified</li>
          <li><strong>{pendingCount}</strong> pending</li>
        </ul>
      </header>

      {message && (
        <p
          role="status"
          className={messageKind === "success" ? "ach-message ach-message--success" : "ach-message ach-message--error"}
        >
          {message}
        </p>
      )}
      {!categories && !message && <p className="ach-loading">Loading categories…</p>}

      <section aria-label="Achievement categories">
        <div className="ach-section-heading">
          <h2>Choose a category</h2>
          <p>Select a category to open its submission form.</p>
        </div>
        <div className="ach-grid">
          {Object.entries(categories || {}).map(([key, category]) => {
            const count = items.filter((item) => item.category === key).length;
            const initials = category.label
              .replace(/[^a-zA-Z ]/g, "")
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((word) => word[0].toUpperCase())
              .join("");
            return (
              <button
                key={key}
                type="button"
                className={key === selected ? "ach-tile active" : "ach-tile"}
                aria-pressed={key === selected}
                onClick={() => { setSelected(key === selected ? "" : key); setAnswers({}); setMessage(""); }}
              >
                <span className="ach-tile-top">
                  <span className="ach-tile-icon" aria-hidden="true">{initials}</span>
                  {count > 0 && <span className="ach-tile-count">{count} added</span>}
                </span>
                <strong>{category.label}</strong>
              </button>
            );
          })}
        </div>
      </section>

      {current && (
        <form
          className="ach-form-card"
          key={selected}
          onSubmit={handleSubmit}
          onChange={(event) => {
            const { name, value } = event.target;
            setAnswers((old) => ({ ...old, [name]: value }));
          }}
        >
          <div className="ach-section-heading">
            <h2>Add: {current.label}</h2>
            <p className="ach-form-meta">
              {user.name} · PRN {user.prn} · AI &amp; DS
            </p>
          </div>

          <div className="ach-form-grid">
            {current.fields
              .filter((field) => !field.showIf || answers[field.showIf[0]] === field.showIf[1])
              .map((field) => <Field key={field.name} field={field} />)}
          </div>

          <div className="ach-form-footer">
            <p className="ach-form-note">Fields marked “Optional” can be left blank.</p>
            <button className="ach-submit" type="submit" disabled={busy}>
              {busy ? "Submitting…" : "Submit for verification"}
            </button>
          </div>
        </form>
      )}

      <section className="ach-records" aria-label="Your achievement records">
        <div className="ach-section-heading">
          <h2>{current ? `Your ${current.label.toLowerCase()} records` : "All your records"}</h2>
          <p>{shown.length === 0 ? "Nothing here yet." : `${shown.length} record${shown.length === 1 ? "" : "s"}`}</p>
        </div>

        {shown.length === 0 && (
          <p className="ach-empty">
            Nothing added yet. Choose a category above to submit your first achievement.
          </p>
        )}

        <div className="ach-card-list">
          {shown.map((item) => {
            const category = categories?.[item.category];
            const fields = (category?.fields || []).filter(
              (field) => item.details?.[field.name]
            );
            return (
              <article className="ach-card" key={item._id}>
                <header className="ach-card-header">
                  <h3>{category?.label || item.category}</h3>
                  <span className={`ach-status ach-status--${(item.status || "").toLowerCase()}`}>
                    {STATUS_LABELS[item.status] || item.status}
                  </span>
                </header>

                {fields.length > 0 && (
                  <dl className="ach-details">
                    {fields.map((field) => (
                      <div key={field.name}>
                        <dt>{field.label}</dt>
                        <dd>{formatValue(item.details[field.name])}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {item.reviewRemarks && (
                  <p className="ach-remarks">
                    <strong>Remarks:</strong> {item.reviewRemarks}
                  </p>
                )}

                {(item.files || []).length > 0 && (
                  <div className="ach-files">
                    <h4>Attachments</h4>
                    <ul>
                      {item.files.map((file) => (
                        <li key={file._id}>
                          <a href={`${API_BASE_URL}${base}/${item._id}/files/${file._id}`}>
                            {file.fileName}
                            <span aria-hidden="true">↗</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {item.status !== "VERIFIED" && (
                  <div className="ach-card-actions">
                    <button
                      type="button"
                      className="ach-delete"
                      onClick={() => handleDelete(item._id)}
                    >
                      Delete record
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
