import type { PaymentProvider } from '../types'
import { FieldLabel } from './FieldLabel'

interface ProviderSelectProps {
	value: PaymentProvider
	label: string
	required?: boolean
	error?: string
}

export function ProviderSelect({
	value,
	label,
	required,
	error,
}: ProviderSelectProps) {
	return (
		<div className='pbs-dropin__field pbs-dropin__field--locked'>
			<FieldLabel htmlFor='pbs-provider' required={required}>
				{label}
			</FieldLabel>
			<select
				id='pbs-provider'
				className='pbs-dropin__select'
				value={value}
				disabled
				aria-required={required}
			>
				<option value='adyen'>Adyen</option>
				<option value='stripe'>Stripe</option>
			</select>
			{error && <span className='pbs-dropin__error'>{error}</span>}
		</div>
	)
}
