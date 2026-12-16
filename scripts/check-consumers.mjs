// Construit le paquet, l'installe dans des applications d'intégrateur jetables et lance leur build ou leurs tests.
import { execSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const templates = join(repo, 'tests/consumers')
const only = process.argv.slice(2)
const apps = readdirSync(templates, { withFileTypes: true })
	.filter(entry => entry.isDirectory() && (only.length === 0 || only.includes(entry.name)))
	.map(entry => entry.name)

const run = (command, cwd) => execSync(command, { cwd, stdio: 'pipe', encoding: 'utf8', env: { ...process.env, CI: '1', NEXT_TELEMETRY_DISABLED: '1' } })

const work = mkdtempSync(join(tmpdir(), 'pbs-dropin-consumers-'))
run('npm run build', repo)
const tarball = join(work, run(`npm pack --silent --pack-destination ${work}`, repo).trim().split('\n').at(-1))

const results = []
for (const app of apps) {
	const dir = join(work, app)
	cpSync(join(templates, app), dir, { recursive: true })
	cpSync(join(templates, 'session-fixture.json'), join(dir, 'session-fixture.json'))
	try {
		run('npm install --no-audit --no-fund --silent', dir)
		run(`npm install --no-audit --no-fund --silent ${tarball}`, dir)
		const output = run('npm run --silent check', dir)
		results.push({ app, ok: true, output: output.slice(-1500) })
	} catch (error) {
		results.push({ app, ok: false, output: `${error.stdout ?? ''}${error.stderr ?? ''}`.slice(-3000) })
	}
}

writeFileSync(join(work, 'report.json'), JSON.stringify(results, null, 2))
for (const result of results) {
	console.log(`\n=== ${result.app}: ${result.ok ? 'OK' : 'ÉCHEC'}\n${result.output}`)
}
if (!process.argv.includes('--keep')) {
	rmSync(work, { recursive: true, force: true })
}
process.exit(results.every(result => result.ok) ? 0 : 1)
