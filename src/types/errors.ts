import type { PbsErrorCode } from './enums'

export interface PbsDropinError {
	code: PbsErrorCode
	message: string
}

export function createPbsError(code: PbsErrorCode, message: string): PbsDropinError {
	return { code, message }
}
