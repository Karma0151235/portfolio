import type { Stratum } from './types'

/** Ordered bottom (deepest, earliest) to top. */
export const education: Stratum[] = [
  {
    id: 'lancaster',
    school: 'Lancaster University & Sunway University',
    credential: 'BSc (Hons) Computer Science',
    dates: 'Aug 2022 – Aug 2025',
    thickness: 1.2,
    logo: ['lancaster', 'sunway'],
    points: ['First Class Honours, CGPA 3.71', 'Dean\'s List, every eligible semester', 'RM48k in academic merit scholarships'],
  },
  {
    id: 'stpauls',
    school: 'St. Paul\'s Theological College',
    credential: 'BA Theology, Ministry & Mission',
    dates: 'Aug 2023 – Aug 2026',
    thickness: 1.0,
    logo: ['sptc'],
    points: [
      'A three-year leadership formation track',
      'Debated ethical strategy and corporate governance with corporate, civic and clerical leaders, including Dato\' Sri Idris Jala, BCG-SEA\'s Head of Alumni and an ex-Khazanah VP',
      'Trained me to argue a position and defend it on ethical grounds',
    ],
  },
  {
    id: 'ecole42',
    school: '42 Malaysia (École 42)',
    credential: 'Student, 1% admission rate',
    dates: 'Oct 2025 – Sep 2026',
    thickness: 0.45,
    logo: ['42'],
    points: ['Peer-to-peer C and systems curriculum: Libft, ft_printf, get_next_line, Born2BeRoot'],
  },
  {
    id: 'um',
    school: 'University of Malaya',
    credential: 'Master of Applied Statistics',
    dates: 'Oct 2026 – Jul 2028 (exp.)',
    thickness: 0.8,
    logo: ['um'],
    points: ['Transferred from the MSc in Statistics after the first semester (GPA 3.85)'],
  },
]
