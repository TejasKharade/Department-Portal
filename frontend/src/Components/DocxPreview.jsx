import { useEffect, useRef, useState } from "react";

// The frame keeps document styles away from the portal. Scripts and external
// resources are blocked inside it.
const frameDocument = `<!doctype html><html><head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; font-src data: blob:; style-src 'unsafe-inline'">
  <meta charset="utf-8"><style>body{margin:0;background:#e5e9ed}</style>
  </head><body></body></html>`;

export default function DocxPreview({ blob, name }) {
  const frame = useRef(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return undefined;
    if (blob.size > 20 * 1024 * 1024) {
      setError("DOCX previews are limited to 20 MB. Download the file to open it.");
      setLoading(false);
      return undefined;
    }

    const doc = frame.current?.contentDocument;
    if (!doc) {
      setError("Could not open the document preview.");
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    const content = doc.createElement("div");
    const styles = doc.createElement("div");
    doc.body.append(styles, content);
    const blockLinks = (event) => {
      if (event.target.closest?.("a")) event.preventDefault();
    };
    doc.addEventListener("click", blockLinks);

    async function render() {
      try {
        const { renderAsync } = await import("docx-preview");
        if (cancelled) return;
        await renderAsync(blob, content, styles, {
          renderAltChunks: false,
          useBase64URL: true,
          ignoreLastRenderedPageBreak: false,
        });
      } catch {
        if (!cancelled) setError("Could not render this DOCX file. You can still download it.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    render();
    return () => {
      cancelled = true;
      doc.removeEventListener("click", blockLinks);
      content.remove();
      styles.remove();
    };
  }, [blob, ready]);

  return <>
    {loading && <p role="status">Rendering document…</p>}
    {error && <p role="alert">{error}</p>}
    <iframe
      ref={frame}
      title={name}
      sandbox="allow-same-origin"
      srcDoc={frameDocument}
      onLoad={() => setReady(true)}
      className="docx-preview-frame"
      hidden={loading || Boolean(error)}
    />
  </>;
}
