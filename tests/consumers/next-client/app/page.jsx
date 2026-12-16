import { Checkout } from './checkout'
import fixture from '../session-fixture.json'

export default function Page() {
	return <Checkout session={fixture} />
}
