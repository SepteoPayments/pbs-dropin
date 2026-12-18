/**
 * Creates a sandbox public session and writes a playground-ready JSON file.
 * Secrets stay in septeo-payment-testing/.env — never printed.
 *
 * Usage (from pbs-dropin):
 *   node scripts/fetch-sandbox-session.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { createPrivateKey, createSign, randomUUID } from 'crypto'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(__dirname, '..')
const testingEnv = join(repoRoot, '../septeo-payment-testing/.env')
const outPath = join(repoRoot, 'dev/sandbox-session.json')

const SANDBOX_GATEWAY = 'https://septeo-payments-public-api-sandbox.septeo.fr'
const SANDBOX_AUDIENCE = 'septeo-payments-sandbox-public-api'

function loadEnv(path) {
	const text = readFileSync(path, 'utf8')
	for (const line of text.split('\n')) {
		const trimmed = line.trim()
		if (!trimmed || trimmed.startsWith('#')) continue
		const i = trimmed.indexOf('=')
		if (i <= 0) continue
		const key = trimmed.slice(0, i)
		let val = trimmed.slice(i + 1)
		if (
			(val.startsWith('"') && val.endsWith('"')) ||
			(val.startsWith("'") && val.endsWith("'"))
		) {
			val = val.slice(1, -1)
		}
		if (!(key in process.env)) process.env[key] = val
	}
}

function normalizePem(raw) {
	const trimmed = raw.trim().replace(/\\n/g, '\n')
	if (trimmed.includes('-----BEGIN ')) return trimmed
	return `-----BEGIN PRIVATE KEY-----\n${trimmed}\n-----END PRIVATE KEY-----`
}

function b64urlJson(obj) {
	return Buffer.from(JSON.stringify(obj)).toString('base64url')
}

function signClientAssertion({ clientId, tokenUrl, kid, privatePem }) {
	const now = Math.floor(Date.now() / 1000)
	const header = { alg: 'RS256', typ: 'JWT', kid }
	const payload = {
		iss: clientId,
		sub: clientId,
		aud: tokenUrl,
		jti: randomUUID(),
		iat: now,
		exp: now + 300,
	}
	const data = `${b64urlJson(header)}.${b64urlJson(payload)}`
	const signer = createSign('RSA-SHA256')
	signer.update(data)
	signer.end()
	const sig = signer.sign(createPrivateKey(normalizePem(privatePem))).toString('base64url')
	return `${data}.${sig}`
}

loadEnv(testingEnv)

const clientId = process.env.PUBLIC_API_HYDRA_CLIENT_ID
const kid = process.env.PUBLIC_API_HYDRA_KID
const privatePem = process.env.PUBLIC_API_HYDRA_PRIVATE_PEM
const scope = process.env.PUBLIC_API_HYDRA_SCOPE || 'openid'
const storeId = process.env.PUBLIC_API_PUBLIC_STORE_ID
const gateway = SANDBOX_GATEWAY
const audience = SANDBOX_AUDIENCE
const tokenUrl = `${gateway}/oauth2/token`

if (!clientId || !kid || !privatePem || !storeId) {
	console.error('Missing PUBLIC_API_HYDRA_* or PUBLIC_API_PUBLIC_STORE_ID in testing .env')
	process.exit(1)
}

const assertion = signClientAssertion({ clientId, tokenUrl, kid, privatePem })
const tokenRes = await fetch(tokenUrl, {
	method: 'POST',
	headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
	body: new URLSearchParams({
		grant_type: 'client_credentials',
		client_id: clientId,
		client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
		client_assertion: assertion,
		audience,
		scope,
	}),
})
const tokenJson = await tokenRes.json()
if (!tokenRes.ok || !tokenJson.access_token) {
	console.error('Auth failed', tokenRes.status)
	process.exit(1)
}

const sessionRes = await fetch(`${gateway}/api/public/v1/sessions`, {
	method: 'POST',
	headers: {
		Authorization: `Bearer ${tokenJson.access_token}`,
		'Idempotency-Key': randomUUID(),
		'Content-Type': 'application/json',
	},
	body: JSON.stringify({
		publicStoreId: storeId,
		amount: { value: 100, currency: 'EUR' },
		reference: `playground-${Date.now()}`,
		returnUrl: 'http://localhost:5174/return',
		capture: { mode: 'IMMEDIATE' },
		// requis pour le setup Adyen Web : sans pays, /setup renvoie countryCode null → MOUNT_FAILED
		shopperCountryCode: 'FR',
		shopperEnrichment: { shopperLocale: 'fr-FR' },
	}),
})

const body = await sessionRes.json()
if (!sessionRes.ok) {
	console.error('POST /sessions failed', sessionRes.status)
	process.exit(1)
}

let parsed
try {
	parsed =
		typeof body.clientSession === 'string'
			? JSON.parse(body.clientSession)
			: body.clientSession
} catch {
	console.error('clientSession is not JSON')
	process.exit(1)
}

const keys = Object.keys(parsed).sort()
if (!keys.includes('clientKey') || !keys.includes('environment')) {
	console.error('Sandbox session missing clientKey/environment. Keys:', keys.join(', '))
	process.exit(1)
}

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(
	outPath,
	JSON.stringify(
		{
			fetchedAt: new Date().toISOString(),
			pspProvider: body.pspProvider,
			clientSession: parsed,
		},
		null,
		2
	)
)

console.log(
	JSON.stringify(
		{
			ok: true,
			outPath: 'dev/sandbox-session.json',
			pspProvider: body.pspProvider,
			clientSessionKeys: keys,
			hasClientKey: true,
			hasEnvironment: true,
		},
		null,
		2
	)
)
