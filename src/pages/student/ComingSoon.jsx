import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useI18n } from "../../i18n/index.jsx";

export default function ComingSoon({ title, text }) {
  const { t } = useI18n();
  return (
    <div className="sp-page">
      <header className="sp-sec"><h1>{t(title)}</h1></header>
      <div className="sp-card sp-empty"><span className="sp-ico sp-ico--lg"><Icon name="construction" size={26} /></span><p>{t(text)}</p><Link to="/student" className="btn btn--ghost">{t("Back to dashboard")}</Link></div>
    </div>
  );
}
