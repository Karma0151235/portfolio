export const site = {
  /** where the site lives: metadata, sitemap and robots all build links from this */
  url: 'https://stephen-tee.vercel.app',
  name: 'Stephen Tee',
  headline: 'From the business case to the build.',
  sub: 'Strategy, product and AI · Kuala Lumpur',
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? 'stephentee88@gmail.com',
  /** null until the user confirms publishing the PDF (it carries contact details) */
  resume: '/stephen-tee-resume.pdf' as string | null,
  links: {
    linkedin: 'https://www.linkedin.com/in/stephen-tee-9297182a0/',
    github: 'https://github.com/Karma0151235',
    kattis: 'https://open.kattis.com/users/stephen-tee-wei-xin',
  },
} as const
