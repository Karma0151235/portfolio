import { experience, site, work } from '@/content'
import type { Story } from '@/content'

// a plain map of the site for AI assistants and screening tools (the llms.txt convention); built with the site
export const dynamic = 'force-static'

const line = (s: Story) => `- [${s.title}, ${s.org.split(' · ')[0]}](${site.url}/${s.kind}/${s.slug}): ${s.lede.text} ${s.lede.highlight}`

export function GET() {
  const body = [
    `# ${site.name}`,
    '',
    '> From the business case to the build. Strategy, product and AI, based in Kuala Lumpur. I turn a business problem into a working product, and measure what it changed.',
    '',
    `The site is drawn as a 3D building, one room per section. Every page below is also plain HTML. The full résumé as plain text: ${site.url}/resume.txt`,
    '',
    '## Experience',
    ...experience.map(line),
    '',
    '## Projects',
    ...work.map(line),
    '',
    '## More',
    `- [Résumé](${site.url}/resume): education, experience, competitions and skills on one sheet`,
    `- [Education](${site.url}/education): computer science, theology and statistics`,
    `- [Treasury](${site.url}/treasury): hackathons, case competitions and selections`,
    `- [Contact](${site.url}/contact): email, LinkedIn, GitHub and Kattis`,
    `- [LinkedIn](${site.links.linkedin})`,
    `- [GitHub](${site.links.github})`,
  ]
  return new Response(body.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
