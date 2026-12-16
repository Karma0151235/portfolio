import type { Award } from './types'

export const recognition: Award[] = [
  { slug: 'sea-openai', kind: 'Hackathon', place: 'Top 10%', rank: 'Top 10', title: 'Sea × OpenAI Codex Regional Hackathon', detail: 'Top 10 of 250+ teams', date: 'Nov 2026', logos: ['sea', 'openai'],
    blurb: 'A regional build sprint run by Sea with OpenAI. We finished in the top ten of more than 250 teams.' },
  { slug: 'figma', kind: 'Hackathon', place: 'Podium', rank: 'Top 3', title: 'Figma Make-a-thon Kuala Lumpur', detail: 'Top 3, and 2× Sponsors\' Choice', date: 'Oct 2026', logos: ['figma', 'mst', 'airfoil'],
    blurb: 'We designed the onboarding, tutorial and location-finder flows for MST Golf Arena: top three overall, and picked by two sponsors, MST Golf Arena and Airfoil Studio.', story: '/projects/mst' },
  { slug: 'accenture', kind: 'Case competition', place: 'Podium', rank: '2nd Runner-Up', title: 'Accenture Workshop & Case Day', detail: '2nd Runner-Up', date: 'Oct 2026', logos: ['accenture'],
    blurb: 'A case day for 35 students selected on a CGPA of 3.70 or higher. Our team placed third.' },
  { slug: 'oliver-wyman', kind: 'Selective programme', place: 'Selected', rank: 'Selected', title: 'Oliver Wyman Ace the Case', detail: 'Selected participant, 30 of 300+ applicants', date: 'Aug 2026', logos: ['oliverwyman'],
    blurb: 'One of 30 participants chosen from more than 300 applicants for Oliver Wyman\'s case programme.' },
  { slug: 'talentbank', kind: 'Hackathon', place: 'Top 10%', rank: 'Top 8%', title: 'Talentbank Tech Hackathon', detail: 'Top 8% of 1,000+ teams', date: 'Jun – Aug 2026', logos: ['talentbank'],
    blurb: 'A three-month hackathon across 27 countries. We reached the top 80 of more than 1,000 teams.' },
  { slug: 'hacklab', kind: 'Hackathon', place: 'Podium', rank: '3rd place', title: 'AmBank Group HackLab 2.0', detail: '3rd place, 3 of 18 teams', date: 'Feb 2026', logos: ['ambank', 'huawei', 'microsoft'],
    blurb: 'We built FinIntel, a multi-agent market-intelligence system, and presented it to AmBank\'s Group CFTO and leaders from Microsoft and Huawei Malaysia.', story: '/projects/finintel' },
]
