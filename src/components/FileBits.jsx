import { useRef, useState } from "react";
import Icon from "./Icon.jsx";
import { BLOCKED_EXT, MAX_FILE, MAX_FILES, MAX_LINKS, MAX_NOTE_FILES, fileUrl, isImage, isPdf, extOf, hostOf, cleanUrl, sizeText, addHomeworkLink, uploadFiles, uploadNoteFiles } from "../lib/courseContent.js";
import { useI18n } from "../i18n/index.jsx";

// What is already on the server for a homework: files and links.
// A photo shows as a small picture, a PDF opens in a new tab, any other file downloads, a link opens its website.
export function FileList({ files = [], links = [], onDelete, onDeleteLink }) {
  const { t } = useI18n();
  if (!files.length && !links.length) return null;
  return (
    <ul className="tp-files">
      {files.map((f) => {
        const shown = isImage(f) || isPdf(f); // the browser can show these; other files are downloaded
        return (
          <li key={f.id}>
            <a href={fileUrl(f)} target="_blank" rel="noopener noreferrer" download={shown ? undefined : f.name} title={f.name}>
              {isImage(f) ? <img src={fileUrl(f)} alt="" loading="lazy" /> : <span className="tp-files__pdf"><Icon name={isPdf(f) ? "receipt" : "file"} size={18} /></span>}
              <span><b>{f.name}</b><small>{[extOf(f.name), sizeText(f.size)].filter(Boolean).join(" · ")}</small></span>
            </a>
            {onDelete && <button type="button" className="tp-files__x" aria-label={t("Remove {name}", { name: f.name })} onClick={() => onDelete(f)}><Icon name="close" size={14} /></button>}
          </li>
        );
      })}
      {links.map((l) => (
        <li key={l.id}>
          <a href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}>
            <span className="tp-files__pdf tp-files__link"><Icon name="link" size={18} /></span>
            <span><b>{l.title || hostOf(l.url)}</b><small>{hostOf(l.url)}</small></span>
          </a>
          {onDeleteLink && <button type="button" className="tp-files__x" aria-label={t("Remove {name}", { name: l.title || hostOf(l.url) })} onClick={() => onDeleteLink(l)}><Icon name="close" size={14} /></button>}
        </li>
      ))}
    </ul>
  );
}

// Choosing files on the phone or computer (not uploaded yet): `files` is the list of File objects, `room` how many more are allowed.
// Any kind of file is fine except programs and web pages; 4 MB each (a bigger one goes in as a link).
export function FilePicker({ files, setFiles, room = MAX_FILES, max = MAX_FILES, onError }) {
  const { t } = useI18n();
  const input = useRef(null);
  const add = (e) => {
    const picked = [...e.target.files];
    e.target.value = ""; // so the same file can be picked again
    const good = [];
    for (const f of picked) {
      if (BLOCKED_EXT.test(f.name)) { onError?.(t("This type of file cannot be uploaded. Add it as a link instead.")); continue; }
      // photos are shrunk before they are sent, so only the others are checked here
      if (!/^image\/(jpeg|png|webp)$/.test(f.type) && f.size > MAX_FILE) { onError?.(t("File must be 4 MB or smaller. For a bigger file, add a link instead.")); continue; }
      good.push(f);
    }
    if (files.length + good.length > room) onError?.(max === 5 ? t("You can add up to 5 files. Remove one first.") : t("You can add up to {n} files. Remove one first.", { n: max }));
    setFiles([...files, ...good].slice(0, room));
  };
  return (
    <div className="tp-pick">
      <input ref={input} type="file" multiple hidden onChange={add} />
      <button type="button" className="btn btn--ghost sp-btn-sm" onClick={() => input.current?.click()} disabled={files.length >= room}><Icon name="plus" size={15} /> {t("Add files")}</button>
      {files.length > 0 && (
        <ul className="tp-files">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`}>
              <span className="tp-files__static"><span className="tp-files__pdf"><Icon name={f.type === "application/pdf" ? "receipt" : /^image\//.test(f.type) ? "eye" : "file"} size={18} /></span><span><b>{f.name}</b><small>{[extOf(f.name), sizeText(f.size)].filter(Boolean).join(" · ")}</small></span></span>
              <button type="button" className="tp-files__x" aria-label={t("Remove {name}", { name: f.name })} onClick={() => setFiles(files.filter((_, j) => j !== i))}><Icon name="close" size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Typing links (not saved yet): `links` is a list of { url, title }, `room` how many more are allowed.
// Like Google Classroom: paste a Google Drive, YouTube or any website link, with an optional name.
// With onAdd the link is saved at once instead (a homework that already exists).
export function LinkPicker({ links, setLinks, room = MAX_LINKS, onError, onAdd }) {
  const { t } = useI18n();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const add = async () => {
    const clean = cleanUrl(url);
    if (!clean) { onError?.(t("Enter a link that starts with http:// or https://.")); return; }
    if (links.length >= room) { onError?.(t("You can add up to 10 links. Remove one first.")); return; }
    onError?.("");
    const item = { url: clean, title: title.trim().slice(0, 100) };
    if (onAdd) { if (await onAdd(item)) { setUrl(""); setTitle(""); } return; }
    setLinks([...links, item]);
    setUrl(""); setTitle("");
  };
  const onKey = (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }; // Enter adds the link, it does not send the form
  return (
    <div className="tp-pick">
      <div className="tp-linkrow">
        <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={onKey} placeholder={t("Paste a link")} aria-label={t("Paste a link")} inputMode="url" autoCapitalize="none" maxLength={500} />
        <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={onKey} placeholder={t("Link name (optional)")} aria-label={t("Link name (optional)")} maxLength={100} />
        <button type="button" className="btn btn--ghost sp-btn-sm" onClick={add} disabled={!url.trim() || links.length >= room}><Icon name="plus" size={15} /> {t("Add link")}</button>
      </div>
      {links.length > 0 && (
        <ul className="tp-files">
          {links.map((l, i) => (
            <li key={`${l.url}-${i}`}>
              <span className="tp-files__static"><span className="tp-files__pdf tp-files__link"><Icon name="link" size={18} /></span><span><b>{l.title || hostOf(l.url)}</b><small>{hostOf(l.url)}</small></span></span>
              <button type="button" className="tp-files__x" aria-label={t("Remove {name}", { name: l.title || hostOf(l.url) })} onClick={() => setLinks(links.filter((_, j) => j !== i))}><Icon name="close" size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Add more files to a homework that already exists (saved when you press Upload)
export function AddFiles({ homeworkId, have }) {
  const { t } = useI18n();
  const [files, setFiles] = useState([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (have >= MAX_FILES) return null;
  const upload = async () => {
    setBusy(true); setErr("");
    const { errors } = await uploadFiles(homeworkId, files);
    setBusy(false); setFiles([]);
    if (errors.length) setErr(errors.map((x) => `${x.name}: ${t(x.error)}`).join(" · "));
  };
  return (
    <div className="tp-addfiles">
      <FilePicker files={files} setFiles={setFiles} room={MAX_FILES - have} onError={setErr} />
      {files.length > 0 && <button type="button" className="btn btn--primary sp-btn-sm" onClick={upload} disabled={busy}>{busy ? t("Uploading…") : t("Upload")}</button>}
      {err && <p className="am__err" role="alert">{err}</p>}
    </div>
  );
}

// Add more files to a lecture note that already exists (saved when you press Upload)
export function AddNoteFiles({ noteId, have }) {
  const { t } = useI18n();
  const [files, setFiles] = useState([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (have >= MAX_NOTE_FILES) return null;
  const upload = async () => {
    setBusy(true); setErr("");
    const { errors } = await uploadNoteFiles(noteId, files);
    setBusy(false); setFiles([]);
    if (errors.length) setErr(errors.map((x) => `${x.name}: ${t(x.error)}`).join(" · "));
  };
  return (
    <div className="tp-addfiles">
      <FilePicker files={files} setFiles={setFiles} room={MAX_NOTE_FILES - have} max={MAX_NOTE_FILES} onError={setErr} />
      {files.length > 0 && <button type="button" className="btn btn--primary sp-btn-sm" onClick={upload} disabled={busy}>{busy ? t("Uploading…") : t("Upload")}</button>}
      {err && <p className="am__err" role="alert">{err}</p>}
    </div>
  );
}

// Add more links to a homework that already exists (each link is saved when you press Add link)
export function AddLinks({ homeworkId, have }) {
  const { t } = useI18n();
  const [err, setErr] = useState("");
  if (have >= MAX_LINKS) return null;
  const save = async ({ url, title }) => {
    const res = await addHomeworkLink(homeworkId, url, title);
    if (res.error) { setErr(t(res.error)); return false; }
    return true;
  };
  return (
    <div className="tp-addfiles">
      <LinkPicker links={[]} setLinks={() => {}} room={MAX_LINKS - have} onError={setErr} onAdd={save} />
      {err && <p className="am__err" role="alert">{err}</p>}
    </div>
  );
}
