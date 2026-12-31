import { Link } from "react-router-dom";
import pictLogo from "../assets/pict-logo.png";
import "./PortalPageBrand.css";

export default function PortalPageBrand({ role }) {
  const label = role === "faculty" ? "FACULTY" : "STUDENT";
  return (
    <header className="portal-page-brand">
      <Link className="portal-page-brand-link" to={`/${role}`}>
        <span className="portal-page-brand-logo"><img src={pictLogo} alt="PICT logo" /></span>
        <span className="portal-page-brand-copy">
          <strong className="portal-college-name">Pune Institute of Computer Technology</strong>
          <span>AI &amp; DS Department Portal</span>
        </span>
      </Link>
      <span className="portal-page-brand-context">{label} PORTAL · SEMESTER 6</span>
    </header>
  );
}
