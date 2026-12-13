import { useState } from "react";
import Icon from "./Icon.jsx";
import { Avatar } from "../pages/parent/shared.jsx";
import { useAnnouncement, addComment, deleteComment } from "../lib/announcements.js";
import { useSession } from "../lib/session.js";
import { useI18n } from "../i18n/index.jsx";

// Comments under an announcement, like Google Classroom: students write a question or a problem, the teacher replies.
export default function AnnouncementThread({ id }) {
  const { t, num, datetime } = useI18n();
  const user = useSession();
  const a = useAnnouncement(id);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!a || !user) return null;
  const teacher = user.role === "teacher";

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setErr("");
    const res = await addComment(a.id, text);
    setBusy(false);
    if (res.error) setErr(res.error); else setText("");
  };

  return (
    <section className="ct" aria-label={t("Comments")}>
      <h4 className="ct__h">{t("Comments")} <span>{num(a.comments.length)}</span></h4>
      {!a.allowComments && <p className="ct__off">{t("Comments are turned off for this announcement.")}</p>}
      {a.allowComments && a.comments.length === 0 && <p className="ct__none">{t(teacher ? "No comments yet. Students can write here if they have a question or a problem." : "No comments yet. Ask a question or tell your teacher about a problem.")}</p>}
      {a.comments.length > 0 && (
        <ul className="ct__list">
          {a.comments.map((c) => (
            <li key={c.id} className={c.role === "teacher" ? "is-teacher" : ""}>
              <Avatar name={t(c.name)} size={34} />
              <div className="ct__body">
                <header><strong>{c.userId === user.id ? t("You") : t(c.name)}</strong>{c.role === "teacher" && <em>{t("Teacher")}</em>}<small>{datetime(c.iso)}</small></header>
                <p>{c.body}</p>
              </div>
              {(c.userId === user.id || teacher) && <button type="button" className="ct__x" aria-label={t("Delete comment")} title={t("Delete comment")} onClick={() => deleteComment(c.id)}><Icon name="trash" size={15} /></button>}
            </li>
          ))}
        </ul>
      )}
      {a.allowComments && (
        <form className="ct__form" onSubmit={send} noValidate>
          <textarea rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t(teacher ? "Write a reply…" : "Add a comment…")} aria-label={t(teacher ? "Write a reply…" : "Add a comment…")} />
          {err && <p className="am__err" role="alert">{t(err)}</p>}
          <button className="btn btn--primary sp-btn-sm" type="submit" disabled={busy || !text.trim()}>{t(teacher ? "Reply" : "Comment")}</button>
        </form>
      )}
    </section>
  );
}
