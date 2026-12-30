import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { API_BASE_URL } from "../api";
import DocxPreview from "./DocxPreview";
import PptxPreview from "./PptxPreview";
import "./FilePreviewActions.css";

const previewTypes = {
  pdf: ["pdf", "application/pdf"],
  docx: ["docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  pptx: ["pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  png: ["image", "image/png"], jpg: ["image", "image/jpeg"],
  jpeg: ["image", "image/jpeg"], gif: ["image", "image/gif"],
  webp: ["image", "image/webp"], bmp: ["image", "image/bmp"],
  txt: ["text", "text/plain"], csv: ["text", "text/plain"],
  json: ["text", "text/plain"], md: ["text", "text/plain"],
  py: ["text", "text/plain"], js: ["text", "text/plain"],
  jsx: ["text", "text/plain"], ts: ["text", "text/plain"],
  java: ["text", "text/plain"], c: ["text", "text/plain"],
  cpp: ["text", "text/plain"], sql: ["text", "text/plain"],
  mp3: ["audio", "audio/mpeg"], wav: ["audio", "audio/wav"],
  ogg: ["audio", "audio/ogg"], mp4: ["video", "video/mp4"],
  webm: ["video", "video/webm"],
};

function getPreviewType(name = "") {
  const extension = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  return Object.hasOwn(previewTypes, extension) ? previewTypes[extension] : null;
}

async function fetchFile(path, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include", signal,
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.message || `Could not open file (${response.status}).`);
  }
  return response.blob();
}

async function saveFile(path, name) {
  const blob = await fetchFile(path);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name || "download";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function PreviewDialog({ file, path, onClose }) {
  const dialog = useRef(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const type = getPreviewType(file.fileName);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (!type) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    let url;
    async function load() {
      try {
        const blob = await fetchFile(path, controller.signal);
        if (controller.signal.aborted) return;
        if (["docx", "pptx"].includes(type[0])) {
          if (blob.size > 20 * 1024 * 1024) throw new Error("Document and presentation previews are limited to 20 MB. Download the file to open it.");
          setPreview({ blob });
        } else if (type[0] === "text") {
          const text = await blob.slice(0, 2 * 1024 * 1024).text();
          if (!controller.signal.aborted) setPreview({ text, truncated: blob.size > 2 * 1024 * 1024 });
        } else {
          url = URL.createObjectURL(new Blob([blob], { type: type[1] }));
          setPreview({ url });
        }
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message || "Could not preview file.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, type]);

  async function download() {
    setSaving(true);
    setError("");
    try {
      await saveFile(path, file.fileName);
    } catch (err) {
      setError(err.message || "Could not download file.");
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <dialog ref={dialog} className="file-preview-dialog" onCancel={onClose} aria-label={`Preview ${file.fileName}`}>
      <div className="file-preview-header">
        <strong>{file.fileName}</strong>
        <button type="button" onClick={onClose} aria-label="Close preview">Close</button>
      </div>
      <div className="file-preview-content">
        {loading && <p role="status">Loading preview…</p>}
        {error && <p role="alert">{error}</p>}
        {!type && <p>Preview is unavailable for this file type. You can download it instead.</p>}
        {preview && type[0] === "docx" && <DocxPreview blob={preview.blob} name={file.fileName} />}
        {preview && type[0] === "pptx" && <PptxPreview blob={preview.blob} />}
        {preview && type[0] === "pdf" && <iframe src={preview.url} title={file.fileName} />}
        {preview && type[0] === "image" && <img src={preview.url} alt={file.fileName} />}
        {preview && type[0] === "text" && <>
          {preview.truncated && <p>Showing the first 2 MB of this file.</p>}
          <pre>{preview.text}</pre>
        </>}
        {preview && type[0] === "audio" && <audio controls src={preview.url} />}
        {preview && type[0] === "video" && <video controls src={preview.url} />}
      </div>
      <div className="file-preview-footer">
        <button type="button" onClick={download} disabled={saving}>{saving ? "Downloading…" : "Download"}</button>
      </div>
    </dialog>, document.body
  );
}

export default function FilePreviewActions({ file, path, showDownload = false, viewLabel = "View" }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setSaving(true);
    setError("");
    try {
      await saveFile(path, file.fileName);
    } catch (err) {
      setError(err.message || "Could not download file.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="file-preview-actions">
    <button type="button" className="file-preview-trigger" onClick={() => setOpen(true)}>{viewLabel}</button>
    {showDownload && <button type="button" className="file-preview-trigger" onClick={download} disabled={saving}>{saving ? "Downloading…" : "Download"}</button>}
    {error && <span role="alert">{error}</span>}
    {open && <PreviewDialog file={file} path={path} onClose={() => setOpen(false)} />}
  </div>;
}
