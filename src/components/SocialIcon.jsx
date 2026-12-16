// Social media logos from Hugeicons (free Stroke Rounded style).
import { HugeiconsIcon } from '@hugeicons/react';
import { Facebook01Icon, InstagramIcon, Linkedin01Icon, NewTwitterIcon } from '@hugeicons/core-free-icons';

const marks = {
  linkedin: Linkedin01Icon,
  x: NewTwitterIcon,
  facebook: Facebook01Icon,
  instagram: InstagramIcon,
};

export default function SocialIcon({ name, size = 18 }) {
  const icon = marks[name];
  if (!icon) return null;
  return <HugeiconsIcon icon={icon} size={size} aria-hidden="true" focusable="false" />;
}

/*
 * Brand-coloured social logos (white mark on the brand's own colour), used
 * where the icons should look like the real platforms, e.g. a leader's
 * profile links. Marks are the platforms' standard glyphs.
 */
const brandMarks = {
  linkedin: (
    <path
      fill="#fff"
      d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.064 2.064 0 1 1 0-4.128 2.064 2.064 0 0 1 0 4.128zm1.782 13.019H3.555V9h3.564v11.452z"
      transform="translate(3.6 3.6) scale(0.7)"
    />
  ),
  facebook: (
    <path
      fill="#fff"
      d="M15.12 5.32H17V2.14A26.1 26.1 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V7.05c0-1.03.28-1.73 1.76-1.73Z"
      transform="translate(2.4 2.4) scale(0.8)"
    />
  ),
  instagram: (
    <g fill="none" stroke="#fff" strokeWidth="1.9" transform="translate(4.2 4.2) scale(0.65)">
      <rect x="2" y="2" width="20" height="20" rx="5.5" />
      <circle cx="12" cy="12" r="4.6" />
      <circle cx="17.6" cy="6.4" r="1.1" fill="#fff" stroke="none" />
    </g>
  ),
  x: (
    <path
      fill="#fff"
      d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"
      transform="translate(5.4 5.4) scale(0.55)"
    />
  ),
};

const brandBackgrounds = {
  linkedin: <rect width="24" height="24" rx="12" fill="#0A66C2" />,
  facebook: <rect width="24" height="24" rx="12" fill="#1877F2" />,
  x: <rect width="24" height="24" rx="12" fill="#000" />,
  instagram: (
    <>
      <defs>
        <radialGradient id="ig-brand-gradient" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="12" fill="url(#ig-brand-gradient)" />
    </>
  ),
};

export function BrandSocialIcon({ name, size = 42 }) {
  if (!brandMarks[name]) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {brandBackgrounds[name]}
      {brandMarks[name]}
    </svg>
  );
}
