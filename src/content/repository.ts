import type { Essay, RepoItem } from './types'

const GH = 'https://github.com/Karma0151235/'

const essays: Essay[] = [
  {
    slug: 'christianity-and-science', title: '“Christianity is incompatible with science”: discuss',
    dek: 'Takes the claim literally and falsifies it with one consistent framework, tests the Resurrection with a truth table, and argues the two are not merely compatible but complementary.',
    date: 'Apr 2026', course: 'Apologetics in Contemporary Culture', pages: 23, pdf: '/essays/christianity-and-science.pdf',
  },
  {
    slug: 'creation-ex-nihilo', title: 'What creation out of nothing tells us about God',
    dek: 'Sets creatio ex nihilo against emanation and creation from eternal matter, draws out what it says about God’s transcendence, immanence, sovereignty and goodness, and turns it into one lesson for a local church.',
    date: 'Jan 2025', course: 'Systematic and Doctrinal Theology', pages: 13, pdf: '/essays/creation-ex-nihilo.pdf',
  },
]

const products: RepoItem[] = [
  { slug: 'protect-night-city', title: 'Protect Night City', year: '2025', tags: ['Scratch', 'Game'], blurb: 'An arcade shooter built in Scratch for CS50 Week 0. Playable right here.', repo: GH + 'CS50-Week-0-Scratch-Protect-Night-City', link: 'https://scratch.mit.edu/projects/1214415053', embed: 'https://scratch.mit.edu/projects/1214415053/embed' },
  { slug: 'hcam-neumf', title: 'HCAM-NeuMF', year: '2025', tags: ['Recommender', 'Final year project'], blurb: 'A context-aware recommender benchmarked against MF and NeuMF on the Yelp dataset.', repo: GH + 'mf-neumf-hcam_yelp_dataset_CARS' },
  { slug: 'tiktok-shop', title: 'TikTok Shop case challenge', year: '2026', tags: ['Strategy', 'Case competition'], blurb: 'Submission for the TikTok Shop Southeast Asia Regional Case Challenge.', repo: GH + 'TikTokShop_CaseComp', repoPrivate: true },
  { slug: 'budget-2027', title: 'Malaysia–Thailand Budget 2027', year: '2026', tags: ['Policy', 'Analysis'], blurb: 'A comparative analysis of the Malaysian and Thai 2027 budgets.', repo: GH + 'malaysia-thailand-budget-2027' },
  { slug: 'mom-automation', title: 'Minutes-of-meeting automation', year: '2026', tags: ['AI', 'PoC'], blurb: 'Proof of concept for an automated minutes-of-meeting pipeline.', repo: GH + 'MoM_Automation' },
  { slug: 'dietary-patterns', title: 'Dietary patterns analysis', year: '2026', tags: ['Statistics'], blurb: 'Data analysis for a statistical consultancy course.', repo: GH + 'Dietary-Patterns_Analysis' },
  { slug: 'smart-recipe', title: 'Smart Recipe Analyzer', year: '2026', tags: ['Python'], blurb: 'Analyses recipes and their ingredients.', repo: GH + 'Smart_Recipe_Analyzer' },
  { slug: 'news-classifier', title: 'News classifier (ANN)', year: '2025', tags: ['Neural networks'], blurb: 'An artificial neural network that classifies news articles, for Computational Intelligence.', repo: GH + 'News-Classifier-ANN-Project' },
  { slug: 'basic-income', title: 'Mean basic income prediction', year: '2025', tags: ['Machine learning'], blurb: 'Comparing several algorithms on a regression task.', repo: GH + 'Prediction-Task-for-Mean-Basic-Income' },
  { slug: 'ga-scheduler', title: 'GA scheduler', year: '2025', tags: ['Genetic algorithms'], blurb: 'Scheduling with a genetic algorithm.', repo: GH + 'GA_scheduler', repoPrivate: true },
  { slug: 'fuzzy-irrigation', title: 'Fuzzy irrigation', year: '2024', tags: ['Fuzzy logic'], blurb: 'A fuzzy-logic irrigation system that sets water from soil humidity and temperature.', repo: GH + 'Fuzzy-System-for-Crop-Distribution' },
  { slug: 'student-performance', title: 'Student performance model', year: '2024', tags: ['Machine learning'], blurb: 'Predicting student grades with preprocessing, model training and tuning.', repo: GH + 'Student-Performance-Prediction-Model' },
  { slug: 'snake-scala', title: 'Snake in Scala', year: '2024', tags: ['Scala', 'Game'], blurb: 'A full Snake game in ScalaFX with collision detection, scoring and rising difficulty.', repo: GH + 'Snake-Game-Scala' },
  { slug: 'kattis', title: 'Kattis solutions', year: 'ongoing', tags: ['C++', 'Competitive programming'], blurb: 'Solutions to Kattis problems.', repo: GH + 'KattisProblems', link: 'https://open.kattis.com/users/stephen-tee-wei-xin' },
  { slug: 'libft', title: '42: Libft, ft_printf, get_next_line', year: '2025', tags: ['C', '42'], blurb: 'Re-implementing the C standard library, printf and buffered line reading from scratch.', repo: GH + 'Cursus42_Libft' },
]

export const repository = { essays, products }
