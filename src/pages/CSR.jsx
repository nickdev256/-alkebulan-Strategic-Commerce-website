import PageHero from '../components/PageHero.jsx';
import CtaBand from '../components/CtaBand.jsx';
import PhotoBreak from '../components/PhotoBreak.jsx';
import Icon from '../components/Icon.jsx';
import { partnerOrgs } from '../content.js';
import './CSR.css';

// Policies and practices from the 2027 Corporate Profile and the About Us text.
const governance = [
  'Anti-bribery and anti-corruption',
  'Due diligence and counterparty verification',
  'Sanctions compliance and screening',
  'Conflict-of-interest management',
  'Human rights',
  'Anti-slavery',
  'Whistleblower protection',
  'Diversity and inclusion',
  'Responsible sourcing',
  'Responsible partner engagement',
  'Confidentiality',
  'Applicable international trade requirements',
];

const initiatives = [
  { icon: 'graduation', title: 'Vocational Training & Skills Development', text: 'Support skills development aligned with employment, entrepreneurship, and relevant industry requirements.' },
  { icon: 'target', title: 'Entrepreneurship', text: 'Encourage entrepreneurship by helping start-ups and small businesses access mentorship, markets, partners, and finance.' },
  { icon: 'users', title: 'Women in Enterprise', text: 'Encourage opportunities for women-owned enterprises through business development, training, and access to commercial networks.' },
  { icon: 'handshake', title: 'Community Benefit', text: 'Promote consideration of local employment, community engagement, and long-term social value in relevant projects.' },
  { icon: 'shield', title: 'Responsible Supply Chains', text: 'Encourage transparency, appropriate due diligence, responsible sourcing, and respect for applicable standards.' },
  { icon: 'leaf', title: 'Environmental Stewardship', text: 'Support consideration of environmental impacts, sustainable resource use, and circular-economy opportunities.' },
  { icon: 'chart', title: 'Measuring Impact', text: 'Work toward tracking outcomes using transparent measures, verified information, and appropriate reporting.' },
];

// Who we work with: the kinds of organizations. Add a line for each new group.
const audiences = [
  { icon: 'handshake', title: 'Non-profit organizations' },
];

// Who we work with: these partner organizations, in this order. Profiles
// live in content.js (partnerOrgs); add a name here to show another one.
const workWith = ['İNFİNİTY PROJECT', 'Continental Founders™']
  .map((name) => partnerOrgs.find((org) => org.name === name))
  .filter(Boolean);

export default function CSR() {
  return (
    <>
      <PageHero
        image="/images/photos/csr-hero.jpg"
        imageAlt="Alkebulan Global presenter leading a briefing on Africa–U.S. trade and investment opportunities"
        focus="center 40%"
        eyebrow="Responsibility"
        title="Corporate Social Responsibility"
        intro="Encouraging responsible commerce, inclusive opportunity, and sustainable economic development."
      />

      <section className="section section--white">
        <div className="container split">
          <div className="prose">
            <p className="eyebrow">Responsible Growth</p>
            <h2>Commerce that considers more than the bottom line</h2>
            <p>
              We believe that international commerce should consider more
              than commercial outcomes. Environmental responsibility,
              ethical sourcing, skills development, and community
              participation can contribute to stronger and more sustainable
              business relationships.
            </p>
            <p>
              Our approach is to encourage responsible practices throughout
              the partnerships and opportunities we support.
            </p>
          </div>

          <blockquote className="csr-quote">
            <p>
              International commerce should consider more than commercial
              outcomes.
            </p>
            <footer>Alkebulan Global</footer>
          </blockquote>
        </div>
      </section>

      <section className="section section--dark">
        <div className="container split split--top">
          <div className="prose">
            <p className="eyebrow">Governance, Ethics &amp; Responsible Commerce</p>
            <h2>Trust, accountability, and compliance</h2>
            <p>
              Alkebulan Global is committed to ethical business conduct,
              responsible procurement, transparent commercial practices, and
              appropriate due diligence.
            </p>
            <p>
              We recognize that sustainable partnerships depend upon trust,
              accountability, compliance, and the responsible management of
              commercial and institutional relationships.
            </p>
          </div>
          <div>
            <p className="governance-intro">Our policies and practices address:</p>
            <ul className="checklist checklist--light">
              {governance.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <PhotoBreak
        image="/images/photos/lounge-view.jpg"
        alt="Alkebulan Global client lounge overlooking the city"
        focus="center 50%"
        eyebrow="Access · Partnerships · Investment · Impact"
        title="Commerce that builds stronger communities and lasting relationships."
      />

      <section className="section">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Our Focus Areas</p>
            <h2>Where responsible practice creates value</h2>
            <p>
              Areas in which responsible business practices can create
              lasting value.
            </p>
          </div>

          <div className="csr-focus">
            {initiatives.map((item) => (
              <article className="card" key={item.title}>
                <div className="icon-badge">
                  <Icon name={item.icon} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section csr-partners" aria-labelledby="who-we-work-with">
        <div className="csr-partners-glow" aria-hidden="true" />
        <div className="container">
          <div className="section-head section-head--center">
            <p className="eyebrow">Our Partners</p>
            <h2 id="who-we-work-with">Who we work with</h2>
            <p>
              Organizations that share our commitment to responsible growth,
              and help extend opportunity, capacity, and impact across Africa
              and global markets.
            </p>
          </div>

          <ul className="csr-audiences">
            {audiences.map((item) => (
              <li key={item.title}>
                <span className="icon-badge">
                  <Icon name={item.icon} />
                </span>
                <h3>{item.title}</h3>
              </li>
            ))}
          </ul>

          <ul className="csr-orgs">
            {workWith.map((org) => (
              <li key={org.name}>
                <article className="csr-org">
                  <header className="csr-org-head">
                    <span className="csr-org-logo">
                      <img
                        src={org.logo}
                        alt={`${org.name} logo`}
                        width={org.logoSize[0]}
                        height={org.logoSize[1]}
                        loading="lazy"
                      />
                    </span>
                    <div>
                      <p className="csr-org-type">
                        {org.type}
                        {org.location && ` · ${org.location}`}
                      </p>
                      <h3>{org.name}</h3>
                    </div>
                  </header>

                  <p className="csr-org-text">{org.text}</p>

                  <ul className="csr-org-focus" aria-label={`${org.name} focus areas`}>
                    {org.focus.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>

                  {org.profile && (
                    <details className="csr-org-profile">
                      <summary>
                        View full profile
                        <Icon name="chevron-down" size={18} />
                      </summary>
                      <div className="csr-org-profile-body">
                        <dl>
                          {org.profile.areas.map((area) => (
                            <div key={area.title}>
                              <dt>{area.title}</dt>
                              <dd>{area.text}</dd>
                            </div>
                          ))}
                        </dl>
                        <p>{org.profile.alliance}</p>
                        <p className="csr-org-lead">
                          <strong>Leadership:</strong> {org.profile.leadership}
                        </p>
                      </div>
                    </details>
                  )}

                  {org.url && (
                    <a className="csr-org-link" href={org.url} target="_blank" rel="noopener noreferrer">
                      Visit {org.domain}
                      <Icon name="chevron-right" size={16} />
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  )}
                </article>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand
        title="Partner for Sustainable Impact"
        text="Discuss how responsible sourcing, skills development, or inclusive growth could fit into your project."
        button="Contact Us"
      />
    </>
  );
}
