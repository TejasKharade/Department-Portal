import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, API_BASE_URL } from "../api";
import { useAuth } from "../context/AuthContext.jsx";
import PortalPageBrand from "../Components/PortalPageBrand";
import "./StudentAchievementsPage.css";

function formatValue(value) {
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

function Field({ field, value = "", retainedCount = 0 }) {
  const { name, label, type, required, options, max } = field;
  const title = `${label}${required ? "" : " (optional)"}`;

  if (type === "checkboxes") {
    return (
      <fieldset className="ach-field ach-field--wide">
        <legend>{title}</legend>
        <div className="ach-check-grid">
          {options.map((option) => (
            <label key={option} className="ach-check">
              <input type="checkbox" name={name} value={option}
                defaultChecked={value.split(", ").includes(option)} /> {option}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  let control;
  if (type === "select") {
    control = (
      <select name={name} required={required} defaultValue={value}>
        <option value="">Choose…</option>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    );
  } else if (type === "textarea") {
    control = <textarea name={name} rows="3" maxLength="2000" required={required} defaultValue={value} />;
  } else if (type === "file") {
    control = (
      <input name={name} type="file" required={required && !retainedCount} multiple={max > 1}
        accept={field.pdfOnly ? ".pdf" : ".pdf,.jpg,.jpeg,.png"} />
    );
  } else {
    control = <input name={name} type={type} required={required} defaultValue={value}
      min={type === "number" ? 0 : undefined} />;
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
  const [saveUncertain, setSaveUncertain] = useState(false);
  const [answers, setAnswers] = useState({}); // drives showIf fields
  const [editing, setEditing] = useState(null);
  const [retainedIds, setRetainedIds] = useState([]);
  const formRef = useRef(null);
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
    if (editing) body.append("keepFileIds", JSON.stringify(retainedIds));
    setBusy(true);
    setSaveUncertain(false);
    setMessage("");
    try {
      const res = await apiRequest(editing ? `${base}/${editing._id}` : base, {
        method: editing ? "PATCH" : "POST", body
      });
      setItems((current) => editing
        ? current.map((item) => item._id === editing._id ? res.data : item)
        : [res.data, ...current]);
      form.reset();
      setAnswers({});
      setEditing(null);
      setRetainedIds([]);
      showMessage(editing ? "Achievement updated." : "Achievement saved.", "success");
    } catch (error) {
      if (error.code === "NETWORK_ERROR") {
        setSaveUncertain(true);
        showMessage("Connection lost while saving. Refresh your records before trying again to avoid a duplicate.");
      } else {
        showMessage(error.message);
      }
    } finally {
      setBusy(false);
    }
  }

  async function refreshRecords() {
    try {
      const result = await apiRequest(base);
      setItems(result.data);
      setCategories(result.categories);
      setSaveUncertain(false);
      showMessage("Records refreshed. Check whether your achievement was saved.", "success");
    } catch (error) {
      showMessage(error.message);
    }
  }

  function startEdit(item) {
    setSelected(item.category);
    setEditing(item);
    setAnswers(item.details || {});
    setRetainedIds((item.files || []).map((file) => file._id));
    setMessage("");
    window.requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function cancelEdit() {
    setEditing(null);
    setRetainedIds([]);
    setAnswers({});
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

  return (
    <main className="ach-page">
      <PortalPageBrand role="student" />
      <Link className="ach-back-link" to="/student">← Student dashboard</Link>

      <header className="ach-heading">
        <p className="ach-kicker">Student portal</p>
        <h1>Achievements</h1>
        <p className="ach-heading-sub">
          Record certificates, publications, internships and other achievements.
        </p>
        <ul className="ach-stats">
          <li><strong>{items.length}</strong> total</li>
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
      {saveUncertain && <button type="button" className="ach-edit" onClick={refreshRecords}>Refresh records</button>}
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
                onClick={() => { setSelected(key === selected && !editing ? "" : key); cancelEdit(); setMessage(""); }}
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
          ref={formRef}
          className="ach-form-card"
          key={`${selected}-${editing?._id || "new"}`}
          onSubmit={handleSubmit}
          onInvalidCapture={(event) => {
            const firstInvalid = event.currentTarget.querySelector(":invalid");
            if (event.target !== firstInvalid) return;
            const field = current.fields.find((item) => item.name === event.target.name);
            showMessage(field ? `Please complete ${field.label} before saving.` : "Please complete the highlighted field.");
          }}
          onChange={(event) => {
            const { name, value } = event.target;
            setAnswers((old) => ({ ...old, [name]: value }));
          }}
        >
          <div className="ach-section-heading">
            <h2>{editing ? "Edit" : "Add"}: {current.label}</h2>
            <p className="ach-form-meta">
              {user.name} · PRN {user.prn} · AI &amp; DS
            </p>
          </div>

          <div className="ach-form-grid">
            {current.fields
              .filter((field) => !field.showIf || answers[field.showIf[0]] === field.showIf[1])
              .map((field) => <Field key={field.name} field={field}
                value={editing?.details?.[field.name] || ""}
                retainedCount={(editing?.files || []).filter((file) =>
                  file.field === field.name && retainedIds.includes(file._id)).length} />)}
          </div>

          {editing?.files?.length > 0 && (
            <div className="ach-existing-files">
              <h3>Existing attachments</h3>
              <p>Uncheck any file you want to remove when saving.</p>
              {editing.files.map((file) => (
                <label key={file._id} className="ach-check">
                  <input type="checkbox" checked={retainedIds.includes(file._id)}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setRetainedIds((ids) => checked ? [...ids, file._id] : ids.filter((id) => id !== file._id));
                    }} />
                  {file.fileName}
                </label>
              ))}
            </div>
          )}

          <div className="ach-form-footer">
            <p className="ach-form-note">Fields marked “Optional” can be left blank.</p>
            <button className="ach-submit" type="submit" disabled={busy}>
              {busy ? "Saving…" : editing ? "Save changes" : "Save achievement"}
            </button>
            {editing && <button className="ach-delete" type="button" onClick={cancelEdit}>Cancel edit</button>}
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
                  <div>
                    <p className="ach-card-meta">{category?.label || item.category}</p>
                    <h3>{item.details?.title || item.details?.eventName || item.details?.activity ||
                      item.details?.institute || item.details?.subEvent || category?.label || item.category}</h3>
                    {item.createdAt && <p className="ach-card-meta">Saved {new Date(item.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric", month: "short", year: "numeric"
                    })}</p>}
                  </div>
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

                <div className="ach-card-actions">
                    <button type="button" className="ach-edit" onClick={() => startEdit(item)}>Edit record</button>
                    <button
                      type="button"
                      className="ach-delete"
                      onClick={() => handleDelete(item._id)}
                    >
                      Delete record
                    </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
