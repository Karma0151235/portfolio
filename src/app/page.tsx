import { Home } from '@/home/Home'
import { buildIndex } from '@/verger/search'

export default function Page() {
  // the verger's index is built here, on the server, so the plan's script carries only the words it searches
  return <Home verger={buildIndex()} />
}
