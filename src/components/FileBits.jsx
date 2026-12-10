import { useRef } from "react";
import Icon from "./Icon.jsx";
import { ACCEPT, MAX_FILE, MAX_FILES, fileUrl, isImage, sizeText } from "../lib/courseContent.js";
import { useI18n } from "../i18n/index.jsx";

// Files already on the server: a photo shows as a small picture, a PDF as a name; click opens it in a new tab.
export function FileList({ files, onDelete }) {
  const { t } = useI18n();
  if (!files.length) return null;
  return (
    <ul className="tp-files">
      {files.map((f) => (
        <li key={f.id}>
          <a href={fileUrl(f)} target="_blank" rel="noopener noreferrer" title={f.name}>
            {isImage(f) ? <img src={fileUrl(f)} alt="" loading="lazy" /> : <span className="tp-files__pdf"><Icon name="receipt" size={18} /></span>}
            <span><b>{f.name}</b><small>{sizeText(f.size)}</small></span>
          </a>
          {onDelete && <button type="button" className="tp-files__x" aria-label={t("Remove {name}", { name: f.name })} onClick={() => onDelete(f)}><Icon name="close" size={14} /></button>}
        </li>
      ))}
    </ul>
  );
}

// Choosing files on the phone or computer (not uploaded yet): `files` is the list of File objects, `room` how many more are allowed.
export function FilePicker({ files, setFiles, room = MAX_FILES, onError }) {
  const { t } = useI18n();
  const input = useRef(null);
  const add = (e) => {
    const picked = [...e.target.files];
    e.target.value = ""; // so the same file can be picked again
    const good = [];
    for (const f of picked) {
      if (!ACCEPT.split(",").includes(f.type)) { onError?.(t("Only photos (JPG, PNG, WebP) and PDF files can be uploaded.")); continue; }
      if (f.type === "application/pdf" && f.size > MAX_FILE) { onError?.(t("File must be 4 MB or smaller.")); continue; }
      good.push(f);
    }
    if (files.length + good.length > room) onError?.(t("You can add up to 5 files. Remove one first."));
    setFiles([...files, ...good].slice(0, room));
  };
  return (
    <div className="tp-pick">
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={add} />
      <button type="button" className="btn btn--ghost sp-btn-sm" onClick={() => input.current?.click()} disabled={files.length >= room}><Icon name="plus" size={15} /> {t("Add photos or PDF")}</button>
      {files.length > 0 && (
        <ul className="tp-files">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`}>
              <span className="tp-files__static"><span className="tp-files__pdf"><Icon name={f.type === "application/pdf" ? "receipt" : "eye"} size={18} /></span><span><b>{f.name}</b><small>{sizeText(f.size)}</small></span></span>
              <button type="button" className="tp-files__x" aria-label={t("Remove {name}", { name: f.name })} onClick={() => setFiles(files.filter((_, j) => j !== i))}><Icon name="close" size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
