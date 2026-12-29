// The Data Privacy Act (RA 10173) notice: shown before a student's first
// use of the portal (PrivacyConsentPage) and always readable at /privacy.
// Keep it true: when what's collected, why, or who sees it changes, edit
// the text and change the version here AND in the backend
// (data/privacyNotice.js), so every student is asked to agree again.

export const PRIVACY_NOTICE_VERSION = '2026-12-29';
export const PRIVACY_NOTICE_DATE = 'December 29, 2026';

export const DPO_EMAIL = 'dpo@dlsud.edu.ph';
export const UNIVERSITY_PRIVACY_URL = 'https://www.dlsud.edu.ph/privacy-policy';

export interface NoticeSection {
  title: string;
  text?: string;
  points?: string[];
}

export const PRIVACY_NOTICE: NoticeSection[] = [
  {
    title: 'What we collect',
    points: [
      'From your DLSU-D Microsoft account: your name, school email and profile photo.',
      'Your profile: student number, program, year level, section, GPA, birth details, nationality, civil status, address and contact numbers.',
      'Your family: your parents’ or guardian’s names and contact numbers. Some applications, like the SFAG, also ask about siblings, income, assets and expenses.',
      'What you submit and do here: applications and their documents, renewals, duty hours and evaluations, and your messages with the offices.',
    ],
  },
  {
    title: 'Why we collect it',
    points: [
      'To check which scholarships you can apply for, and to evaluate your applications and renewals.',
      'To manage your scholarship, including your duty hours.',
      'To contact you about your applications, your scholarship and announcements.',
      'To prepare the scholarship reports the University needs.',
    ],
  },
  {
    title: 'Who can see it',
    points: [
      'The Admissions and Scholarship Office (AdSO).',
      'The office that handles a scholarship you apply for or hold.',
      'If you render duty, the head of your assigned office sees your duty hours and evaluations.',
      'The companies that run the system for us: Clerk (sign-in), MongoDB Atlas (database), Microsoft Azure (files and email), Render and Vercel (hosting), and Sentry (error reports, with emails and student numbers removed). Their servers may be outside the Philippines.',
    ],
    text: 'We don’t sell your information or use it for advertising.',
  },
  {
    title: 'How we protect it',
    text: 'You sign in with your school account. Connections are encrypted, uploaded files are kept in private storage, and each office account only opens what its role allows.',
  },
  {
    title: 'How long we keep it',
    text: 'For as long as it’s needed for the purposes above, following the University’s privacy policy. Records the AdSO deletes stay restorable for 30 days, then are permanently removed.',
  },
  {
    title: 'Your rights',
    text: 'Under the Data Privacy Act of 2012 (RA 10173), you can:',
    points: [
      'ask what information we have about you, and get a copy',
      'have wrong information corrected (most of it you can edit in your Profile)',
      'object to its use, withdraw your consent, or ask us to delete it. We may then be unable to process your applications or continue your scholarship here.',
      'file a complaint with the National Privacy Commission',
    ],
  },
  {
    title: 'If you’re under 18, and about your family',
    text: 'If you’re under 18, read this with your parent or guardian and continue only if they agree. Tell the family members whose details you give us that you’re sharing them, and why.',
  },
];
