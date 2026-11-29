import Icon from './Icon.jsx';
import './PartnerShowcase.css';

/*
 * Navy partner showcase: heading, optional category badges and a card for
 * each partner organization (logo, type, description, focus areas, the full
 * profile on request and a website link). Used on the Responsibility and
 * Strategic Partners pages, so both always look the same.
 *
 * orgs:       partner profiles from content.js (partnerOrgs)
 * categories: optional [{ icon, title }] badges, e.g. Non-profit organizations
 */
export default function PartnerShowcase({ id, eyebrow, title, intro, categories = [], orgs }) {
  return (
    <section className="section partner-showcase" aria-labelledby={id}>
      <div className="partner-showcase-glow" aria-hidden="true" />
      {/* Decorative moving circles behind the cards (animated in Motion.jsx) */}
      <div className="showcase-circles" aria-hidden="true">
        <span className="showcase-orb showcase-orb--gold-a" />
        <span className="showcase-orb showcase-orb--blue" />
        <span className="showcase-orb showcase-orb--gold-b" />
        <span className="showcase-ring showcase-ring--a" />
        <span className="showcase-ring showcase-ring--b" />
        <span className="showcase-ring showcase-ring--dashed" />
        <span className="showcase-spark showcase-spark--1" />
        <span className="showcase-spark showcase-spark--2" />
        <span className="showcase-spark showcase-spark--3" />
        <span className="showcase-spark showcase-spark--4" />
        <span className="showcase-spark showcase-spark--5" />
        <span className="showcase-spark showcase-spark--6" />
      </div>
      <div className="container">
        <div className="section-head section-head--center">
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={id}>{title}</h2>
          {intro && <p>{intro}</p>}
        </div>

        {categories.length > 0 && (
          <ul className="org-audiences">
            {categories.map((item) => (
              <li key={item.title}>
                <span className="icon-badge">
                  <Icon name={item.icon} />
                </span>
                <h3>{item.title}</h3>
              </li>
            ))}
          </ul>
        )}

        {/* Three across for 3 (or 5+) partners; 2 or 4 sit two by two */}
        <ul className={`org-cards${orgs.length === 3 || orgs.length > 4 ? ' org-cards--many' : ''}`}>
          {orgs.map((org) => (
            <li key={org.name}>
              <PartnerCard org={org} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function PartnerCard({ org }) {
  return (
    <article className="org-card">
      <header className="org-card-head">
        <span className={`org-card-logo${org.logoFill ? ' org-card-logo--fill' : ''}`}>
          <img
            src={org.logo}
            alt={`${org.name} logo`}
            width={org.logoSize[0]}
            height={org.logoSize[1]}
            loading="lazy"
          />
        </span>
        <div>
          <p className="org-card-type">
            {org.type}
            {org.location && ` · ${org.location}`}
          </p>
          <h3>{org.name}</h3>
        </div>
      </header>

      <p className="org-card-text">{org.text}</p>

      <ul className="org-card-focus" aria-label={`${org.name} focus areas`}>
        {org.focus.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      {org.url && (
        <a className="org-card-link" href={org.url} target="_blank" rel="noopener noreferrer">
          Visit {org.domain}
          <Icon name="chevron-right" size={16} />
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      )}

      {org.profile && (
        <details className="org-card-profile">
          <summary>
            View full profile
            <Icon name="chevron-down" size={18} />
          </summary>
          <div className="org-card-profile-body">
            <dl>
              {org.profile.areas.map((area) => (
                <div key={area.title}>
                  <dt>{area.title}</dt>
                  <dd>{area.text}</dd>
                </div>
              ))}
            </dl>
            {[].concat(org.profile.alliance).map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}
            <p className="org-card-lead">
              <strong>Leadership:</strong> {org.profile.leadership}
            </p>
          </div>
        </details>
      )}
    </article>
  );
}
