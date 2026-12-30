import { useEffect, useRef } from "react";
import "./UploadLimitDialog.css";

export default function UploadLimitDialog({ message, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className="upload-limit-dialog" onCancel={onClose} aria-labelledby="upload-limit-title">
      <div className="upload-limit-icon" aria-hidden="true">!</div>
      <h2 id="upload-limit-title">Upload limit exceeded</h2>
      <p>{message}</p>
      <button type="button" onClick={onClose}>OK</button>
    </dialog>
  );
}
