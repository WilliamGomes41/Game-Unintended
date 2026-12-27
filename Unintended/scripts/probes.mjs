import { execFileSync, spawnSync } from "node:child_process"
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { inspect } from './architecture.mjs'
import { validate, fingerprint, verifyApproval, verifyScope } from './intake.mjs'

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'unintended-'))
  t.after(() => rmSync(root, {recursive:true, force:true}))
  for (const [file, content] of Object.entries(files)) {
    const path = join(root, file)
    mkdirSync(dirname(path), {recursive:true})
    writeFileSync(path, content)
  }
  return root
}
const chain = {'actors/a.ts':"import './b'", 'actors/b.ts':"export * from './c'", 'actors/c.ts':'export {}'}
test('geldige keten en voorgestelde terugimport', t => {
  const root = fixture(t, chain)
  assert.equal(inspect(root), 3)
  assert.throws(() => inspect(root, [['actors/c.ts','actors/a.ts']]), /Importcyclus/)
})
for (const [name, files, expected] of [
  ['herexport en dynamische terugimport', {...chain,'actors/c.ts':"void import('./a')"}, /Importcyclus.*a.ts.*b.ts.*c.ts.*a.ts/],
  ['zelflus', {'actors/a.ts':"import './a'"}, /Importcyclus/],
  ['typegrens', {'actors/a.ts':"import type {X} from '../simulation/x'",'simulation/x.ts':'export type X = number'}, /Verboden richting/],
  ['berekend', {'actors/a.ts':'import(name)'}, /Berekende/],
  ['alias', {'actors/a.ts':"import '@/b'"}, /importpad/],
  ['onbekend', {'actors/a.ts':"import './b'"}, /Onopgeloste/],
  ['leeg', {}, /Lege/],
  ['syntax', {'actors/a.ts':'export const ='}, /Syntaxfout/],
]) test(name, t => assert.throws(() => inspect(fixture(t, files)), expected))

const base = 'a'.repeat(40)
const task = {base,risk:'B',goal:'Toon tekst',exclude:'Geen regels',paths:['src/interface/App.tsx'],
  blockers:[],imports:[],lessons:[{risk:'weergave',proof:'browser'}],
  criteria:[{id:'AC1',input:'smal',expected:'leesbaar',test:'scherm',negative:'afgekapt'}]}
const issue = {number:42,state:'open',labels:[{name:'ready-for-agent'}],assignees:[{id:1}],body:JSON.stringify(task)}
test('geldige kaart en exacte scope', t => {
  verifyScope(validate(issue, base, fixture(t,chain)), task.paths)
  assert.throws(()=>verifyScope(task, [...task.paths,'scripts/intake.mjs']), /S3/)
})
for (const [field, value, reason] of [
  ['base','oud',/S7/],['blockers',[3],/S1/],['criteria',[],/S4/],
  ['paths',['src/../scripts/intake.mjs'],/S3/],['lessons',[],/S6/],['risk','A',/S3/],
  ['imports',[['src/interface/App.tsx','src/actors/a.ts']],/Verboden/],
]) test('intake weigert ' + field, t => assert.throws(() =>
  validate({...issue,body:JSON.stringify({...task,[field]:value})},base,fixture(t,chain)),reason))
test('GO vervalt na wijziging of intrekking', () => {
  const go = {user:{id:138479018},body:'GO '+fingerprint(issue),created_at:'t',updated_at:'t'}
  verifyApproval(issue,[go])
  assert.throws(()=>verifyApproval({...issue,title:'anders'},[go]),/S2/)
  assert.throws(()=>verifyApproval(issue,[go,{...go,body:'STOP'}]),/S2/)
  assert.throws(()=>verifyApproval(issue,[{...go,user:{id:1}}]),/S2/)
})

test('intake en PR met een echte Git-diff en gesimuleerde GitHub-antwoorden', t => {
  const root = fixture(t, {'Unintended/src/interface/App.tsx':'export {}'})
  const cwd = join(root, 'Unintended')
  const git = (...args) => execFileSync('git', args, {cwd, encoding:'utf8'}).trim()
  git('init','-q','-b','main',root)
  git('config','user.name','Test')
  git('config','user.email','test@example.invalid')
  git('add','.')
  git('commit','-qm','basis')
  const sha = git('rev-parse','HEAD')
  const card = {...issue, body:JSON.stringify({...task,base:sha})}
  const answers = {
    'commits/main':{sha},
    'issues/42':card,
    'issues/42/dependencies/blocked_by':[[]],
    'issues/42/comments':[[{user:{id:138479018},body:'GO '+fingerprint(card),created_at:'t',updated_at:'t'}]],
    ['commits/'+sha+'/check-runs?check_name=check&per_page=100']:{
      total_count:1,check_runs:[{app:{id:15368},head_sha:sha,conclusion:'success'}]},
  }
  const bin = join(root,'.git')
  writeFileSync(join(bin,'gh'), `#!/usr/bin/env node
const key = process.argv.at(-1).split('/').slice(3).join('/')
const response = JSON.parse(process.env.ANSWERS)[key]
if (!response) process.exit(1)
console.log(JSON.stringify(response))
`, {mode:0o700})
  function probe(arg, merge = '') {
    return spawnSync(process.execPath,[join(import.meta.dirname,'intake.mjs'),arg],{
      cwd,encoding:'utf8',env:{PATH:bin+':'+process.env.PATH,ANSWERS:JSON.stringify(answers),
        PR_BRANCH:'agent/42',PR_MERGE:merge}})
  }
  const start = probe('42')
  assert.equal(start.status,0,start.stderr)
  const comments = answers['issues/42/comments']
  answers['issues/42/comments'] = [[]]
  assert.match(probe('42').stderr,/S2:/)
  answers['issues/42/comments'] = comments
  function revision(path) {
    writeFileSync(join(cwd,path),'export const value = 1')
    git('add','-A',':/')
    const tree = git('write-tree')
    const head = git('commit-tree',tree,'-p',sha,'-m','proef')
    git('restore','--staged','--worktree',':/')
    return head
  }
  const valid = probe('--pr',revision('src/interface/App.tsx'))
  assert.equal(valid.status,0,valid.stderr)
  assert.match(probe('--pr',revision('../beheer.mjs')).stderr,/S3: diff buiten opdracht/)
})
