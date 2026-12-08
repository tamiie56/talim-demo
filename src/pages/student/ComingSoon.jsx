import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";

export default function ComingSoon({ title, text }) {
  return (
    <div className="sp-page">
      <header className="sp-sec"><h1>{title}</h1></header>
      <div className="sp-card sp-empty"><span className="sp-ico sp-ico--lg"><Icon name="construction" size={26} /></span><p>{text}</p><Link to="/student" className="btn btn--ghost">Back to dashboard</Link></div>
    </div>
  );
}
