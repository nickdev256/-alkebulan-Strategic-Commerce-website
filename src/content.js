// Content shared by more than one page. Each item is written once here.

// Strategic industry sectors (2027 Corporate Profile, with trade, logistics
// and procurement added from the About Us text).
// Full text on Services → Core Sectors; titles reused on Home, Projects and Contact.
export const sectors = [
  { icon: 'bolt', title: 'Energy & Infrastructure', text: 'Oil and gas supply chains, renewable energy, blue energy, power infrastructure, and project development.' },
  { icon: 'mountain', title: 'Minerals & Natural Resources', text: 'Critical minerals, responsible sourcing, mineral beneficiation, industrial minerals, precious metals, and gemstones.' },
  { icon: 'factory', title: 'Manufacturing & Industrialization', text: 'Industrial partnerships, technology transfer, production capacity, and value-added processing.' },
  { icon: 'wheat', title: 'Agriculture & Agribusiness', text: 'Agricultural commodities, food processing, export market access, and integrated supply chains.' },
  { icon: 'wave', title: 'Blue Economy', text: 'Fisheries, marine resources, coastal infrastructure, and sustainable maritime development.' },
  { icon: 'home', title: 'Housing & Real Estate', text: 'Strategic housing initiatives, sustainable development, and investment partnerships.' },
  { icon: 'chip', title: 'Technology & Innovation', text: 'Industrial technology, automation, robotics, and commercially applicable innovation.' },
  { icon: 'box', title: 'Trade, Logistics & Procurement', text: 'Trade facilitation, logistics, cross-border supply chains, and strategic procurement.' },
];

// Six strategic service pillars. `text` and `detail` appear on Services →
// Core Services; the shorter `summary` appears in the Home services explorer.
export const services = [
  {
    icon: 'gem',
    title: 'Mines-to-Market Procurement',
    summary: 'Supporting responsible mineral and commodity value chains, including critical minerals, precious metals, beneficiation, sourcing, and market connectivity.',
    text: 'Facilitating responsible sourcing, supplier qualification, commercial introductions, procurement coordination, and international market access for minerals, precious metals, gemstones, industrial materials, and agricultural commodities.',
    detail: 'Our approach emphasizes supply-chain integrity, traceability, commercial verification, and responsible cross-border transactions.',
  },
  {
    icon: 'handshake',
    title: 'Strategic Partnerships & Joint Ventures',
    summary: 'Identifying and connecting qualified international and local partners and helping establish commercially sustainable cross-border relationships.',
    text: 'Identifying, evaluating, and connecting qualified partners to establish strategic alliances, consortiums, joint ventures, and other commercial cooperation structures.',
    detail: 'We support partner alignment, commercial negotiations, institutional engagement, and partnership development.',
  },
  {
    icon: 'globe',
    title: 'Market Access & Business Development',
    summary: 'Helping companies enter new markets, identify opportunities, develop local networks, and build government, institutional, and private-sector relationships.',
    text: 'Helping international companies, manufacturers, suppliers, investors, and project developers establish and expand their presence in African and global markets.',
    detail: 'Services include market-entry strategies, institutional introductions, commercial representation, opportunity identification, business origination, and procurement-market positioning.',
  },
  {
    icon: 'target',
    title: 'Project Enablement & Strategic Development',
    summary: 'Supporting projects in energy, oil and gas, housing, infrastructure, mining, manufacturing, technology, waste management, and other priority development sectors.',
    text: 'Supporting the advancement of commercially viable projects in energy, infrastructure, industrial development, mining, manufacturing, waste-to-value, housing, and the blue economy.',
    detail: 'We facilitate stakeholder coordination, strategic partnerships, preliminary project assessment, commercial positioning, and investor-readiness support.',
  },
  {
    icon: 'users',
    title: 'Leadership & Organizational Performance',
    summary: 'Strengthening leadership capacity, knowledge exchange, organizational effectiveness, governance, strategic planning, and institutional performance.',
    text: 'Strengthening institutional capacity through executive advisory, strategic planning, leadership development, knowledge exchange, organizational effectiveness, governance improvement, and performance transformation.',
    detail: 'We recognize that successful commercial initiatives require not only financial and technical resources but also competent leadership and effective organizations.',
  },
  {
    icon: 'coins',
    title: 'Financial & Investment Advisory',
    summary: 'Supporting investment readiness, financial-instrument advisory, investor engagement, project positioning, and pathways to capital.',
    text: 'Supporting investment readiness, financial-instrument advisory, investor engagement, project positioning, and pathways to capital.',
    detail: 'We help companies and project developers prepare to engage investors and position viable initiatives on a clear pathway to capital.',
  },
];

// Strategic advantage. Full text on About → What Sets Us Apart;
// Home shows the five words in the gold strip.
export const advantages = [
  { title: 'Access', text: 'Connecting clients with relevant decision-makers, institutional stakeholders, qualified commercial partners, and emerging market opportunities.' },
  { title: 'Credibility', text: 'Building business relationships grounded in professional standards, commercial verification, institutional understanding, and ethical conduct.' },
  { title: 'Discretion', text: 'Managing sensitive commercial discussions, strategic relationships, and confidential information with professionalism.' },
  { title: 'Execution', text: 'Advancing opportunities through structured engagement, clear responsibilities, commercial milestones, and practical implementation pathways.' },
  { title: 'Exceptional Opportunity', text: 'Identifying high-potential opportunities where strategic alignment, market demand, and credible partnerships can create sustainable value.' },
];

// Countries where Alkebulan Global has an office (also its country partners).
// Used, in this order, by the footer flags, the Contact page and the
// organizational chart.
export const offices = [
  { country: 'United States', code: 'us', role: 'Headquarters · New York' },
  { country: 'Qatar', code: 'qa', role: 'Satellite office' },
  { country: 'Turkey', code: 'tr', role: 'Satellite office' },
  { country: 'Namibia', code: 'na', role: 'Satellite office' },
  { country: 'Mozambique', code: 'mz', role: 'Satellite office' },
  { country: 'Nigeria', code: 'ng', role: 'Satellite office' },
  { country: 'Uganda', code: 'ug', role: 'Satellite office' },
  { country: 'Zambia', code: 'zm', role: 'Satellite office' },
  { country: 'Kenya', code: 'ke', role: 'Satellite office' },
];

// Partner logos shown in the moving strip on the Home page.
// To add a partner: put the logo in public/images/partners/ and add a line
// here. `type` is the small label under the logo. `url` is optional;
// without it the logo is shown without a link.
// width/height are the logo file's size in pixels (keeps the layout steady
// while it loads).
// Logos in the home-page strip. Add `hidden: true` to take one off the site
// for a while without losing its details.
const allPartners = [
  {
    name: 'İNFİNİTY PROJECT',
    type: 'Strategic Partner',
    logo: '/images/partners/infinity-project-logo.jpg',
    width: 640,
    height: 544,
  },
  {
    name: 'JC Worldwide Connections',
    type: 'Strategic Partner',
    logo: '/images/partners/jc-worldwide-logo.jpg',
    width: 800,
    height: 209,
    url: 'https://www.jcworldwide.com',
  },
  {
    name: 'ShineGreen Energy',
    type: 'Strategic Partner',
    hidden: true, // Hidden for now: delete this line to show it again
    logo: '/images/partners/shinegreen-energy-logo.jpg',
    width: 720,
    height: 641,
    url: 'https://www.shinegreenenergy.com',
  },
  {
    name: 'Continental Founders',
    type: 'Nonprofit Partner',
    logo: '/images/team/continental-founders-logo.jpg',
    width: 580,
    height: 470,
    url: 'https://www.continentalfounders.org',
  },
  {
    name: 'Eth-Tech Solutions',
    type: 'Technology Partner',
    logo: '/images/team/eth-tech-logo.jpg',
    width: 860,
    height: 290,
    url: 'https://www.ethtechsolutions.com',
  },
];

// Partner organization profiles, shown on the Strategic Partners page and in
// "Who we work with" on the Responsibility page. `url`, `location` and
// `profile` are optional. The İNFİNİTY PROJECT, JC Worldwide Connections and
// ShineGreen Energy texts are the profiles each company provided for
// publication. `profile.alliance` is one paragraph, or a list of paragraphs.
const allPartnerOrgs = [
  {
    name: 'İNFİNİTY PROJECT',
    type: 'Strategic Partner',
    location: 'Qatar',
    logo: '/images/partners/infinity-project-logo.jpg',
    logoSize: [640, 544],
    text: 'A Qatar-based company operating across gold, precious metals, construction, general contracting, international trade, and investment, with a strong operational presence through affiliated companies and strategic partnerships in Istanbul (Türkiye) and Kenya, giving it extensive reach across the Gulf, Türkiye, and East Africa.',
    focus: ['Gold & Metals', 'Construction', 'General Contracting', 'International Trade', 'Investment'],
    profile: {
      areas: [
        { title: 'Gold & Metals', text: 'Responsible sourcing, offtake, refining arrangements, precious metals trading, and the supply of gold mining and processing machinery.' },
        { title: 'Construction', text: 'Residential, commercial, industrial, and public infrastructure projects.' },
        { title: 'General Contracting', text: 'Design-and-build (EPC) delivery, project management, and procurement of materials and heavy equipment.' },
        { title: 'International Trade (Import & Export)', text: 'Cross-border trade in food products, industrial machinery, building materials, equipment, and commercial goods across the Gulf, Türkiye, and Africa.' },
        { title: 'Investment', text: 'Project, equity, and joint-venture investments.' },
      ],
      alliance: 'Through its strategic alliance with Alkebulan Global, İNFİNİTY PROJECT brings its contracting capacity, international trade channels, metals and gold-market access, machinery supply, and investment capital to projects that Alkebulan Global originates and structures across Africa. Both firms operate under the highest standards of responsible sourcing, verified counterparties, and full legal compliance in every jurisdiction.',
      leadership: 'Mr. Mesut Celik, Chief Executive Officer, and Mr. Abdulrahman A. A. Al-Baker, Co-Founder and Strategic Partner in Qatar, Turkey and Kenya.',
    },
  },
  {
    name: 'JC Worldwide Connections, LLC',
    type: 'Strategic Partner',
    location: 'Houston, Texas',
    logo: '/images/partners/jc-worldwide-logo.jpg',
    logoSize: [800, 209],
    url: 'https://www.jcworldwide.com',
    domain: 'jcworldwide.com',
    text: 'A United States business development and project delivery company that opens “corridors of opportunity” for companies expanding internationally, connecting clients with the right joint venture partners, buyers and sellers in fast-growing markets, and working on a success-based model.',
    focus: ['Market Access & Joint Ventures', 'Construction & Project Management', 'Energy Corridor', 'Growth Strategy & Branding', 'Corridors of Opportunity'],
    profile: {
      areas: [
        { title: 'International Market Access & Joint Ventures', text: 'A networking highway and cultural bridge that gives businesses accelerated international access, with a specialism in the Gulf Cooperation Council (GCC) countries and market entry through joint ventures with local partners.' },
        { title: 'Construction & Project Management', text: 'More than 30 years managing multimillion-dollar construction projects in the United States, Qatar, the UAE and Iraq, including residential, hotel, commercial and mixed-use developments.' },
        { title: 'Energy Corridor', text: 'Engineering and project management expertise in upstream oil and gas, and established relationships in the GCC, Asia and Russia that give buyers and sellers direct access to crude oil and refined petroleum products.' },
        { title: 'Business Growth Strategy & Branding', text: 'More than 20 years implementing business growth strategies and branding initiatives, supported by cultural diversity experience in over 15 countries.' },
        { title: 'Additional Corridors of Opportunity', text: 'Waste management, franchising, housing project placement, and Lean Six Sigma and continuous process improvement.' },
      ],
      alliance: 'Through its strategic alliance with Alkebulan Global, JC Worldwide Connections serves as Technology Infrastructure and Strategic Development Partner. It brings its technical feasibility, cost modelling, construction delivery and project management capability to data centre, vehicle manufacturing, housing, mining, renewable energy and technical training projects that Alkebulan Global originates and structures across Africa and the United States. Together, the two firms take projects from identification and government engagement through to construction, commissioning and handover, working to the same standards: verified counterparties, bankable project structures, and full legal compliance in every jurisdiction where they operate.',
      leadership: 'Mr. Eric Williams, Chief Executive Officer',
    },
  },
  {
    name: 'ShineGreen Energy Inc.',
    type: 'Strategic Partner',
    hidden: true, // Hidden for now: delete this line to show it again
    location: 'Orlando, Florida',
    logo: '/images/partners/shinegreen-energy-logo.jpg',
    logoSize: [720, 641],
    // Logo has its own dark background, so it fills the logo tile edge to edge
    logoFill: true,
    url: 'https://www.shinegreenenergy.com',
    domain: 'shinegreenenergy.com',
    text: 'A U.S.-headquartered solar technology and engineering, procurement, and construction (EPC) company that manufactures high-efficiency solar panels in the United States and delivers renewable energy, green manufacturing, and electric mobility projects for governments, utilities, and investors.',
    focus: ['Utility-Scale Solar EPC', 'Green Manufacturing', 'Electric Mobility', 'Government & Infrastructure', 'Integrated Renewables', 'Project Finance'],
    profile: {
      areas: [
        { title: 'Utility-Scale Solar EPC', text: 'Complete engineering, procurement, and construction of solar farms, from feasibility studies to commissioning and grid connection.' },
        { title: 'Green Technology Manufacturing', text: 'U.S. production of high-efficiency solar modules, including TOPCon and bifacial technologies, and the establishment of green technology manufacturing facilities in partner countries.' },
        { title: 'Electric Mobility', text: 'Electric buses and other electric vehicles, charging infrastructure, and assembly factories for these products.' },
        { title: 'Government and Infrastructure Projects', text: 'National solar programmes, public-private partnerships, and green industrial parks, delivered with ministries, energy agencies, and development banks.' },
        { title: 'Integrated Renewable Energy Solutions', text: 'Solar-plus-storage, hybrid and off-grid systems, and waste-to-energy.' },
        { title: 'Project Finance and Bankability', text: 'Structuring projects with international financing, government guarantees, and export credit agency support.' },
      ],
      alliance: [
        'ShineGreen Energy Inc. is based in Orlando, Florida. Its leadership team has partner experience in North America, Africa, Latin America, and the Middle East.',
        'Through its strategic alliance with Alkebulan Global, ShineGreen Energy brings its EPC capability, green technology manufacturing capacity, electric mobility solutions, and project-finance experience to energy, manufacturing, transport, infrastructure, and housing projects that Alkebulan Global originates and structures across Africa. Together, the two firms help African nations meet growing energy demand, achieve greater energy independence, and create local jobs, skills, and supply chains. Both firms work to the same standards: verified counterparties, bankable project structures, and full legal compliance in every jurisdiction where they operate.',
        'In Erongo, it is proposed as the green-energy and smart-city partner for the housing pipeline, the Alkebulan Shores smart village, and the Indigenous Communities Housing and Energy Initiative (Project 01); the electric mobility factory and battery plant (Projects 02 and 03); and solar power for community infrastructure (Project 07).',
      ],
      leadership: 'Mr. Jimy Mertune, Founder & Chief Executive Officer',
    },
  },
  {
    name: 'Continental Founders™',
    type: 'Nonprofit Partner',
    logo: '/images/team/continental-founders-logo.jpg',
    logoSize: [580, 470],
    url: 'https://www.continentalfounders.org',
    domain: 'continentalfounders.org',
    text: 'A nonprofit organization advancing entrepreneurship, leadership development, research, and economic empowerment across Africa and the global diaspora.',
    focus: ['Genesis: Early Stage Support', 'Ascend: Growth & Expansion', 'Horizon: Global Readiness & Investment', 'Research & Policy'],
  },
  {
    name: 'Eth-Tech Solutions',
    type: 'Technology Partner',
    logo: '/images/team/eth-tech-logo.jpg',
    logoSize: [860, 290],
    url: 'https://www.ethtechsolutions.com',
    domain: 'ethtechsolutions.com',
    text: 'Technology solutions, digital infrastructure, and innovation services supporting business, education, and development initiatives across global markets.',
    focus: ['Software & Web Development', 'Digital Platforms & Systems', 'IT Infrastructure & Support', 'Data & Technology Solutions'],
  },
];

export const contactEmail = 'info@alkebulan-global.com';
export const contactPhone = '+1 (212) 220-6778';
export const contactWhatsApp = '+1 (347) 233-0483';

// Social media profiles shown in the footer. Paste each full profile URL
// (e.g. 'https://www.linkedin.com/company/your-page'); an icon only becomes a
// link once its URL is filled in.
export const socialLinks = [
  { name: 'LinkedIn', icon: 'linkedin', url: '' },
  { name: 'X', icon: 'x', url: '' },
  { name: 'Facebook', icon: 'facebook', url: '' },
  { name: 'Instagram', icon: 'instagram', url: '' },
];

// Only partners not marked `hidden` appear on the site.
export const partners = allPartners.filter((p) => !p.hidden);
export const partnerOrgs = allPartnerOrgs.filter((org) => !org.hidden);
