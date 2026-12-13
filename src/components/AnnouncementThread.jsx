import { useRef, useState } from "react";
import Icon from "./Icon.jsx";
import { Avatar } from "../pages/parent/shared.jsx";
import { useAnnouncement, useMentionable, addComment, deleteComment } from "../lib/announcements.js";
import { useSession } from "../lib/session.js";
import { useI18n } from "../i18n/index.jsx";

const TYPING = /@([^\s@]*(?: [^\s@]*)?)$/; // an "@..." being typed at the end of the text
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// a comment's text with the @names that were tagged shown as a highlight (yours stands out more)
function Tagged({ text, mentions, me }) {
  if (!mentions?.length) return text;
  const names = [...mentions].sort((a, b) => b.name.length - a.name.length);
  const parts = text.split(new RegExp(`(@(?:${names.map((m) => esc(m.name)).join("|")}))`, "g"));
  return parts.map((part, i) => {
    const m = names.find((x) => part === `@${x.name}`);
    return m ? <mark key={i} className={`ct__at ${m.id === me ? "is-me" : ""}`}>{part}</mark> : part;
  });
}

// Comments under an announcement, like Google Classroom: students write a question or a problem, the teacher replies.
// Reply answers one particular comment (it shows who is answering whom) and @ tags a person, who gets a notice.
// post: also show the announcement itself (used when the notice is about a comment or a mention).
export default function AnnouncementThread({ id, post = false }) {
  const { t, num, datetime } = useI18n();
  const user = useSession();
  const a = useAnnouncement(id);
  const people = useMentionable(a);
  const [text, setText] = useState("");
  const [picked, setPicked] = useState({}); // id -> name of the people tagged so far
  const [reply, setReply] = useState(null); // the comment being answered
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const box = useRef(null);
  if (!a || !user) return null;
  const teacher = user.role === "teacher";
  const nameOf = (c) => (c.userId === user.id ? t("You") : t(c.name));
  const byId = new Map(a.comments.map((c) => [c.id, c]));

  const typing = TYPING.exec(text);
  const q = typing ? typing[1].toLowerCase() : null;
  const hits = q === null ? [] : people.filter((p) => { const n = p.name.toLowerCase(); return n.startsWith(q) || n.split(/\s+/).some((w) => w.startsWith(q)); }).slice(0, 5);

  const pick = (p) => { setText(text.replace(TYPING, `@${p.name} `)); setPicked((m) => ({ ...m, [p.id]: p.name })); box.current?.focus(); };
  const startReply = (c) => {
    setReply(c);
    if (c.userId !== user.id) { // answering someone also tags them
      const tag = `@${c.name}`;
      if (!text.includes(tag)) setText(`${tag} ${text}`);
      setPicked((m) => ({ ...m, [c.userId]: c.name }));
    }
    box.current?.focus();
  };
  const jump = (c) => {
    const el = c && document.getElementById(`cm-${c.id}`);
    if (!el) return;
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    el.classList.add("is-flash");
    setTimeout(() => el.classList.remove("is-flash"), 1400);
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setErr("");
    const mentions = Object.entries(picked).filter(([, n]) => text.includes(`@${n}`)).map(([i]) => i); // only those still in the text
    const res = await addComment(a.id, text, reply?.id || null, mentions);
    setBusy(false);
    if (res.error) setErr(res.error); else { setText(""); setPicked({}); setReply(null); }
  };

  return (
    <section className="ct" aria-label={t("Comments")}>
      {post && (
        <article className="ct__post">
          <h4>{a.title}</h4>
          <p>{a.body}</p>
          <small>{t(a.courseTitle)} · {t(a.teacherName)} · {datetime(a.iso)}</small>
          {a.mentions.length > 0 && <p className="ct__ment">{t("Mentioned")}: {a.mentions.map((m) => <mark key={m.id} className={`ct__at ${m.id === user.id ? "is-me" : ""}`}>@{m.name}</mark>)}</p>}
        </article>
      )}
      <h4 className="ct__h">{t("Comments")} <span>{num(a.comments.length)}</span></h4>
      {!a.allowComments && <p className="ct__off">{t("Comments are turned off for this announcement.")}</p>}
      {a.allowComments && a.comments.length === 0 && <p className="ct__none">{t(teacher ? "No comments yet. Students can write here if they have a question or a problem." : "No comments yet. Ask a question or tell your teacher about a problem.")}</p>}
      {a.comments.length > 0 && (
        <ul className="ct__list">
          {a.comments.map((c) => {
            const parent = c.replyTo ? byId.get(c.replyTo) : null;
            return (
              <li key={c.id} id={`cm-${c.id}`} className={c.role === "teacher" ? "is-teacher" : ""}>
                <Avatar name={t(c.name)} size={34} />
                <div className="ct__body">
                  <header><strong>{nameOf(c)}</strong>{c.role === "teacher" && <em>{t("Teacher")}</em>}<small>{datetime(c.iso)}</small></header>
                  {c.replyTo && (
                    <button type="button" className="ct__quote" onClick={() => jump(parent)} disabled={!parent}>
                      <span aria-hidden="true">↩</span> {t("Replying to {name}", { name: parent ? nameOf(parent) : t("a deleted comment") })}{parent && <em>{parent.body.length > 80 ? `${parent.body.slice(0, 80)}…` : parent.body}</em>}
                    </button>
                  )}
                  <p><Tagged text={c.body} mentions={c.mentions} me={user.id} /></p>
                  {a.allowComments && <button type="button" className="ct__reply" onClick={() => startReply(c)}>{t("Reply")}</button>}
                </div>
                {(c.userId === user.id || teacher) && <button type="button" className="ct__x" aria-label={t("Delete comment")} title={t("Delete comment")} onClick={() => deleteComment(c.id)}><Icon name="trash" size={15} /></button>}
              </li>
            );
          })}
        </ul>
      )}
      {a.allowComments && (
        <form className="ct__form" onSubmit={send} noValidate>
          {reply && (
            <div className="ct__replying">
              <span>{t("Replying to {name}", { name: nameOf(reply) })}: <em>{reply.body.length > 60 ? `${reply.body.slice(0, 60)}…` : reply.body}</em></span>
              <button type="button" aria-label={t("Cancel")} onClick={() => setReply(null)}><Icon name="close" size={13} /></button>
            </div>
          )}
          {hits.length > 0 && (
            <ul className="ct__hits" aria-label={t("Mention")}>
              {hits.map((p) => <li key={p.id}><button type="button" onClick={() => pick(p)}><Avatar name={t(p.name)} size={24} /> <span>{t(p.name)}</span>{p.role === "teacher" && <em>{t("Teacher")}</em>}</button></li>)}
            </ul>
          )}
          <textarea ref={box} rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t(reply ? "Write your reply…" : "Add a comment… Type @ to mention someone")} aria-label={t(reply ? "Write your reply…" : "Add a comment… Type @ to mention someone")} />
          {err && <p className="am__err" role="alert">{t(err)}</p>}
          <div className="ct__bar">
            <button type="button" className="btn btn--ghost sp-btn-sm" disabled={!people.length} onClick={() => { setText((x) => `${x}${x && !/\s$/.test(x) ? " " : ""}@`); box.current?.focus(); }}>@ {t("Mention")}</button>
            <button className="btn btn--primary sp-btn-sm" type="submit" disabled={busy || !text.trim()}>{t(reply ? "Reply" : "Comment")}</button>
          </div>
        </form>
      )}
    </section>
  );
}
