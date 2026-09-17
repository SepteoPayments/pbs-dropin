import { usePbsDropinFlow } from '../hooks/usePbsDropinFlow'
import { getPbsMessages } from '../i18n/messages'
import type { PbsDropinProps } from '../types'
import { AdyenDropinMount } from './AdyenDropinMount'

export function PbsDropin(props: PbsDropinProps) {
	const flow = usePbsDropinFlow(props)
	const messages = getPbsMessages(flow.locale)
	const className = ['pbs-dropin', props.className].filter(Boolean).join(' ')

	return (
		<div className={className} data-testid='pbs-dropin'>
			<div className='pbs-dropin__shell' data-testid='pbs-dropin-shell'>
				{flow.status === 'submitting' && (
					<div className='pbs-dropin__status' data-testid='pbs-dropin-submitting'>
						{messages.creatingSession}
					</div>
				)}

				{flow.submitError && (
					<div className='pbs-dropin__banner pbs-dropin__banner--error' role='alert'>
						{flow.submitError}
					</div>
				)}

				{flow.session && (
					<AdyenDropinMount
						session={flow.session}
						clientKey={flow.resolvedAdyenClientKey}
						environment={flow.adyenEnvironment}
						locale={flow.locale}
						countryCode={flow.shopperCountryCode}
						translations={props.adyenTranslations}
						messages={messages}
						onPaymentCompleted={props.onPaymentCompleted}
						onError={error => {
							props.onPaymentFailed?.({ error: error.message })
							props.onError?.(error)
						}}
					/>
				)}
			</div>
		</div>
	)
}
