
import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import './PartnerShowcase.css';

const API_URL = (
  import.meta.env.VITE_API_URL ||
  'https://alkebulan-strategic-commerce-website.onrender.com'
).replace(/\/+$/, '');

function normalizeAlliance(alliance) {
  if (Array.isArray(alliance)) {
    return alliance.filter(Boolean);
  }

  if (typeof alliance === 'string' && alliance.trim()) {
    return [alliance.trim()];
  }

  return [];
}

function mapPartner(record) {
  const profileAreas = Array.isArray(record.profile_areas)
    ? record.profile_areas
    : [];

  const alliance = normalizeAlliance(record.alliance);

  const hasProfile =
    profileAreas.length > 0 ||
    alliance.length > 0 ||
    Boolean(record.leadership);

  return {
    id: record.id,
    name: record.name || 'Unnamed Partner',
    type: record.partner_type || 'Partner',
    location: record.location || '',
    logo: record.logo_url || '',
    logoSize: [
      record.logo_width || 600,
      record.logo_height || 400,
    ],
    logoFill: Boolean(record.logo_fill),
    text: record.description || '',
    focus: Array.isArray(record.focus_areas)
      ? record.focus_areas
      : [],
    url: record.website_url || '',
    domain: record.domain || record.website_url || '',
    profile: hasProfile
      ? {
          areas: profileAreas,
          alliance,
          leadership: record.leadership || '',
        }
      : null,
  };
}

export default function PartnerShowcase({
  id,
  eyebrow,
  title,
  intro,
  categories = [],
  orgs,
  page = 'partners',
}) {
  const [cmsOrgs, setCmsOrgs] = useState([]);
  const [loading, setLoading] = useState(!Array.isArray(orgs));
  const [error, setError] = useState('');

  useEffect(() => {
    if (Array.isArray(orgs)) {
      setCmsOrgs(orgs);
      setError('');
      setLoading(false);
      return;
    }

    let active = true;

    const loadPartners = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(`${API_URL}/api/partners`);

        let result;

        try {
          result = await response.json();
        } catch {
          throw new Error(
            'The server returned an invalid response. Please try again.'
          );
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || 'Unable to load partner organizations.'
          );
        }

        const visibilityField =
          page === 'responsibility'
            ? 'display_on_responsibility_page'
            : 'display_on_partners_page';

        const partners = Array.isArray(result.partners)
          ? result.partners
          : [];

        const visiblePartners = partners
          .filter(partner => partner[visibilityField] !== false)
          .map(mapPartner);

        if (active) {
          setCmsOrgs(visiblePartners);
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || 'Unable to load partner organizations.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadPartners();

    return () => {
      active = false;
    };
  }, [orgs, page]);

  return (
    <section
      className="section partner-showcase"
      aria-labelledby={id}
    >
      <div className="partner-showcase-glow" aria-hidden="true" />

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
            {categories.map(item => (
              <li key={item.title}>
                <span className="icon-badge">
                  <Icon name={item.icon} />
                </span>
                <h3>{item.title}</h3>
              </li>
            ))}
          </ul>
        )}

        {loading ? (
          <p className="partner-showcase-state">
            Loading partner organizations...
          </p>
        ) : error ? (
          <p className="partner-showcase-state" role="alert">
            Partner organizations could not be loaded: {error}
          </p>
        ) : cmsOrgs.length === 0 ? (
          <p className="partner-showcase-state">
            Partner profiles will be available here soon.
          </p>
        ) : (
          <ul
            className={`org-cards${
              cmsOrgs.length === 3 || cmsOrgs.length > 4
                ? ' org-cards--many'
                : ''
            }`}
          >
            {cmsOrgs.map(org => (
              <li key={org.id || org.name}>
                <PartnerCard org={org} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function PartnerCard({ org }) {
  const focusAreas = Array.isArray(org.focus)
    ? org.focus
    : [];

  const profileAreas = Array.isArray(org.profile?.areas)
    ? org.profile.areas
    : [];

  const alliance = normalizeAlliance(org.profile?.alliance);

  return (
    <article className="org-card">
      <header className="org-card-head">
        <span
          className={`org-card-logo${
            org.logoFill ? ' org-card-logo--fill' : ''
          }`}
        >
          {org.logo ? (
            <img
              src={org.logo}
              alt={`${org.name} logo`}
              width={org.logoSize?.[0] || 600}
              height={org.logoSize?.[1] || 400}
              loading="lazy"
            />
          ) : (
            <span className="org-card-logo-placeholder">
              {org.name?.charAt(0) || 'P'}
            </span>
          )}
        </span>

        <div>
          <p className="org-card-type">
            {org.type}
            {org.location && ` · ${org.location}`}
          </p>

          <h3>{org.name}</h3>
        </div>
      </header>

      {org.text && (
        <p className="org-card-text">{org.text}</p>
      )}

      {focusAreas.length > 0 && (
        <ul
          className="org-card-focus"
          aria-label={`${org.name} focus areas`}
        >
          {focusAreas.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </ul>
      )}

      {org.url && (
        <a
          className="org-card-link"
          href={org.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Visit {org.domain || org.name}
          <Icon name="chevron-right" size={16} />
          <span className="visually-hidden">
            {' '}(opens in a new tab)
          </span>
        </a>
      )}

      {org.profile && (
        <details className="org-card-profile">
          <summary>
            View full profile
            <Icon name="chevron-down" size={18} />
          </summary>

          <div className="org-card-profile-body">
            {profileAreas.length > 0 && (
              <dl>
                {profileAreas.map((area, index) => (
                  <div key={`${area.title || 'area'}-${index}`}>
                    <dt>{area.title}</dt>
                    <dd>{area.text}</dd>
                  </div>
                ))}
              </dl>
            )}

            {alliance.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}

            {org.profile.leadership && (
              <p className="org-card-lead">
                <strong>Leadership:</strong>{' '}
                {org.profile.leadership}
              </p>
            )}
          </div>
        </details>
      )}
    </article>
  );
}
