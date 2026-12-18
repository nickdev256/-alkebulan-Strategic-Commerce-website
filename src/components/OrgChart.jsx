
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { usePublishedTeam } from '../hooks/usePublishedTeam.js';
import { offices } from '../content.js';
import './OrgChart.css';

/* ---------- Organization chart configuration ---------- */

const organizations = [
  {
    key: 'eth-tech',
    name: 'Eth-Tech Solutions',
    logo: '/images/team/eth-tech-logo.jpg',
    logoSize: [860, 290],
    logoAlt: 'Eth-Tech Solutions: Building the future with technology',
    text: 'Technology solutions, digital infrastructure, and innovation services supporting business, education, and development initiatives across global markets.',
    listTitle: 'Key Services',
    list: [
      'Software & Web Development',
      'Digital Platforms & Systems',
      'IT Infrastructure & Support',
      'Data & Technology Solutions',
      'Marketing Support & Digital Strategy',
    ],
    roles: [
      'Technology Development & Digital Solutions',
      'Marketing Advisory Services (Jackline Namusisi)',
      'Technology Coordination with Alkebulan Global',
      'Technology Coordination for Continental Founders',
      'Business Development & Client Engagement',
      'Innovation & Technical Support',
    ],
  },
  {
    key: 'alkebulan-global',
    name: 'Alkebulan Global LLC',
    tagline: 'Global Partners. Real Impact.',
    featured: true,
    text: 'International business development, diplomatic procurement, joint ventures, market access, and project enablement across Africa, the Americas, and global markets.',
    listTitle: 'Key Focus Areas',
    list: [
      'Energy & Natural Resources',
      'Infrastructure & Manufacturing',
      'Housing & Real Estate',
      'Trade & Market Access',
      'Strategic Partnerships',
    ],
    roles: [
      'Global Business Development & Market Access',
      'Diplomacy & Recruitment Support',
      'Joint Ventures & Strategic Alliances',
      'Investor & Government Relations',
      'Project Enablement (Energy, Mining, Infrastructure, Housing)',
      'Technology Coordination with Eth-Tech Solutions',
      'Strategic Communications & Stakeholder Engagement',
    ],
  },
  {
    key: 'continental-founders',
    name: 'Continental Founders™',
    logo: '/images/team/continental-founders-logo.jpg',
    logoSize: [580, 470],
    logoAlt: 'Continental Founders: Connecting talent, building across continents',
    text: 'A nonprofit organization advancing entrepreneurship, leadership development, research, and economic empowerment across Africa and the global diaspora.',
    listTitle: 'Key Programs',
    list: [
      'Genesis: Early Stage Support',
      'Ascend: Growth & Expansion',
      'Horizon: Global Readiness & Investment',
      'Research & Policy',
      'Partnerships & International Collaboration',
    ],
    roles: [
      'Program & Fellowship Coordination',
      'Institutional Partnerships',
      'Research & Thought Leadership Support',
      'Technology Coordination with Eth-Tech Solutions (web platform, applications, learning systems)',
      'Strategic Communication with Eth-Tech Outreach',
      'Global Ecosystem & Market Access Facilitation',
    ],
  },
];

const sharedSupport = [
  { icon: 'users', title: 'Executive Coordination' },
  { icon: 'chat', title: 'Strategic Communications' },
  { icon: 'chip', title: 'Technology Integration' },
  { icon: 'chart', title: 'Marketing & Visibility' },
  { icon: 'handshake', title: 'Stakeholder Engagement' },
  { icon: 'file', title: 'Project Implementation' },
];

/* ---------- Helpers ---------- */

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findDatabaseOrganization(org, databaseOrganizations) {
  const chartKey = normalize(org.key);
  const chartName = normalize(org.name);

  return databaseOrganizations.find((databaseOrg) => {
    const databaseSlug = normalize(databaseOrg.slug);
    const databaseName = normalize(databaseOrg.name);

    return (
      databaseSlug === chartKey ||
      databaseName === chartName ||
      databaseSlug.includes(chartKey) ||
      chartKey.includes(databaseSlug) ||
      databaseName.includes(chartKey) ||
      chartName.includes(databaseName)
    );
  });
}

/* Horizontal centre of column i in an n-column row (matches the CSS grid gap). */
const col = (i, n) =>
  `calc((100% - ${n - 1} * var(--org-col-gap)) / ${n} * ${i + 0.5} + ${i} * var(--org-col-gap))`;

/*
 * Connector row between two tiers: stems hang from the tier above, a bar joins
 * them, and stems drop into the tier below. Arrowheads mark the direction.
 * On stacked (phone/tablet) layouts only the single centre arrow is shown.
 */
function Connector({ from, to, barStart, arrowUp = false, arrowDown = true, variant }) {
  return (
    <div className={`org-link org-link--${variant}`} aria-hidden="true">
      {from.map((left) => (
        <span key={`f${left}`} className={`org-stem org-stem--top${arrowUp ? ' has-arrow' : ''}`} style={{ left }} />
      ))}
      <span className="org-bar" style={{ left: barStart, right: barStart }} />
      {to.map((left) => (
        <span key={`t${left}`} className={`org-stem org-stem--bottom${arrowDown ? ' has-arrow' : ''}`} style={{ left }} />
      ))}
      <span className={`org-solo${arrowUp ? ' org-solo--both' : ''}`} />
    </div>
  );
}

// Opens a person's profile from anywhere in the chart.
const ProfileContext = createContext(() => {});

// Turns a bio into paragraphs. A bio can be one string, or a list of lines:
// lines run together as one paragraph, and an empty line '' starts a new one.
function bioParagraphs(bio) {
  if (!bio) return [];

  const paragraphs = [];
  let current = [];

  for (const line of [bio].flat()) {
    if (line.trim() === '') {
      if (current.length) paragraphs.push(current.join(' '));
      current = [];
    } else {
      current.push(line.trim());
    }
  }

  if (current.length) paragraphs.push(current.join(' '));

  return paragraphs.map((text) => text.replace(/\s+/g, ' '));
}

/* ---------- Team member profile dialog ---------- */

export function ProfileDialog({ person, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (person && !dialog.open) dialog.showModal();
    if (!person && dialog.open) dialog.close();
  }, [person]);

  return (
    <dialog
      ref={ref}
      className="org-dialog"
      data-lenis-prevent
      aria-labelledby="org-dialog-name"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      {person && (
        <div className="org-dialog-inner">
          <button type="button" className="org-dialog-close" aria-label="Close profile" onClick={onClose}>
            <Icon name="close" size={20} />
          </button>

          <img src={person.photo} alt={person.name} width="800" height="800" />

          <div className="org-dialog-text">
            {person.org && <p className="eyebrow">{person.org}</p>}

            <h3 id="org-dialog-name">{person.name}</h3>

            <p className="org-dialog-role">{person.role}</p>

            {bioParagraphs(person.bio).map((paragraph, index) => (
              <p key={`${person.id || person.name}-bio-${index}`} className="org-dialog-bio">
                {paragraph}
              </p>
            ))}

            {person.remitTitle && (
              <p className="org-dialog-remit-title">{person.remitTitle}</p>
            )}

            {person.remit && person.remit.length > 0 && (
              <ul>
                {person.remit.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}

/* ---------- Individual person in the chart ---------- */

function Person({ person, size = 'md' }) {
  const openProfile = useContext(ProfileContext);

  return (
    <article className={`org-person org-person--${size}`}>
      <button
        type="button"
        className="org-open"
        aria-label={`View profile: ${person.name}`}
        onClick={() => openProfile(person)}
      />

      <div className="org-person-text">
        <h3>{person.name}</h3>

        <p className="org-role">{person.role}</p>

        <ul className="org-remit">
          {(person.remit || []).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </article>
  );
}

/* ---------- Organization unit ---------- */

function Organization({ org, last }) {
  const openProfile = useContext(ProfileContext);

  return (
    <article className={`org-unit${org.featured ? ' org-unit--featured' : ''}`}>
      <header className="org-unit-head">
        {org.logo ? (
          <img
            src={org.logo}
            alt={org.logoAlt}
            width={org.logoSize[0]}
            height={org.logoSize[1]}
            loading="lazy"
          />
        ) : (
          <div className="org-unit-brand">
            <img src="/images/alkebulan-emblem.jpg" alt="" width="480" height="480" loading="lazy" />
            <div>
              <h3>{org.name}</h3>
              <p>{org.tagline}</p>
            </div>
          </div>
        )}

        {org.leads && org.leads.length > 0 && (
          <div className="org-leads-wrap">
            <h4 className="org-leads-title">Leadership</h4>

            <ul className="org-leads">
              {org.leads.map((lead) => (
                <li key={lead.id || lead.name}>
                  <button
                    type="button"
                    className="org-open"
                    aria-label={`View profile: ${lead.name}`}
                    onClick={() => openProfile(lead)}
                  />

                  {org.leadPhotos && (
                    <img
                      src={lead.photo}
                      alt={lead.name}
                      width="800"
                      height="800"
                      loading="lazy"
                      decoding="async"
                    />
                  )}

                  <strong>{lead.name}</strong>
                  <span>{lead.role}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </header>

      <p className="org-unit-text">{org.text}</p>

      <div className="org-block org-block--grow">
        <h4 className="org-block-title">{org.listTitle}</h4>

        <ul className="org-tags">
          {org.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="org-block org-block--roles">
        <h4 className="org-block-title org-block-title--gold">Key Roles &amp; Functions</h4>

        <ul className="org-roles">
          {org.roles.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {!last && <span className="org-peer" aria-hidden="true" />}
    </article>
  );
}

/* ---------- Main organizational chart ---------- */

export default function OrgChart() {
  const [profile, setProfile] = useState(null);

  // Retrieve published team members and organizations from Supabase.
  const {
    ceo,
    advisors,
    cfLeads,
    techLeads,
    organizations: databaseOrganizations,
  } = usePublishedTeam();

  // Connect database leadership and organization logos to the existing chart.
  // Static descriptions, services, functions and layout are preserved.
  const chartOrganizations = organizations.map((org) => {
    const databaseOrganization = findDatabaseOrganization(
      org,
      databaseOrganizations
    );

    let leads = [];

    if (org.key === 'eth-tech') {
      leads = techLeads;
    }

    if (org.key === 'continental-founders') {
      leads = cfLeads;
    }

    return {
      ...org,
      leads,
      logo: databaseOrganization?.logo_url || org.logo,
    };
  });

  const units = chartOrganizations.length;

  const unitCols = chartOrganizations.map((_, i) =>
    col(i, units)
  );

  // Advisor cards sit two to a row (org-tier--advisors), so one arrow drops
  // into each column of the first row, however many advisors there are.
  const advisorColumns = Math.min(advisors.length, 2);
  const advisorCols = Array.from({ length: advisorColumns }, (_, i) =>
    col(i, advisorColumns)
  );

  return (
    <ProfileContext.Provider value={setProfile}>
      <section className="section org-chart-section" aria-labelledby="org-chart-title">
        <div className="container">
          <div className="section-head section-head--center">
            <p className="eyebrow">Organizational Chart</p>

            <h2 id="org-chart-title">
              Global Strategic Partnerships &amp; Technology Coordination
            </h2>

            <p>
              Continental Founders, Alkebulan Global LLC, and Eth-Tech Solutions
              work as one coordinated ecosystem under a single executive
              leadership. Select anyone in the chart to view their profile.
            </p>

            <ul className="org-values" aria-label="Our values">
              <li>People</li>
              <li>Partnerships</li>
              <li>Technology</li>
              <li>Prosperity</li>
            </ul>
          </div>

          <div className="org-chart">
            <div className="org-tier org-tier--ceo">
              <Person person={ceo} size="lg" />
            </div>

            <Connector
              variant="advisors"
              from={['50%']}
              to={advisorCols}
              barStart={advisorCols[0] || '50%'}
            />

            <div className="org-tier org-tier--advisors">
              <span className="org-trunk" aria-hidden="true" />

              {advisors.map((person) => (
                <Person
                  key={person.id || person.name}
                  person={person}
                />
              ))}
            </div>

            <Connector
              variant="units"
              from={['50%', ...advisorCols]}
              to={unitCols}
              barStart={unitCols[0] || '50%'}
            />

            <div className="org-tier org-tier--units">
              {chartOrganizations.map((org, i) => (
                <Organization
                  key={org.key}
                  org={org}
                  last={i === units - 1}
                />
              ))}
            </div>

            <Connector
              variant="shared"
              from={unitCols}
              to={['50%']}
              barStart={unitCols[0] || '50%'}
              arrowUp
            />

            <div className="org-shared">
              <h3>Shared Support &amp; Collaboration</h3>

              <ul>
                {sharedSupport.map((item) => (
                  <li key={item.title}>
                    <Icon name={item.icon} size={26} />
                    {item.title}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Country partners: the countries where we have offices */}
          <section className="country-partners" aria-labelledby="country-partners-title">
            <div className="country-partners-head">
              <p className="eyebrow">Country Partners</p>
              <h3 id="country-partners-title">Where our partnerships are based</h3>
            </div>

            <ul className="country-partners-list">
              {offices.map((office) => (
                <li key={office.code}>
                  <img
                    src={`https://flagcdn.com/${office.code}.svg`}
                    alt={`Flag of ${office.country}`}
                    width="96"
                    height="64"
                    loading="lazy"
                  />

                  <span className="country-partners-name">
                    {office.country}
                  </span>

                  <span className="country-partners-role">
                    {office.code === 'us' ? 'Headquarters' : 'Satellite office'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </section>

      <ProfileDialog
        person={profile}
        onClose={() => setProfile(null)}
      />
    </ProfileContext.Provider>
  );
}
