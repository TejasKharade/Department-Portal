import { useState } from "react";
import { API_BASE_URL } from "../api";
import FilePreviewActions from "./FilePreviewActions";
import "./LeavePdfDownload.css";

function LeavePdfDownload({ requestId }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState("");

  async function downloadPdf() {
    setError("");
    setIsDownloading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/leave-requests/${encodeURIComponent(requestId)}/pdf`,
        { credentials: "include" }
      );

      if (!response.ok) {
        if (response.status === 401) throw new Error("Sign in again to download the PDF.");
        if (response.status === 403) throw new Error("You cannot access this leave request.");
        if (response.status === 404) throw new Error("Leave request not found.");
        throw new Error("Could not download the leave request PDF.");
      }

      if (!response.headers.get("content-type")?.includes("application/pdf")) {
        throw new Error("The server did not return a PDF.");
      }

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `leave-request-${requestId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) {
      setError(requestError.message || "Could not download the leave request PDF.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="leave-pdf-download">
      <FilePreviewActions
        file={{ fileName: `leave-request-${requestId}.pdf` }}
        path={`/leave-requests/${encodeURIComponent(requestId)}/pdf`}
        viewLabel="View PDF"
      />
      <button type="button" onClick={downloadPdf} disabled={isDownloading}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M12 11v7m-3-3 3 3 3-3" />
        </svg>
        {isDownloading ? "Downloading PDF…" : "Download PDF"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default LeavePdfDownload;
