import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { inspect } from './architecture.mjs'

const repo = 'WilliamGomes41/Game-Unintended'
const owner = 138479018
const run = (cmd, ...args) => execFileSync(cmd, args, {encoding:'utf8'}).trimEnd()
const api = path => JSON.parse(run('gh', 'api', 'repos/' + repo + '/' + path))
const text = value => typeof value === 'string' && value.trim().length > 2
const check = (ok, message) => { if (!ok) throw Error(message) }
const source = /^src\/(domain|actors|agreements|simulation|interface|scenarios)\/([\w-]+\/)*[\w-]+\.tsx?$/
const allowed = path => source.test(path) || /^(src\/main\.tsx|src\/interface\/[\w-]+\.css|tests\/([\w-]+\/)*[\w-]+\.test\.tsx?)$/.test(path)

export function validate(issue, base, root = 'src') {
  check(issue.state === 'open' && !issue.pull_request && !issue.locked &&
    issue.assignees.length === 1 && issue.labels.some(l => l.name === 'ready-for-agent'), 'S1: opdracht niet gereed')
  const task = JSON.parse(issue.body)
  check(task.base === base && /^[a-f0-9]{40}$/.test(base), 'S7: verouderde basis')
  check(Array.isArray(task.blockers) && !task.blockers.length, 'S1: verklaarde blokkades')
  check(['A','B'].includes(task.risk) && text(task.goal) && text(task.exclude) &&
    Array.isArray(task.paths) && task.paths.length && task.paths.every(p => text(p) && allowed(p)), 'S3: scope')
  if (task.paths.some(p => /^src\/(domain|simulation|actors|agreements|scenarios)\//.test(p)))
    check(task.risk === 'A', 'S3: spelkern vereist A')
  if (task.risk === 'A') check([task.invariant,task.rollback,task.counterproof].every(text), 'S3: klasse A')
  check(Array.isArray(task.criteria) && task.criteria.length && task.criteria.every((c,i) =>
    c.id === 'AC' + (i+1) && [c.input,c.expected,c.test,c.negative].every(text)), 'S4: toetslijst')
  check(Array.isArray(task.imports) && task.imports.every(pair => Array.isArray(pair) &&
    pair.length === 2 && pair.every(p => text(p) && (source.test(p) || p === 'src/main.tsx')) &&
    task.paths.includes(pair[0])), 'S5: relaties')
  inspect(root, task.imports.map(pair => pair.map(p => p.slice(4))))
  check(Array.isArray(task.lessons) && task.lessons.length &&
    task.lessons.every(l => text(l.risk) && text(l.proof)), 'S6: lessen')
  return task
}

export function fingerprint(issue) {
  return createHash('sha256').update(JSON.stringify([repo,issue.number,issue.title,
    issue.body,issue.assignees.map(a => a.id)])).digest('hex')
}

export function verifyScope(task, changed) {
  check(changed.length > 0 && changed.every(p => task.paths.includes(p)), 'S3: diff buiten opdracht')
}

export function verifyApproval(issue, comments) {
  const decision = comments.filter(c => c.user.id === owner &&
    /^(GO |STOP\b)/.test(c.body)).at(-1)
  check(decision?.body === 'GO ' + fingerprint(issue) && decision.created_at === decision.updated_at,
    'S2: actuele, onbewerkte GO ontbreekt')
}

function intake(number, base) {
  check(/^[1-9]\d*$/.test(number), 'Geef een GitHub-issuenummer')
  const path = 'issues/' + number
  const issue = api(path)
  const task = validate(issue, base)
  console.log('Vingerafdruk opdracht:', fingerprint(issue))
  const pages = suffix => JSON.parse(run('gh','api','--paginate','--slurp',
    'repos/' + repo + '/' + path + suffix)).flat()
  check(!pages('/dependencies/blocked_by').some(i => i.state !== 'closed'), 'S1: actieve blokkade')
  verifyApproval(issue, pages('/comments'))
  const runs = api('commits/' + base + '/check-runs?check_name=check&per_page=100')
  check(runs.total_count > 0 && runs.total_count <= 100 && runs.check_runs.every(r =>
    r.app.id === 15368 && r.head_sha === base && r.conclusion === 'success'), 'S7: CI ontbreekt')
  const current = api(path)
  validate(current, base)
  check(fingerprint(issue) === fingerprint(current) && api('commits/main').sha === base,
    'S9: opdracht of basis veranderd')
  return task
}

if (import.meta.main) {
  const base = api('commits/main').sha
  if (process.argv[2] === '--pr') {
    const branch = process.env.PR_BRANCH
    const head = process.env.PR_MERGE
    check(/^[0-9a-f]{40}$/.test(head) && run('git','rev-parse','HEAD') === base &&
      run('git','rev-parse',head+'^1') === base, 'S7: vernieuw de PR-basis')
    const changed = run('git','diff','--no-renames','--name-only','-z',base,head,'--').split('\0').filter(Boolean)
    if (branch?.startsWith('agent/') || changed.some(p => /^Unintended\/(src|tests)\//.test(p))) {
      check(/^agent\/[1-9]\d*$/.test(branch), 'Productwijziging vereist agent/<issue>')
      const task = intake(branch.slice(6), base)
      verifyScope(task, changed.map(p => p.startsWith('Unintended/') ? p.slice(11) : ''))
      check(!run('git','diff','--raw','--no-renames',base,head).match(/^:\d+ (120000|160000)/m), 'Link geweigerd')
    } else console.log('Beheerwijziging buiten src en tests. Aparte review vereist.')
  } else {
    check(run('git','rev-parse','HEAD') === base && !run('git','status','--porcelain'), 'S7: schone main vereist')
    intake(process.argv[2], base)
    console.log('Intake geldig. Geen startbevoegdheid. S8 en eenmalige uitgifte vereisen de externe runner.')
  }
}
