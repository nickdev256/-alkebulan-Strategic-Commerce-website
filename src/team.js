// The people shown on About → Our Team and in the organizational chart.
// Each person is written once here. `remit` lists their main areas of work;
// add a `bio` to show it in their profile pop-up: one paragraph in quotes, or a
// list of lines in square brackets [ '...', '...' ]. Lines run together as one
// paragraph; put an empty line '' where a new paragraph should start.

export const ceo = {
  name: 'Ambassador Dr. Karen L. Booker',
  role: 'Founder & Chief Executive Officer',
  org: 'Alkebulan Global LLC',
  photo: '/images/team/karen-booker.jpg',
  // Her social media profiles, shown under her bio on the Our Team page.
  // Links copied from her Continental Founders profile (she has no X account listed).
  social: [
    { name: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/in/dr-karen-l-booker-cit-ccc/' },
    { name: 'Facebook', icon: 'facebook', url: 'https://www.facebook.com/klynn1156' },
    { name: 'Instagram', icon: 'instagram', url: 'https://www.instagram.com/klynn1156/' },
  ],
  remit: [
    'Alkebulan Global LLC',
    'Continental Founders',
    'Strategic Leadership & Global Partnerships',
    'International Advisory & Project Development',
  ],
};

export const advisors = [
  {
    name: 'Christian Anako',
    role: 'Chief Operation Officer',
    org: 'Alkebulan Global LLC',
    photo: '/images/team/christian-anako.jpg',
    // Company inbox until this person's own address is added.
    email: 'info@alkebulan-global.com',
    remit: ['International Strategy', 'Global Partnerships', 'Project Development', 'Advisory Coordination'],
  },
  
  {
    name: 'Dr. Camilo Keshavji',
    role: 'General Counsel & Executive Board Member',
    org: 'Alkebulan Global LLC',
    photo: '/images/team/camilo-keshavji.jpg',
    // Company inbox until this person's own address is added.
    email: 'info@alkebulan-global.com',
    remit: [
      'Corporate & Commercial Law',
      'Energy & Infrastructure',
      'Public-Private Partnerships',
      'Procurement',
      'Administrative Law',
      'Arbitration & Dispute Resolution',
    ],
    bio: [
      'Dr. Camilo Keshavji is a Mozambican lawyer with over 19 years of experience in corporate, commercial, administrative and private and procurement law. He is admitted to the Mozambican Bar and is a certified arbitrator and member of the Centro de Arbitragem, Conciliação e Mediação (CACM).',
      '',
      'His practice focuses on structuring and protecting cross-border investment and commercial transactions, with particular emphasis on energy and infrastructure projects, public-private partnerships, procurement, joint ventures and strategic alliance agreements. He advises investors and partners on regulatory compliance, contract negotiation and dispute resolution.',
      '',
      'At Alkebulan Global, he serves as General Counsel and Executive Board Member, leading the legal review of the company’s partnership agreements and transactions in Mozambique and the wider Southern African region.',
      '',
      'Attorney-at-Law, admitted to the Mozambican Bar | Arbitrator (CACM). Jurisdiction: Mozambique, with cross-border work across Southern Africa.',
    ],
  },

  {
    name: 'Jackline Namusisi',
    role: 'Global Executive Assistant & Diplomatic Procurement Advisor',
    org: 'Alkebulan Global LLC',
    photo: '/images/team/jackline-namusisi.jpg',
    // Company inbox until this person's own address is added.
    email: 'info@alkebulan-global.com',
    remit: [
      'Executive Representation',
      'Documentation Support',
      'Technology Coordination',
      'Marketing Advisory',
      'Cross-Organizational Liaison',
    ],
  },
];

// Nonprofit partner leadership (Continental Founders). Bios are from the
// Continental Founders website.
export const cfLeads = [
  {
    name: 'Sharneise Allen',
    role: 'Vice Chair, Operations',
    org: 'Continental Founders',
    photo: '/images/team/sharneise-allen.jpg',
    // Company inbox until this person's own address is added.
    email: 'info@alkebulan-global.com',
    bio: 'Sharneise Allen is an education leader, entrepreneur, and youth development strategist with extensive experience designing transformational programs for students, educators, athletes, and communities. She works across entrepreneurship, financial literacy, leadership, SEL, workforce readiness, and sports-based mentorship.',
  },
  {
    name: 'Dr. Zaneta Brown-Ingles',
    role: 'Vice Chair, Strategic Relations',
    org: 'Continental Founders',
    photo: '/images/team/zaneta-brown-ingles.jpg',
    // Company inbox until this person's own address is added.
    email: 'info@alkebulan-global.com',
    bio: 'Dr. Zaneta Brown-Ingles, Ed.D., is an educational leader, author, consultant, strategist, and advocate with more than 20 years of experience in K–12 education, literacy, leadership development, and strategic partnerships.',
  },
];

// Technology partner leadership (Eth-Tech Solutions).
export const techLeads = [
  {
    name: 'Dave Kwagala',
    role: 'Co-Founder & Chief Executive Officer',
    org: 'Eth-Tech Solutions',
    photo: '/images/team/dave-kwagala.jpg',
    // Email address for the envelope icon on the Our Team card (e.g. 'name@example.com').
    email: 'kwagaladave23@gmail.com',
    bio: [
      'Dave is a Co-Founder and CEO of Eth-Tech Solutions, where he leads strategy and oversees staffing,',
      'project management, business development, marketing, and operations. Having worked with government agencies,',
      'utilities, nonprofits, and private-sector organizations, he is building Eth-Tech into a trusted technology partner',
      'known for operational excellence, effective project delivery, and digital solutions that deliver meaningful results.',
      '',
      'For Alkebulan Global, Dave led the front-end development of the website, designing and building the pages,',
      'layout, and interactive features that visitors see and use on every screen size.',
    ],
    remitTitle: 'For Alkebulan Global',
    remit: [
      'Front-End Development',
      'Website Design & User Experience',
      'Responsive & Interactive Features',
      'Technology Coordination',
    ],
  },
  {
    name: 'Nicholas Ssentongo',
    role: 'Founder & Chief Executive Officer',
    org: 'Eth-Tech Solutions',
    photo: '/images/team/nicholas-ssentongo.jpg',
    // Email address for the envelope icon on the Our Team card (e.g. 'name@example.com').
    // Company inbox until this person's own address is added.
    email: 'info@alkebulan-global.com',
    bio: [
      "Nicholas Ssentongo is the Founder and Chief Executive Officer of Eth-Tech Solutions, where he leads the company's vision,",
      'technology strategy and delivery of innovative digital solutions. With a strong background in software engineering, web development',
      'and digital innovation, Nicholas is passionate about using technology to solve real-world challenges and create opportunities for',
      'businesses and institutions. He provides strategic direction across software development, digital platforms and technology-driven',
      'projects, working to transform ideas into practical, secure and scalable solutions. Through Eth-Tech Solutions, he is committed to',
      'helping businesses, schools, nonprofits and organisations embrace technology, improve efficiency and grow in an increasingly digital world.',
      'His leadership is guided by a commitment to innovation, excellence and building technology that creates meaningful impact.',
      '',
      'For Alkebulan Global, Nicholas led the back-end development of the website, building the systems behind it',
      'that handle forms, data, integrations, hosting, and security.',
    ],
    remitTitle: 'For Alkebulan Global',
    remit: [
      'Back-End Development',
      'Forms, Data & Integrations',
      'Hosting & Deployment',
      'Website Security & Maintenance',
    ],
  },
];
