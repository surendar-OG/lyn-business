export const SHOW_DIGITAL_HR = true;

export const site = {
  name: 'LYN Business',
  legalName: 'LYN Business',
  tagline: 'Global Platform to connect Manpower resources and Digital Marketing to your Business',
  description:
    'Manpower consultancy in Chennai. Permanent, temporary, campus and executive hiring, HR training and digital marketing for businesses across India.',
  url: 'https://www.lynbusiness.com',
  address: {
    street: 'No. 2/13, First Floor, Mount Poonamalee Road, Moonlight, Ramapuram',
    locality: 'Chennai',
    region: 'Tamil Nadu',
    postalCode: '600089',
    country: 'IN',
    landmark: 'Next to the Indian Oil petrol station, opposite TSR Gokul Santol, near DLF IT Park.',
    map: 'https://www.google.com/maps/search/?api=1&query=LYN+Business+Ramapuram+Chennai',
  },
  phones: ['+91 98848 25191', '+91 90926 28262'],
  emails: {
    general: 'hr@lynbusiness.com',
    business: 'naren@lynbusiness.com',
  },
  hours: 'Monday to Friday, 9:00 am to 6:00 pm. Saturday and Sunday closed.',
  socials: [
    { label: 'Facebook', href: 'https://www.facebook.com/lynbusiness' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/lyn-business' },
    { label: 'YouTube', href: 'https://www.youtube.com/channel/UCiPuDtgjMEWyTxmgkACEe6w' },
  ],
  resumeUrl: 'https://www.lynbusiness.com/post_your_resume',
  jobUrl: 'https://www.lynbusiness.com/post_your_job',
} as const;

export const nav = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about/' },
  { label: 'Recruitment', href: '/recruitment-services/' },
  { label: 'Openings', href: '/current-openings/' },
  { label: 'Contact', href: '/contact/' },
];

export const hero = {
  badge: 'Manpower consultancy · Chennai',
  lines: [
    { pre: 'Hire the people', em: '', post: '' },
    { pre: 'who ', em: 'move', post: ' you.' },
  ],
  sub: 'Eleven years connecting skilled people with businesses across India. Recruitment, training and digital growth, from one team in Ramapuram.',
  primary: { label: 'Hire talent', href: '/contact/#enquiry' },
  secondary: { label: 'Find a role', href: '/current-openings/' },
  ring: 'MANPOWER CONSULTANCY · CHENNAI · ELEVEN YEARS · ',
};

export const paths = [
  {
    id: 'employers',
    kicker: 'For employers',
    lines: ['You need', 'the right', 'person.', 'Not a pile', 'of résumés.'],
    title: 'You need the right person. Not a pile of résumés.',
    body: 'Send one brief. We come back with a shortlist that fits the role, the team and the timeline — and the reasoning behind it.',
    cta: { label: 'Start a hiring brief', href: '/contact/#enquiry' },
    secondary: { label: 'See recruitment services', href: '/recruitment-services/' },
    tone: 'lilac',
  },
  {
    id: 'candidates',
    kicker: 'For job seekers',
    lines: ['You want', 'work that', 'fits. And', 'someone who', 'calls back.'],
    title: 'You want work that fits. And someone who calls back.',
    body: 'Send your résumé once. We match it to live roles and tell you where you stand, in plain language.',
    cta: { label: 'Post your résumé', href: 'https://www.lynbusiness.com/post_your_resume', external: true },
    secondary: { label: 'See current openings', href: '/current-openings/' },
    tone: 'verm',
  },
];

export const services = [
  {
    id: 'recruitment',
    title: 'Recruitment',
    benefit: 'Permanent, temporary and volume hiring, run by people who read the brief first.',
    items: [
      'Permanent staffing',
      'Temporary staffing',
      'Walk-in interviews',
      'Campus recruitment & job fairs',
      'Sales-force recruitment',
      'Onsite recruitment',
      'Executive search',
      'RPO — human resource',
    ],
    href: '/recruitment-services/',
    cta: 'See recruitment services',
    tone: 'ink',
    span: 'wide',
  },
  {
    id: 'apac',
    title: 'APAC recruitment',
    benefit: 'Recruitment support for teams hiring across the Asia-Pacific region.',
    items: [],
    href: '/recruitment-services/#apac',
    cta: 'See APAC support',
    tone: 'mint',
    span: 'small',
  },
  {
    id: 'training',
    title: 'Training & placement',
    benefit: 'IT and HR training with placement support, from manpower planning to executive HRM.',
    items: ['IT training & placement', 'HR training & placement', 'Ten practical HR modules'],
    href: '/hr-placement/',
    cta: 'See training programmes',
    tone: 'paper',
    span: 'small',
  },
  {
    id: 'growth',
    title: 'Growth',
    benefit: 'Business consulting and digital marketing that make the business easier to find.',
    items: ['Business consulting', 'SEO, SEM and social', 'Email and inbound marketing'],
    href: '/digital-marketing/',
    cta: 'See digital marketing',
    tone: 'lilac',
    span: 'wide',
  },
];

export const process = {
  employers: {
    kicker: 'For employers',
    title: 'A shortlist you can defend.',
    steps: [
      {
        n: '01',
        title: 'Send the brief',
        body: 'The role, the team, the timeline and the two or three things a hire must get right. One call is enough to start.',
      },
      {
        n: '02',
        title: 'We search and screen',
        body: 'Our own methodology: understand the client’s objective and the candidate’s job needs, then test both against the brief.',
      },
      {
        n: '03',
        title: 'You meet the shortlist',
        body: 'A small set of people who fit, each with a clear reason for being there. You decide; we keep the process moving.',
      },
    ],
  },
  candidates: {
    kicker: 'For job seekers',
    title: 'A process that tells you where you stand.',
    steps: [
      {
        n: '01',
        title: 'Send your résumé',
        body: 'One form, any role. Tell us the work you want next and the work you will not take.',
      },
      {
        n: '02',
        title: 'Talk to a consultant',
        body: 'A short conversation about your experience, your notice period and what a good move looks like.',
      },
      {
        n: '03',
        title: 'Meet the shortlist',
        body: 'When a role fits, we brief you properly before the client meeting — and tell you what happened after.',
      },
    ],
  },
};

export const commitments = [
  'A diverse mix of talented people, across education levels and skills.',
  'A positive difference to your staffing needs.',
  'An uncomplicated hiring method that keeps quality manpower in equilibrium.',
  'Balanced expectations — of the employer and the candidate.',
];

export const stats = {
  years: 11,
  label: 'years of service experience across corporates, SMEs, SSIs and startups.',
  reach: 'Clients across India, with recruitment reach into APAC.',
  base: 'Ramapuram, Chennai.',
};

export const coverage = {
  title: 'A Chennai base. Work that travels.',
  body: 'Corporates, SMEs, SSIs and startups. The office is in Ramapuram; the hiring runs across India and into the Asia-Pacific region.',
  labels: ['Chennai', 'India', 'APAC'],
};

export const news = {
  date: '12 April 2026',
  title: 'We are moving from Nungambakkam to Ramapuram.',
  body: 'The office is now in Ramapuram, next to the Indian Oil petrol station and opposite TSR Gokul Santol, near DLF IT Park. Phone numbers and email addresses stay the same.',
  cta: { label: 'Find the new office', href: '/contact/' },
};

export const faq = [
  {
    q: 'Where is the office?',
    a: 'No. 2/13, First Floor, Mount Poonamalee Road, Moonlight, Ramapuram, Chennai 600089. Next to the Indian Oil petrol station, opposite TSR Gokul Santol, near DLF IT Park.',
  },
  {
    q: 'When can I call?',
    a: 'Monday to Friday, 9:00 am to 6:00 pm. The office is closed on Saturday and Sunday. Call +91 98848 25191 or +91 90926 28262.',
  },
  {
    q: 'How do I apply for a role?',
    a: 'Send your résumé through the Post Your Résumé form, or email hr@lynbusiness.com. There are no openings listed today; new roles are added as clients brief us.',
  },
  {
    q: 'Do you charge candidates a fee?',
    a: null, // [Add: candidate fee policy]
  },
  {
    q: 'How long does a hire take?',
    a: null, // [Add: typical timelines by role type]
  },
];

export const enquiry = {
  title: 'Tell us what you need.',
  body: 'A role to fill, a résumé to place, or a business to grow. We reply on working days.',
  fields: {
    name: 'Name',
    email: 'Email',
    phone: 'Phone',
    message: 'Message',
  },
  consent: 'I request and authorise LYN Business to contact me about this enquiry.',
  submit: 'Send enquiry',
};

export const testimonials: { quote: string; name: string; role: string }[] = [];

export const servicesNote = {
  discrepancy:
    'The live site and the previous build list slightly different recruitment services. This build shows the union of both lists.',
};
