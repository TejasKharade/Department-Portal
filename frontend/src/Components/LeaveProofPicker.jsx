import { uploadLimitMessage } from "../uploadLimits";
import "./LeaveProofPicker.css";

export default function LeaveProofPicker({ files, onChange, onLimit, existingCount = 0, disabled = false }) {
  function selectFiles(event) {
    const selected = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    const next = [...files];
    for (const file of selected) {
      if (!next.some((item) => item.name === file.name && item.size === file.size &&
          item.lastModified === file.lastModified)) next.push(file);
    }
    const limit = uploadLimitMessage(next, "leave", existingCount);
    if (limit) {
      onLimit(limit);
      return;
    }
    onChange(next);
  }

  return (
    <div className="leave-proof-picker">
      <label>
        Choose supporting files
        <input type="file" multiple disabled={disabled} onChange={selectFiles} />
      </label>
      {files.length > 0 && (
        <ul aria-label="Selected supporting files">
          {files.map((file, index) => (
            <li key={`${file.name}-${file.size}-${file.lastModified}`}>
              <span>{file.name}</span>
              <button type="button" disabled={disabled}
                onClick={() => onChange(files.filter((_, i) => i !== index))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
