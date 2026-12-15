import { Link } from 'react-router-dom';
import ChristmasHat from './ChristmasHat.jsx';

// Globe emblem plus the ALKEBULAN / GLOBAL wordmark, as in the brand logo.
// `hat` puts the Father Christmas hat on the emblem (Christmas season only).
export default function Logo({ size = 'md', hat = false }) {
  return (
    <Link to="/" className={`logo logo--${size}`} aria-label="Alkebulan Global home">
      {hat && <ChristmasHat />}
      <img
        className="logo-emblem"
        src="/images/alkebulan-emblem.jpg"
        alt=""
        width="48"
        height="48"
      />
      <span className="logo-text">
        <span className="logo-name">Alkebulan</span>
        <span className="logo-sub">Global</span>
      </span>
    </Link>
  );
}
