import { useState } from "react";
import Icon from "./Icon.jsx";
import { videoEmbed, isUploadedVideo, hostOf } from "../lib/courseContent.js";
import { useI18n } from "../i18n/index.jsx";

// One recorded video lesson. YouTube, Vimeo and Google Drive links play inside the page when "Watch" is pressed
// (the player is only loaded then, so a long list stays fast); any other link opens its website in a new tab.
// `actions` is extra buttons on the right (Edit and Delete for the teacher).
export default function VideoCard({ video, actions }) {
  const { t, datetime } = useI18n();
  const [open, setOpen] = useState(false);
  const [noThumb, setNoThumb] = useState(false); // the picture of a YouTube video may not load (offline, blocked): show the plain play button then
  const uploaded = isUploadedVideo(video.url);
  const embed = uploaded ? { file: video.url } : videoEmbed(video.url); // an uploaded file plays in the browser's own player
  return (
    <li className="tp-video">
      <div className="tp-video__row">
        <button type="button" className="tp-video__thumb" onClick={() => (embed ? setOpen(!open) : window.open(video.url, "_blank", "noopener,noreferrer"))} aria-label={t("Watch")}>
          {embed?.thumb && !noThumb ? <img src={embed.thumb} alt="" loading="lazy" onError={() => setNoThumb(true)} /> : null}
          <span className="tp-video__play"><Icon name="play" size={22} /></span>
        </button>
        <div className="tp-video__main">
          <strong>{video.title}</strong>
          <small>{datetime(video.createdAt)} · {uploaded ? t("Uploaded video") : hostOf(video.url)}</small>
          {video.details && <p className="tp-details">{video.details}</p>}
          <div className="pp-row__act tp-video__act">
            {embed
              ? <button type="button" className="btn btn--primary sp-btn-sm" onClick={() => setOpen(!open)}>{open ? t("Close player") : t("Watch")}</button>
              : <a className="btn btn--primary sp-btn-sm" href={video.url} target="_blank" rel="noopener noreferrer">{t("Open video")}</a>}
            {actions}
          </div>
        </div>
      </div>
      {open && embed && (
        <div className="tp-video__player">
          {embed.file
            ? <video src={embed.file} controls autoPlay playsInline preload="metadata" controlsList="nodownload" />
            : <>
                <iframe src={embed.src} title={video.title} loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                <a href={video.url} target="_blank" rel="noopener noreferrer" className="tp-video__ext">{t("Not playing? Open the video")}</a>
              </>}
        </div>
      )}
    </li>
  );
}
