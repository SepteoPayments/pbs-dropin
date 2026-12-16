import { PbsDropin } from 'pbs-dropin'
import 'pbs-dropin/styles'
import fixture from '../session-fixture.json'

// Server Component : c'est ce qu'un intégrateur Next.js écrit en premier.
export default function Page() {
	return <PbsDropin session={fixture} locale='fr-FR' />
}
