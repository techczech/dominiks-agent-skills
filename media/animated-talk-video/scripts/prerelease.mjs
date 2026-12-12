#!/usr/bin/env node
// Pre-release gate (decision D14). Read-only: writes nothing into the project.
// usage: node tools/prerelease.mjs <project> [--mp4 file] [--video file] [--overlap]      (from a project: node tools/prerelease.mjs .)
//   --video <mp4>: also runs kit/tools/fill-check.py on that render (D34 frame fill; adds up to 2.5 minutes) and uses it as the MP4
//   Give the delivered web MP4 (deliver/vN/video.mp4): D45 compares its sound with plan.audio, D46 looks for burned caption pills.
// Prints one line per check: `status  rule  check  detail` with status pass | warn | fail | not-run, then the rules it does not
// check automatically. Exit 1 on any fail. Whole run stays under about 4 minutes (each step has a time cap).
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { scanJumps } from './jump-scan.mjs'
import { syncCurve, captionPills } from './av-check.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2), pos = []
let mp4Arg = null, checkOverlap = false, videoArg = null
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--mp4') mp4Arg = argv[++i]
  else if (argv[i] === '--video') videoArg = argv[++i]
  else if (argv[i] === '--overlap') checkOverlap = true
  else pos.push(argv[i])
}
const proj = path.resolve(pos[0] ?? '.')
if (videoArg && !mp4Arg) mp4Arg = videoArg
const P = (...a) => path.join(proj, ...a)
const t0 = Date.now(), BUDGET = 230000 + (videoArg ? 150000 : 0)
const left = () => BUDGET - (Date.now() - t0)
const rows = []
const add = (status, rule, check, detail = '') => rows.push({ status, rule, check, detail })
const readJson = f => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return null } }
// Runs a command with a hard time cap; on timeout the whole process group is killed (a browser child would otherwise keep the pipe open).
const run = (cmd, args, cap, opts = {}) => new Promise(resolve => {
  const ms = Math.min(cap, left())
  if (ms < 5000) return resolve({ skipped: 'time budget used up' })
  const p = spawn(cmd, args, { detached: true, stdio: ['ignore', 'pipe', 'pipe'], ...opts })
  let stdout = '', stderr = '', timedOut = false
  p.stdout.on('data', d => { stdout += d }); p.stderr.on('data', d => { stderr += d })
  const timer = setTimeout(() => { timedOut = true; try { process.kill(-p.pid, 'SIGKILL') } catch {} }, ms)
  p.on('error', e => { clearTimeout(timer); resolve({ skipped: e.message }) })
  p.on('close', status => { clearTimeout(timer); resolve(timedOut ? { skipped: `timed out after ${Math.round(ms / 1000)} s` } : { status, stdout, stderr }) })
})
// The HyperFrames CLI records state in <project>/.hyperframes on every check. Snapshot it and put it back, so this gate writes nothing.
const hfDir = P('.hyperframes')
const walk = d => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : []
const hfSnapshot = () => new Map(walk(hfDir).map(f => [f, readFileSync(f)]))
function hfRestore(snap, existed) {
  if (!existed) { rmSync(hfDir, { recursive: true, force: true }); return }
  for (const f of walk(hfDir)) if (!snap.has(f)) rmSync(f, { force: true })
  for (const [f, b] of snap) if (!existsSync(f) || !readFileSync(f).equals(b)) writeFileSync(f, b)
  const prune = d => { for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) { prune(path.join(d, e.name)); if (!readdirSync(path.join(d, e.name)).length) rmSync(path.join(d, e.name), { recursive: true }) } }
  prune(hfDir)
}
const lines = s => (s || '').split('\n').filter(l => l.trim())

if (!existsSync(proj)) { console.error(`no such folder: ${proj}`); process.exit(1) }
const plan = readJson(P('plan.json'))
const scenes = plan?.scenes ?? []
const narrated = scenes.filter(s => (s.narration || '').trim())
const frameFiles = existsSync(P('frames')) ? readdirSync(P('frames')).filter(f => f.endsWith('.json')).map(f => P('frames', f)) : []

// Visible text of frames and plan titles (no narration, ids or style words).
const SKIP = new Set(['narration', 'id', 'cue', 'scene', 'type', 'mark', 'icon', 'src', 'key', 'motion', 'stagger', 'tone', 'role', 'kind', 'pages', 'parts', 'hide', 'dim', 'target', 'font', 'color', 'fill', 'stroke', 'anchor', 'align', 'transition', 'layout', 'frame'])
function strings(o, out = [], k = '') {
  if (typeof o === 'string') { if (!SKIP.has(k) && o.length > 1) out.push(o) }
  else if (Array.isArray(o)) o.forEach(v => strings(v, out, k))
  else if (o && typeof o === 'object') for (const [kk, v] of Object.entries(o)) strings(v, out, kk)
  return out
}
const frameText = frameFiles.flatMap(f => strings(readJson(f)).map(t => ({ f: path.basename(f), t })))
const planTitles = scenes.map(s => ({ f: s.slideId, t: s.slide?.title || '' })).filter(x => x.t)
const chapterLines = existsSync(P('chapters.txt')) ? lines(readFileSync(P('chapters.txt'), 'utf8')).map(t => ({ f: 'chapters.txt', t })) : []

// 0. Kit drift (D13, D15): a fix made in this project's kit/ copy must go back to the skill kit, or the next video repeats the defect.
{
  const man = readJson(P('kit/.kit-manifest.json'))
  if (!existsSync(P('kit'))) add('not-run', 'D15', 'kit changes taken back to the skill', 'no kit/ folder')
  else if (!man?.files) add('warn', 'D15', 'kit changes taken back to the skill', 'no kit/.kit-manifest.json (project made before 13 Nov 2026): compare kit/ with the skill kit by hand and take any fix back')
  else {
    const changed = Object.entries(man.files).filter(([f, h]) => !existsSync(P('kit', f)) || createHash('sha256').update(readFileSync(P('kit', f))).digest('hex') !== h).map(([f]) => f)
    add(changed.length ? 'warn' : 'pass', 'D15', 'kit changes taken back to the skill', changed.length ? `${changed.length} kit file(s) changed in this project: ${changed.slice(0, 6).join(', ')}${changed.length > 6 ? ' …' : ''}; take each fix back to the skill kit (assets/kit) and say so in the build report` : 'kit/ matches the copy made at scaffold')
  }
}

// 1. Frame lint (Parcel A)
{
  const own = P('kit/tools/lint-frames.mjs'), fallback = path.resolve(here, '../assets/kit/tools/lint-frames.mjs')
  const lint = existsSync(own) ? own : existsSync(fallback) ? fallback : null
  if (!lint) add('not-run', 'D1-D13', 'frame lint', 'kit/tools/lint-frames.mjs is absent')
  else if (!frameFiles.length) add('not-run', 'D1-D13', 'frame lint', 'no frames/*.json')
  else {
    const r = await run('node', [lint, proj], 100000, { cwd: proj })
    if (r.skipped) add('not-run', 'D1-D13', 'frame lint', r.skipped)
    else {
      const out = lines(r.stdout + '\n' + r.stderr), nErr = out.filter(l => /^\s*error\b/i.test(l)).length, nWarn = out.filter(l => /^\s*warn/i.test(l)).length
      const show = out.filter(l => /^\s*(error|warn)/i.test(l)).slice(0, 5).map(l => '\n        ' + l.trim()).join('')
      add(r.status ? 'fail' : nWarn ? 'warn' : 'pass', 'D1-D13', 'frame lint', `${nErr} error(s), ${nWarn} warning(s)${show}${nErr + nWarn > 5 ? '\n        ... run: node kit/tools/lint-frames.mjs .' : ''}`)
    }
  }
}

if (checkOverlap) {
  const own = P('kit/tools/rendered-overlaps.mjs')
  const fallback = path.resolve(here, '../assets/kit/tools/rendered-overlaps.mjs')
  const checker = existsSync(own) ? own : fallback
  const r = await run(process.execPath, [checker, proj], 50000, { cwd: proj })
  if (r.skipped || r.status !== 0) add('not-run', 'D22', 'rendered overlap candidates',
    r.skipped ?? (lines(r.stderr)[0] || ('exit ' + r.status)))
  else {
    const {samples,reports} = JSON.parse(r.stdout)
    const examples = reports.slice(0,4).map(hit => `${hit.t.toFixed(2)}s ${hit.kind}: ${hit.text}`).join(' | ')
    add(reports.length ? 'warn' : 'pass', 'D22', 'rendered overlap candidates',
      `${samples} samples, ${reports.length} distinct candidates${examples ? ' | ' + examples : ''}`)
  }
}

// 2. HyperFrames check (errors fail; contrast AA). hf.mjs skips its own prerelease call when PRERELEASE_INNER is set.
{
  const hf = existsSync(P('tools/hf.mjs')) ? P('tools/hf.mjs') : path.join(here, 'hf.mjs')
  if (!existsSync(P('index.html'))) add('not-run', 'N32', 'HyperFrames check', 'no index.html (run the build first)')
  else if (process.env.PRERELEASE_HF_STATUS !== undefined) {   // called from `hf.mjs check`, which has just run it: do not run twice
    const st = +process.env.PRERELEASE_HF_STATUS
    add(st ? 'fail' : 'pass', 'N32', 'HyperFrames check', `exit ${st} (run by hf.mjs check just above; contrast is in its output)`)
  } else {
    const existed = existsSync(hfDir), snap = existed ? hfSnapshot() : null
    const r = await run('node', [hf, 'check'], 110000, { cwd: proj, env: { ...process.env, PRERELEASE_INNER: '1' } })
    hfRestore(snap, existed)
    if (r.skipped) add('not-run', 'N32', 'HyperFrames check', `${r.skipped}; run node tools/hf.mjs check on its own`)
    else {
      const out = (r.stdout + '\n' + r.stderr).replace(/\x1b\[[0-9;]*m/g, ''), c = out.match(/(\d+)\s*\/\s*(\d+)\s+text checks pass/i)
      const nErr = [...out.matchAll(/(\d+) errors?(?:\(s\))?\b/g)].reduce((a, m) => a + +m[1], 0)
      const noBrowser = /Browser session never ran/.test(out)
      const contrastBad = c && c[1] !== c[2]
      const bad = lines(out).filter(l => /✗|check_runtime_failure|Browser session never ran/.test(l)).slice(0, 3).map(l => '\n        ' + l.trim().slice(0, 200)).join('')
      add(r.status || contrastBad || noBrowser ? 'fail' : 'pass', 'N32', 'HyperFrames check', `exit ${r.status}, ${nErr} error(s)${c ? `, contrast ${c[1]}/${c[2]} AA` : ', contrast line not found'}${noBrowser ? ', browser never ran' : ''}${bad}`)
    }
  }
}

// 3. Title page and thumbnail
{
  const thumb = existsSync(P('thumbnail.jpg'))
  const first = scenes[0]
  let titleOk = first && /title|cover|hook/i.test(`${first.slideId} ${first.slide?.role ?? ''} ${first.slide?.layout ?? ''}`)
  // D16: a silent film opens by saying what it is about, so a textblock, step or steps list (frame with only those elements) or a statement slide is a valid opening.
  const silent = (plan?.profile ?? readJson(P('look.json'))?.profile) === 'silent'
  if (!titleOk && silent && first) {
    const fr = first.slide?.frameData ?? (first.slide?.frame ? readJson(P(first.slide.frame)) : null)
    const els = fr ? [...(fr.elements ?? []), ...(fr.builds ?? []).flatMap(b => b.elements ?? [])] : []
    titleOk = els.length ? els.every(e => ['textblock', 'step', 'steps'].includes(e.type)) : /^(statement|quote)$/.test(first.slide?.layout ?? '')
  }
  if (!plan && !thumb) add('not-run', 'N65, N73', 'title page and thumbnail', 'no plan.json and no thumbnail.jpg yet')
  else if (!thumb) add('fail', 'N73', 'title page and thumbnail', 'thumbnail.jpg is missing: run node tools/make-covers.mjs . (from the first frame; add --from mp4 after the render)')
  else if (!plan) add('warn', 'N65', 'title page and thumbnail', 'thumbnail.jpg present; no plan.json to confirm the first scene is a title page')
  else add(titleOk ? 'pass' : 'fail', 'N65, N73', 'title page and thumbnail', titleOk ? `thumbnail.jpg present; first scene "${first.slideId}"${silent && !/title|cover|hook/i.test(first.slideId) ? ' (silent profile: opens with a statement)' : ''}` : `first scene "${first?.slideId}" is not a title page: add frames/title.json (house card: kit/samples/frames/title-card.json) as the first scene, render, then node tools/make-covers.mjs . --from mp4 so the covers are that card`)
}

// 4. Storyboard newer than frames
{
  const sb = P('storyboard.html')
  if (!frameFiles.length) add('not-run', 'N44', 'storyboard is current', 'no frames/*.json')
  else if (!existsSync(sb)) add('not-run', 'N44', 'storyboard is current', 'no storyboard.html (made only when Dominik asks for one)')
  else {
    const newest = frameFiles.map(f => ({ f, m: statSync(f).mtimeMs })).sort((a, b) => b.m - a.m)[0]
    const sm = statSync(sb).mtimeMs
    add(sm >= newest.m ? 'pass' : 'fail', 'N44', 'storyboard is current', sm >= newest.m ? 'storyboard.html is newer than every frame' : `storyboard.html is older than ${path.basename(newest.f)} by ${Math.round((newest.m - sm) / 60000)} min: rebuild it (node tools/storyboard.mjs .)`)
  }
}

// 5. Narration lint
{
  const index = ['deliver/video.en.words.json', 'video.en.words.json'].find(file => existsSync(P(file)))
  const check = 'first spoken word starts within 0.5 s'
  if (!index) add('not-run', 'D14', check, 'no video.en.words.json')
  else {
    const words = readJson(P(index))
    const start = Array.isArray(words) ? words[0]?.t : undefined
    if (Array.isArray(words) && !words.length && !narrated.length) {
      add('not-run', 'D14', check, `${index} has no narration`)
    } else if (!Number.isFinite(start) || start < 0) {
      add('fail', 'D14', check, `${index} has no valid first-word timestamp (t)`)
    } else {
      add(start > 0.5 ? 'fail' : 'pass', 'D14', check, `${start} s in ${index}`)
    }
  }
}
const narrationOf = s => (s.narration || '').normalize('NFC').trim()
{
  if (!narrated.length) {
    for (const [rule, c] of [['N50', 'narration opening'], ['N41', 'numbered steps'], ['N42', 'hedge phrases'], ['N74', 'speaker named once'], ['N67', 'words per minute']]) add('not-run', rule, c, 'no narration in plan.json')
  } else {
    const where = (re, list = narrated) => list.filter(s => re.test(narrationOf(s))).map(s => s.slideId)
    const first = narrationOf(narrated[0])
    add(/^\W*(in )?this (short )?video\b/i.test(first) ? 'fail' : 'pass', 'N50', 'narration opening', /^\W*(in )?this (short )?video\b/i.test(first) ? `opens "${first.slice(0, 50)}"` : 'does not open with "This video"')
    const steps = where(/\bstep (one|two|three|four|five|six|\d+)\b|\b(?:first|next) step\s*[:,]/i)
    add(steps.length ? 'fail' : 'pass', 'N41', 'numbered steps', steps.length ? `in ${steps.slice(0, 6).join(', ')}` : 'none')
    const hedge = /\b(it does(n'?t| not) mean|this does(n'?t| not) mean|not to say|it'?s worth (noting|saying)|it is worth (noting|saying)|it is important to (note|remember)|arguably|to be fair|of course|in some ways|it could be argued|perhaps|might be)\b/i
    const hs = where(hedge)
    add(hs.length ? 'warn' : 'pass', 'N42', 'hedge phrases', hs.length ? `in ${hs.slice(0, 8).join(', ')}${hs.length > 8 ? ` (+${hs.length - 8})` : ''}` : 'none')
    // N74: speaker surname from companion.json citation ("Surname, I.") or a `speaker` field
    const comp = readJson(P('companion.json'))
    const sur = (comp?.speaker?.split(/\s+/).pop() ?? comp?.citation?.match(/^([^,.]+),/)?.[1]?.trim())?.normalize('NFC')
    if (!sur) add('not-run', 'N74', 'speaker named once', 'no speaker or citation in companion.json')
    else {
      const re = new RegExp(`(?<!\\p{L})\\p{Lu}\\p{L}+\\s+${sur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'gu')
      const all = narrated.flatMap(s => (narrationOf(s).match(re) || []).map(() => s.slideId))
      add(all.length > 1 ? 'warn' : 'pass', 'N74', 'speaker named once', all.length > 1 ? `full name ${all.length} times (${all.slice(0, 6).join(', ')}); use first name after the first` : `full name ${all.length} time(s)`)
    }
    const secs = narrated.reduce((a, s) => a + (s.end - s.start), 0), words = narrated.reduce((a, s) => a + narrationOf(s).split(/\s+/).length, 0)
    // 12 Dec 2026: silence inserted into the voice for D41 dwell (plan.voicePauses, seconds) is not slow speech; pace is measured without it
    const paused = +plan?.voicePauses || 0, wpm = words / ((secs - paused) / 60)
    add(wpm < 140 || wpm > 165 ? 'fail' : 'pass', 'N67', 'words per minute', `${wpm.toFixed(0)} wpm over ${(secs - paused).toFixed(0)} s of narrated scenes${paused ? ` (${paused.toFixed(0)} s of D41 pauses left out)` : ''} (target 140-165)`)
  }
}

// 5b. N35 key phrases, N86 labels
{
  const phr = []
  if (existsSync(P('script.md'))) for (const l of readFileSync(P('script.md'), 'utf8').split('\n')) { const m = l.match(/^\s*(?:Key phrase|Hook)\s*:\s*(.+)/i); if (m) phr.push({ f: 'script.md', t: m[1] }) }
  for (const x of planTitles) phr.push(x)
  if (!phr.length) add('not-run', 'N35', 'key phrases up to nine words', 'no key phrases or titles found')
  else {
    const long = phr.filter(x => x.t.trim().split(/\s+/).length > 9)
    add(long.length ? 'warn' : 'pass', 'N35', 'key phrases up to nine words', long.length ? `${long.length} over nine words, e.g. "${long[0].t.slice(0, 60)}" (${long[0].f})` : `${phr.length} phrase(s) checked`)
  }
  const labels = [...frameText, ...planTitles, ...chapterLines]
  if (!labels.length) add('not-run', 'N86', 'no "journey" in labels', 'no frames, titles or chapters')
  else {
    const j = labels.filter(x => /\bjourney/i.test(x.t))
    add(j.length ? 'fail' : 'pass', 'N86', 'no "journey" in labels', j.length ? `${j.length} label(s), e.g. "${j[0].t.slice(0, 50)}" (${j[0].f})` : 'none')
  }
}

const frameOf = s => s.slide?.frameData ?? (s.slide?.frame ? readJson(P(s.slide.frame)) : null)
const templatePaths = [P('kit', 'templates', '_frame.mjs'), path.join(here, '..', 'assets', 'kit', 'templates', '_frame.mjs')]
const frameTemplate = templatePaths.find(existsSync)
const timingKit = frameTemplate ? await import(pathToFileURL(frameTemplate)) : null
const wlist = timingKit?.timingWords?.(readJson(P('words.json'))).filter(w => Number.isFinite(w.s) && Number.isFinite(w.e)) ?? []

const voiceWindows = narrated.map(s => {
  const words = wlist.filter(w => w.e > s.start && w.s < s.end)
  return {
    id: s.slideId,
    start: words.length ? Math.max(s.start, words[0].s) : s.start,
    end: words.length ? Math.min(s.end, words.at(-1).e) : s.end
  }
})

// Nested pictures can contain timed speech just like root elements.
function frameElements(frame) {
  const descend = elements => elements.flatMap(e => [e, ...descend(e.children ?? [])])
  return descend([...(frame.elements ?? []), ...(frame.builds ?? []).flatMap(b => b.elements ?? [])])
}

// 6. Visual cadence
{
  if (!narrated.length) add('not-run', 'N68', 'visual cadence', 'no plan.json narration')
  else {
    const gaps = []
    for (const [i, s] of narrated.entries()) {
      const { start: voiceStart, end: voiceEnd } = voiceWindows[i]
      const fr = frameOf(s)
      const builds = fr?.builds ?? []
      const events = fr ? builds.flatMap((b, i) => {
        if (!(b.elements?.length || b.hide?.length || b.actions?.length || b.zoom || Object.keys(b.dim ?? {}).length)) return []
        return [s.units?.[i]?.t ?? (b.at == null ? null : s.start + b.at)]
      }) : (s.units ?? []).map(u => u.t)
      if (fr && timingKit?.karaokeWords) {
        for (const e of frameElements(fr)) {
          try { events.push(...timingKit.karaokeWords(e, wlist).map(w => w.s)) }
          catch (err) { add('fail', 'N68', 'word-synced highlight', `${s.slideId}: ${err.message}`) }
        }
      }
      const ev = [voiceStart, ...events.filter(t => Number.isFinite(t) && t > voiceStart && t < voiceEnd).sort((a, b) => a - b), voiceEnd]
      for (let i = 1; i < ev.length; i++) {
        const gap = ev[i] - ev[i - 1]
        if (gap > 4.000001) gaps.push({ id: s.slideId, at: ev[i - 1], gap })
      }
    }
    gaps.sort((a, b) => b.gap - a.gap)
    add(gaps[0]?.gap > 12.000001 ? 'fail' : gaps.length ? 'warn' : 'pass', 'N68', 'visual cadence', gaps.length ? `${gaps.length} gap(s) over 4 s without a visual event while the voice runs; longest ${gaps[0].gap.toFixed(1)} s in ${gaps[0].id} at ${gaps[0].at.toFixed(1)} s` : 'no gap over 4 s')
  }
  // N32: no stretch over 1.5 s of voiced narration with one element (or one short text line) alone on screen. Time comes from the same
  // plan units as the N68 gaps: the screen changes at the scene start and at each frame build (its cue's unit time, or `at`). A stretch
  // runs from one such event to the next while the content on screen stays at one element; the first 0.6 s after a scene start
  // (transition settling) is not counted; scenes without words (series opening and closing cards) are skipped.
  {
    const MAX_HOLD = 1.5, SETTLE = 0.6
    const DECOR = new Set(['floor', 'plant', 'window', 'clock', 'picture', 'desk', 'table', 'keyboard', 'monitor', 'headset', 'stress', 'person', 'crowd', 'rect', 'circle', 'line', 'arrow', 'icon', 'badge', 'agentMark', 'focus', 'pointer', 'tool', 'lens', 'pen', 'thought', 'seriesOpen', 'seriesClose'])
    const EVENT_ONLY = new Set(['focus', 'pointer'])   // not content, but each one is a visual event
    const weight = e => {
      if (e.type === 'pictureGroup') return (e.children ?? []).reduce((count, child) => count + weight(child), 0)
      // These parts contain their own visible data or pictorial structure. A lone word
      // or a generic image still takes the ordinary single-content check.
      if (e.type === 'photo') return e.credit ? 2 : 1
      if (e.type === 'passage' && (e.words?.length ??  String(e.text ?? '').split(/\s+/).length ?? 0) > 10) return 2
      if (['wordBars','plot','nodeTree','scriptPage','grid','pendulum','molecule','gas','neuron','clockFace','timeline','vignette','venn','mockChat'].includes(e.type)) return 2
      if (e.type === 'cloud') return e.items.length
      if (e.type === 'icon' && e.size >= 180) return 1
      if (e.type === 'quote' && e.karaoke && e.source) return 2
      if (DECOR.has(e.type) || e.role === 'source' || e.role === 'axis') return 0
      if (e.type === 'cycle') return (e.nodes ?? []).length
      if (e.type === 'stats') return (e.items ?? []).length
      if (e.type === 'tagged') return Math.max(2, (e.cards ?? []).length)
      if (e.type === 'relate') return Math.max(2, 2 * (e.rows ?? []).length)
      if (e.type === 'transform') return 2
      if (e.type === 'tokens') return e.count || e.ids ? 2 : 1
      if (e.type === 'steps') return (e.items ?? e.rows ?? []).length || 2
      return 1
    }
    // text elements of one paragraph (same x and size, next line within 1.7 sizes) count once
    const countState = els => {
      const seen = new Set(), texts = []
      let n = 0
      for (const e of els) {
        if (e.id) { if (seen.has(e.id)) continue; seen.add(e.id) }
        if (e.type === 'text' || e.type === 'lines') { if (weight(e)) texts.push(e); continue }
        n += weight(e)
      }
      const groups = []
      for (const t of texts.sort((a, b) => (a.y ?? 0) - (b.y ?? 0))) {
        const g = groups.find(g => Math.abs((g.x ?? 0) - (t.x ?? 0)) < 6 && g.size === (t.size ?? 0) && (t.y ?? 0) - g.y <= (t.size ?? 40) * 1.7)
        if (g) g.y = t.y ?? g.y; else groups.push({ x: t.x, size: t.size ?? 0, y: t.y ?? 0 })
      }
      return n + groups.length
    }
    const holds = []
    let checkedScenes = 0
    for (const s of narrated) {
      const fr = frameOf(s)
      if (!fr) continue
      checkedScenes++
      const base = fr.elements ?? [], builds = fr.builds ?? []
      // event times (absolute): scene start, then each build at its cue's unit time or `at`
      const evs = [{ t: s.start, k: -1 }]
      builds.forEach((b, i) => {
        const t = s.units?.[i]?.t ?? (b.at == null ? null : s.start + b.at)
        if (t != null) evs.push({ t, k: i })
      })
      evs.sort((a, b) => a.t - b.t)
      for (let i = 0; i < evs.length; i++) {
        const a = evs[i], endT = i + 1 < evs.length ? evs[i + 1].t : s.end
        // content on screen after build k: base and builds 0..k (builds without a time are taken as already shown), minus hidden ids
        const upTo = Math.max(...evs.slice(0, i + 1).map(x => x.k))
        const hidden = new Set(builds.slice(0, upTo + 1).flatMap(b => b.hide ?? []))
        const els = [...base, ...builds.slice(0, upTo + 1).flatMap(b => b.elements ?? [])].filter(e => !hidden.has(e.id))
        // a stretch is a hold when one element (or none) is alone; a focus or pointer is motion but not content
        if (countState(els) > 1) continue
        const from = Math.max(a.t, i === 0 ? s.start + SETTLE : a.t), to = endT
        const inWin = wlist.filter(w => w.e > from && w.s < to)
        const vFrom = inWin.length ? Math.max(from, inWin[0].s) : from, vTo = inWin.length ? Math.min(to, inWin[inWin.length - 1].e) : (wlist.length ? from : to)
        const len = vTo - vFrom
        if (len > MAX_HOLD) holds.push({ id: s.slideId, at: vFrom, len, what: els.filter(e => weight(e) || EVENT_ONLY.has(e.type)).map(e => e.id ?? e.type).slice(0, 3).join('+') || 'no element' })
      }
    }
    const mmss = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`
    holds.sort((x, y) => y.len - x.len)
    if (!checkedScenes) add('not-run', 'N32', 'single-element holds under 1.5 s', 'no frames in plan.json scenes')
    else add(holds.length ? 'warn' : 'pass', 'N32', 'single-element holds under 1.5 s', holds.length ? `${holds.length} stretch(es) over ${MAX_HOLD} s with one element or one text line alone while the voice runs; longest ${holds[0].len.toFixed(1)} s in ${holds[0].id} at ${mmss(holds[0].at)}${holds.slice(0, 6).map(h => `\n        ${h.id} ${mmss(h.at)} ${h.len.toFixed(1)} s (${h.what})`).join('')}${holds.length > 6 ? `\n        ... +${holds.length - 6} more` : ''}\n        fix at storyboard time: bring the next element in (a build on an earlier cue) within about 1 s` : `${checkedScenes} scene(s), no stretch over ${MAX_HOLD} s`)
  }
  const sc = readJson(P('scenes.json'))
  if (!sc) add('not-run', 'N32', 'arrival on landing', 'no scenes.json')
  else {
    const sp = sc.filter(s => s.sparse)
    add(sp.length ? 'warn' : 'pass', 'N32', 'arrival on landing', sp.length ? `${sp.length} nearly empty scene(s): ${sp.slice(0, 5).map(s => s.id).join(', ')}` : `${sc.length} scene(s), none nearly empty`)
  }
}


// 6b. Section cards, scene changes, read floor, dwell, helper library (D39, D40, D41, D43; 11 Dec 2026, Day 12 v2 audit)
{
  const nW = t => String(t ?? '').trim().split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length   // glyphs (chess pieces, ticks) are pictures, not words to read
  const mmss = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`
  // D39 section cards: a picture, no `quick`, hold = max(2.5 s, 1.2 s + 0.3 s per title word)
  const isCard = s => (s.slide?.layout === 'section' && (s.slide?.variant ?? 'section') === 'section')
  const chapterCard = (s, i) => i > 0 && s.slide?.chapter && !(s.units ?? []).length && s.slide?.role !== 'title'   // a card drawn as a frame (chapter, no builds)
  const cards = scenes.filter(isCard)
  if (!scenes.length) add('not-run', 'D39', 'section cards', 'no plan.json scenes')
  else {
    const bad = []
    for (const s of cards) {
      if (s.slide.quick) bad.push(`${s.slideId} uses quick: true (retired)`)
      if (!s.slide.picture) bad.push(`${s.slideId} "${String(s.slide.title ?? '').slice(0, 40)}" has no picture`)
      if (nW(s.slide.title) > 7) bad.push(`${s.slideId} title is ${nW(s.slide.title)} words (7 at most)`)
    }
    add(bad.length ? 'fail' : cards.length ? 'pass' : 'not-run', 'D39', 'section cards: picture, no quick, 7 words', bad.length ? `${bad.length} problem(s)${bad.slice(0, 6).map(b => '\n        ' + b).join('')}${bad.length > 6 ? `\n        ... +${bad.length - 6} more` : ''}\n        a section card centres its title over a picture covering 40% of the frame (slide.picture)` : cards.length ? `${cards.length} card(s)` : 'no section scenes')
    const short = scenes.map((s, i) => ({ s, i })).filter(({ s, i }) => isCard(s) || chapterCard(s, i)).map(({ s }) => {
      const need = Math.max(2.5, 1.2 + 0.3 * nW(s.slide?.title)), hold = s.end - s.start
      return { s, need, hold }
    }).filter(x => x.hold + 0.05 < x.need)
    add(short.length ? 'fail' : 'pass', 'D39', 'section card hold', short.length ? `${short.length} card(s) held under max(2.5 s, 1.2 s + 0.3 s per title word)${short.slice(0, 6).map(x => `\n        ${x.s.slideId} at ${mmss(x.s.start)}: ${x.hold.toFixed(2)} s, needs ${x.need.toFixed(1)} s ("${String(x.s.slide?.title ?? '').slice(0, 40)}")`).join('')}${short.length > 6 ? `\n        ... +${short.length - 6} more` : ''}` : 'every card holds long enough')
  }
  // D40: scene changes animate; a cut is for a change of idea, not the default
  {
    const changes = scenes.slice(1).filter(s => !s.slide?.continues)
    const isCut = tr => tr === 'cut' || ['cut', 'picture-cut'].includes(tr?.name) || (tr?.name === 'crossfade-cut' && (tr.dur ?? 0.5) <= 0.1)
    const cuts = changes.filter(s => isCut(s.transition))
    if (!changes.length) add('not-run', 'D40', 'scene changes animate', 'fewer than two scenes')
    else add(cuts.length > changes.length / 2 ? 'warn' : 'pass', 'D40', 'scene changes animate', `${cuts.length} of ${changes.length} scene changes are cuts${cuts.length > changes.length / 2 ? '; scene changes animate (slide-fade or push-left), shared elements move from old to new; cut only on a change of idea' : ''}`)
  }
  // D41: readFloor never below the kit default without plan.json readFloorReason
  {
    const profile = plan?.profile ?? readJson(P('look.json'))?.profile
    const def = profile === 'silent' ? 1.2 : 2
    const low = scenes.filter(s => s.readFloor != null && +s.readFloor < def)
    const why = typeof plan?.readFloorReason === 'string' && plan.readFloorReason.trim()
    if (!scenes.length) add('not-run', 'D41', 'readFloor at the kit default', 'no plan.json scenes')
    else add(low.length ? (why ? 'warn' : 'fail') : 'pass', 'D41', 'readFloor at the kit default', low.length ? `${low.length} scene(s) set readFloor below ${def} s (${low.slice(0, 6).map(s => `${s.slideId}=${s.readFloor}`).join(', ')})${why ? `; reason given: "${why.slice(0, 120)}" (repeat it in the build report)` : '; remove it, or give plan.json readFloorReason and repeat it in the build report'}` : `no scene below ${def} s`)
  }
  // D41 dwell: after each build, the state holds 1.0 s + 0.3 s per new word + 0.5 s per new diagram node; 4 s for a screenshot or chart
  {
    const TEXT_KEYS = new Set(['text', 'rows', 'lines', 'words', 'label', 'items', 'messages', 'value', 'caption', 'name', 'title', 'term', 'definition', 'query', 'returnLabel', 'lead', 'sub', 'cards', 'tags'])
    const textsOf = (o, out = [], inText = false) => {
      if (typeof o === 'string') { if (inText) out.push(o) }
      else if (Array.isArray(o)) o.forEach(v => textsOf(v, out, inText))
      else if (o && typeof o === 'object') { if (['source', 'axis'].includes(o.role)) return out; for (const [k, v] of Object.entries(o)) if (k !== 'children') textsOf(v, out, inText || TEXT_KEYS.has(k)); for (const c of o.children ?? []) textsOf(c, out, false) }
      return out
    }
    const TEXTY = new Set(['text', 'lines', 'passage', 'textblock', 'quote', 'message'])
    const NOT_NODE = new Set(['links', 'line', 'arrow', 'pointer', 'focus', 'tool', 'marks', 'rect', 'circle', 'floor', 'seriesOpen', 'seriesClose'])
    const nodesOf = e => e.type === 'pictureGroup' ? (e.children ?? []).reduce((n, c) => n + nodesOf(c), 0)
      : TEXTY.has(e.type) || NOT_NODE.has(e.type) || ['source', 'axis'].includes(e.role) ? 0
      : ['tokens', 'cycle', 'stats', 'steps'].includes(e.type) ? Math.max(1, (e.items ?? e.nodes ?? []).length) : 1
    const SHOT = e => ['image', 'chart', 'plot', 'wordBars'].includes(e.type) || (e.type === 'photo' && /screen|capture|shot|page|fig|chart|table/i.test(String(e.src ?? ''))) || (e.children ?? []).some(SHOT)
    const short = []
    let checked = 0
    for (const s of narrated) {
      const fr = frameOf(s)
      if (!fr) continue
      checked++
      const builds = fr.builds ?? []
      const groups = new Map()   // time -> build indices arriving together
      builds.forEach((b, i) => { const t = s.units?.[i]?.t ?? (b.at == null ? null : s.start + b.at); if (t == null) return; const k = Math.round(t * 100) / 100; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i) })
      const times = [...groups.keys()].sort((a, b) => a - b)
      const stateAt = upTo => { const hidden = new Set(builds.slice(0, upTo + 1).flatMap(b => b.hide ?? [])); return [...(fr.elements ?? []), ...builds.slice(0, upTo + 1).flatMap(b => b.elements ?? [])].filter(e => !hidden.has(e.id)) }
      const events = [{ t: s.start, added: fr.elements ?? [], upTo: -1 }, ...times.map(t => ({ t, added: groups.get(t).flatMap(i => builds[i].elements ?? []), upTo: Math.max(...groups.get(t)) }))]
      let before = new Set()
      events.forEach((ev, j) => {
        const next = j + 1 < events.length ? events[j + 1].t : s.end
        const shown = new Set(textsOf(stateAt(ev.upTo)).map(x => x.trim().toLowerCase()))
        const fresh = [...new Set(textsOf(ev.added).map(x => x.trim().toLowerCase()))].filter(x => x && !before.has(x))
        before = shown
        const words = fresh.reduce((n, x) => n + nW(x), 0), nodes = ev.added.reduce((n, e) => n + nodesOf(e), 0)
        if (!ev.added.length && j === 0) return
        const need = Math.max(1.0 + 0.3 * words + 0.5 * nodes, ev.added.some(SHOT) ? 4 : 0), hold = next - ev.t
        if (hold + 0.05 < need) short.push({ id: s.slideId, at: ev.t, hold, need, words, nodes })
      })
    }
    short.sort((a, b) => (a.hold - a.need) - (b.hold - b.need))
    if (!checked) add('not-run', 'D41', 'dwell after each build', 'no frames in plan.json scenes')
    else add(short.length ? 'fail' : 'pass', 'D41', 'dwell after each build', short.length ? `${short.length} state(s) held under 1.0 s + 0.3 s per new word + 0.5 s per new node (4 s for a screenshot or chart); shortest against need:${short.slice(0, 8).map(x => `\n        ${x.id} ${mmss(x.at)}: ${x.hold.toFixed(2)} s, needs ${x.need.toFixed(1)} s (${x.words} new words, ${x.nodes} new nodes)`).join('')}${short.length > 8 ? `\n        ... +${short.length - 8} more` : ''}\n        pause the voice or merge builds` : `${checked} scene(s), every state holds long enough`)
  }
  // D43: no per-series helper library that bypasses kit elements (credits, "Illustration", raw arrows and boxes); an arrow helper that returns `links` with `head: true` is the kit element
  {
    const dir = P('frames-src')
    const files = existsSync(dir) ? readdirSync(dir).filter(f => /\.(mjs|js|cjs)$/.test(f)) : []
    const hits = []
    for (const f of files) {
      const src = readFileSync(path.join(dir, f), 'utf8')
      for (const m of src.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:const|let|var|function)\s+(cite|illustration|arrow|box)\b\s*(?:=|\()/g)) {
        const at = m.index + m[0].indexOf(m[1]), body = src.slice(at, at + 500).split(/\n(?=\s*(?:export\s+)?(?:const|let|var|function)\s)/)[0]
        const name = m[1], raw = /type\s*:\s*['"](?:marks|text|rect|line)['"]/.test(body) || (/type\s*:\s*['"]links['"]/.test(body) && !/head\s*:\s*true/.test(body)), source = /role\s*:\s*['"]source['"]/.test(body) || /\bcite\s*\(/.test(body)
        if (name === 'illustration' || (name === 'cite' && source) || (['arrow', 'box'].includes(name) && raw)) hits.push(`${f}: ${name}`)
      }
    }
    if (!files.length) add('not-run', 'D43', 'no helper library bypassing kit elements', 'no frames-src/')
    else add(hits.length ? 'fail' : 'pass', 'D43', 'no helper library bypassing kit elements', hits.length ? `${hits.join('; ')}: credits, "Illustration" labels, raw arrows and boxes come from kit elements (photo credit, pointer or links with head, box); a composition the kit lacks becomes a kit element` : `${files.length} file(s), none`)
  }
}

// 7. MP4
{
  let mp4 = mp4Arg ? path.resolve(mp4Arg) : null
  if (!mp4) {
    const c = [...(existsSync(proj) ? readdirSync(proj).filter(f => f.endsWith('.mp4')).map(f => P(f)) : []), ...(existsSync(P('renders')) ? readdirSync(P('renders')).filter(f => f.endsWith('.mp4')).map(f => P('renders', f)) : [])]
    const delivery = P('deliver')
    const deliverables = existsSync(delivery) ? readdirSync(delivery).filter(f => f.endsWith('.mp4')).map(f => path.join(delivery, f)) : []
    mp4 = deliverables.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] ?? c.find(f => /web/i.test(f)) ?? c.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] ?? null
  }
  const N = ['jump scan', 'loudness -16 LUFS', 'duration matches the plan', 'web file under 25 MB']
  if (!mp4 || !existsSync(mp4)) for (const c of N) add('not-run', 'D14', c, mp4 ? `${mp4} not found` : 'no MP4 given or found')
  else {
    const name = path.basename(mp4)
    // duration
    const pr = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4], 20000)
    const dur = pr.skipped ? NaN : parseFloat(pr.stdout)
    if (!Number.isFinite(dur)) add('not-run', 'D14', 'duration matches the plan', pr.skipped ?? 'ffprobe could not read the file')
    else if (!plan?.duration) add('not-run', 'D14', 'duration matches the plan', `${dur.toFixed(1)} s; no plan.json duration`)
    else add(Math.abs(dur - plan.duration) > 1.5 ? 'fail' : 'pass', 'D14', 'duration matches the plan', `${name} ${dur.toFixed(1)} s, plan ${plan.duration.toFixed(1)} s`)
    // size
    const mb = statSync(mp4).size / 1048576
    if (!/web/i.test(name)) add('not-run', 'D14', 'web file under 25 MB', `${name} (${mb.toFixed(1)} MB) is not named as a web encode`)
    else add(mb > 25 ? 'fail' : 'pass', 'D14', 'web file under 25 MB', `${mb.toFixed(1)} MB`)
    // loudness
    const lr = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', mp4, '-vn', '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], 70000)
    const lm = lr.skipped ? null : [...(lr.stderr || '').matchAll(/\bI:\s+(-?[\d.]+)\s+LUFS/g)].pop()
    if (!lm) add('not-run', 'D14', 'loudness -16 LUFS', lr.skipped ?? 'no integrated loudness in ffmpeg output (no audio track?)')
    else { const I = parseFloat(lm[1]); add(Math.abs(I + 16) > 0.5 ? 'fail' : 'pass', 'D14', 'loudness -16 LUFS', `${I.toFixed(1)} LUFS (allowed -16.5 to -15.5)`) }
    // Check the encoded picture independently of the cue list. The caption band
    // cannot make a frozen illustration count as motion.
    if (voiceWindows.length) {
      const freeze = await run('ffmpeg', ['-v', 'error', '-i', mp4, '-map', '0:v:0', '-an', '-vf',
        'scale=320:180,crop=320:162:0:0,freezedetect=n=0.0005:d=4.001,metadata=mode=print:file=-', '-f', 'null', '-'], 60000)
      if (freeze.skipped || freeze.status) add('not-run', 'N68', 'rendered visual cadence', freeze.skipped ?? `ffmpeg exit ${freeze.status}`)
      else {
        const holds = []
        let from = null
        const endHold = to => {
          for (const voice of voiceWindows) {
            const start = Math.max(voice.start, from), end = Math.min(voice.end, to)
            if (end - start > 4.000001) holds.push({ id: voice.id, start, len: end - start })
          }
          from = null
        }
        for (const [, marker, t] of freeze.stdout.matchAll(/lavfi\.freezedetect\.freeze_(start|end)=([\d.]+)/g)) {
          if (marker === 'start') from = Number(t)
          else if (from != null) endHold(Number(t))
        }
        if (from != null) endHold(Number.isFinite(dur) ? dur : plan.duration)
        holds.sort((a, b) => b.len - a.len)
        const longest = holds[0]
        add(longest?.len > 12.000001 ? 'fail' : longest ? 'warn' : 'pass', 'N68', 'rendered visual cadence',
          longest ? `${holds.length} near-static voiced hold(s) over 4 s; longest ${longest.len.toFixed(2)} s in ${longest.id} at ${longest.start.toFixed(2)} s` : 'no near-static voiced hold over 4 s in the encoded picture')
      }
    }
    // jump scan
    const cap = Math.min(110, Math.floor(left() / 1000) - 5)
    if (cap < 10) add('not-run', 'D14', 'jump scan', 'time budget used up')
    else {
      try {
        const r = await scanJumps(mp4, { maxSeconds: cap })
        const cutNames = new Set(['cut', 'picture-cut'])
        const cuts = scenes.slice(1).filter(s => cutNames.has(s.transition?.name ?? s.transition)).map(s => s.start)
        for (const s of scenes) {
          const fr = frameOf(s)
          fr?.builds?.forEach((b, i) => {
            if (b.cut === true) cuts.push(s.units?.[i]?.t ?? (b.at == null ? NaN : s.start + b.at))
          })
        }
        const unplanned = r.jumps.filter(j => !cuts.some(t => Math.abs(t - j.t) <= 0.15))
        const txt = `${r.jumps.length} hard jump(s) at ${r.scannedSeconds}s scanned${r.partial ? ' (PARTIAL, time cap)' : ''}${unplanned.length ? `; ${unplanned.length} not at a planned cut: ${unplanned.slice(0, 6).map(j => j.t.toFixed(2) + 's').join(', ')}` : ''}`
        add(r.partial || unplanned.length ? 'warn' : 'pass', 'D14', 'jump scan', txt)
      } catch (e) { add('not-run', 'D14', 'jump scan', e.message) }
    }
  }
}


// 7a. Sound on the picture's clock (D45) and no burned captions beside a caption track (D46). 12 Dec 2026: Day 12 v3 and v4
// went live with the first-cut voice (17:07) under a picture and captions timed to the paused voice (19:25), and with
// caption pills burned in although the player shows the .vtt. The duration check above read the container (picture) length and passed.
{
  const mp4 = videoArg ? path.resolve(videoArg) : mp4Arg ? path.resolve(mp4Arg) : null
  if (!mp4 || !existsSync(mp4)) { add('not-run', 'D45', 'sound on the picture clock', 'no MP4 given (--video)'); add('not-run', 'D46', 'no burned captions', 'no MP4 given (--video)') }
  else {
    const st = await run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,duration', '-of', 'csv=p=0', mp4], 20000)
    const lens = Object.fromEntries(lines(st.stdout).map(l => l.split(',')).map(([k, v]) => [k, parseFloat(v)]))
    const voice = plan?.audio ? P(plan.audio) : null
    const bad = []
    if (!(lens.audio > 0)) bad.push('no audio stream')
    else {
      if (Math.abs(lens.audio - lens.video) > 0.5) bad.push(`sound ${lens.audio.toFixed(2)} s, picture ${lens.video.toFixed(2)} s`)
      if (plan?.duration && Math.abs(lens.audio - plan.duration) > 0.5) bad.push(`sound ${lens.audio.toFixed(2)} s, plan ${plan.duration.toFixed(2)} s`)
    }
    let curve = ''
    if (voice && existsSync(voice) && lens.audio > 0) {
      try {
        const r = await syncCurve(mp4, voice, { maxLag: 20 })
        const off = r.windows.filter(w => w.offset != null && (Math.abs(w.offset) > 0.3 || w.r < 0.8))
        const mm = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
        if (off.length) bad.push(`${off.length} of ${r.windows.length} 30 s windows off the voice file ${plan.audio}: ${off.slice(0, 6).map(w => `${mm(w.t)} ${w.offset >= 0 ? '+' : ''}${w.offset.toFixed(2)} s r ${w.r}`).join(', ')}`)
        else curve = `; every 30 s window within 0.3 s of ${plan.audio} (r >= 0.8)`
      } catch (e) { bad.push(`sync curve: ${e.message}`) }
    } else curve = `; not compared with the voice file (${voice ? 'missing ' + plan.audio : 'plan.json has no audio'})`
    add(bad.length ? 'fail' : 'pass', 'D45', 'sound on the picture clock', bad.length ? bad.join('; ') + '\n        encode with the composition\'s own voice file (plan.audio), never a default path' : `sound ${lens.audio.toFixed(2)} s = picture ${lens.video.toFixed(2)} s${curve}`)
    try {
      const r = await captionPills(mp4)
      const track = readdirSync(path.dirname(mp4)).some(f => f.endsWith('.vtt'))
      const where = r.hits.slice(0, 6).map(h => `${Math.floor(h.t / 60)}:${String(h.t % 60).padStart(2, '0')}`).join(', ')
      if (!r.hits.length) add('pass', 'D46', 'no burned captions', `0 of ${r.samples} sampled frames have a caption pill`)
      else add(track ? 'fail' : plan?.burnedCaptions ? 'pass' : 'warn', 'D46', 'no burned captions', `${r.hits.length} of ${r.samples} sampled frames have a caption pill (${where}${r.hits.length > 6 ? ' ...' : ''})` +
        (track ? '; a .vtt ships next to the MP4, so the player shows these twice: build with NO_BURN=1 and draw no captions in overlays' : '; burned captions cannot be switched off: set plan.burnedCaptions: true only for a player without a caption track'))
    } catch (e) { add('not-run', 'D46', 'no burned captions', e.message) }
  }
}

// 7b. Frame fill (D34): kit/tools/fill-check.py on the render given with --video
if (videoArg) {
  const own = P('kit/tools/fill-check.py'), fallback = path.resolve(here, '../assets/kit/tools/fill-check.py')
  const tool = existsSync(own) ? own : fallback
  const mp4 = path.resolve(videoArg)
  if (!existsSync(mp4)) add('not-run', 'D34', 'frame fill', `${mp4} not found`)
  else if (!plan) add('not-run', 'D34', 'frame fill', 'no plan.json')
  else {
    const look = existsSync(P('look.json')) ? ['--look', P('look.json')] : []
    const r = await run('python3', ['-I', tool, mp4, '--plan', P('plan.json'), ...look], 150000)
    if (r.skipped || ![0, 1].includes(r.status)) add('not-run', 'D34', 'frame fill', r.skipped ?? (lines(r.stderr).slice(-1)[0] || `exit ${r.status}`))
    else {
      const out = lines(r.stdout), fails = out.filter(l => /^fail\b/.test(l)), sum = out.filter(l => /^checked\b/.test(l)).pop() ?? ''
      add(fails.length ? 'fail' : 'pass', 'D34', 'frame fill', `${sum}${fails.slice(0, 8).map(l => '\n        ' + l).join('')}${fails.length > 8 ? `\n        ... +${fails.length - 8} more: python3 kit/tools/fill-check.py ${path.basename(mp4)} --plan plan.json` : ''}`)
    }
  }
}

// 8. Companion
{
  if (!existsSync(P('companion.json'))) add('not-run', 'N63', 'companion page', 'no companion.json')
  else if (!existsSync(P('companion/index.html'))) add('fail', 'N63', 'companion page', 'companion/index.html is missing')
  else {
    const h = readFileSync(P('companion/index.html'), 'utf8'), miss = []
    if (!/<video\b|<iframe\b|<source\b|\.(mp4|webm)\b/i.test(h)) miss.push('video')
    if (!/chapter/i.test(h)) miss.push('chapters')
    if (!/transcript/i.test(h)) miss.push('transcript')
    add(miss.length ? 'fail' : 'pass', 'N63', 'companion page', miss.length ? `index.html lacks: ${miss.join(', ')}` : 'index.html has video, chapters and transcript')
  }
}

// 9. Banned credit and caption words (D38), always; then the project's own deny list
{
  const BANNED = /\billustrations?\b|\bschematic\b|context:|\bmotif\b|teaching example|\bday \d+\b/i
  const screenStrings = (o, out, f, k = '') => {
    if (typeof o === 'string') { if (!SKIP.has(k) && o.length > 1) out.push({ f, t: o }) }
    else if (Array.isArray(o)) o.forEach(v => screenStrings(v, out, f, k))
    else if (o && typeof o === 'object' && !['seriesOpen', 'seriesClose'].includes(o.type)) for (const [kk, v] of Object.entries(o)) screenStrings(v, out, f, kk)
    return out
  }
  const hay = [...frameFiles.flatMap(f => screenStrings(readJson(f), [], path.basename(f))), ...planTitles]
  if (!hay.length) add('not-run', 'D38', 'banned credit and caption words', 'no frames or titles')
  else {
    const hits = hay.filter(x => BANNED.test(x.t)).map(x => `"${x.t.slice(0, 50)}" in ${x.f}`)
    add(hits.length ? 'fail' : 'pass', 'D38', 'banned credit and caption words', hits.length ? `${hits.length} on-screen string(s) with production or framing wording (Illustration, schematic, context:, motif, teaching example, Day N): ${hits.slice(0, 5).join('; ')}${hits.length > 5 ? ` (+${hits.length - 5})` : ''}` : `${hay.length} string(s), none`)
  }
}
{
  const dl = P('prerelease-deny.txt')
  if (!existsSync(dl)) add('not-run', 'N78', 'private-string deny list', 'no prerelease-deny.txt in the project (optional)')
  else {
    const terms = lines(readFileSync(dl, 'utf8')).map(l => l.trim()).filter(l => !l.startsWith('#'))
    const hay = [...narrated.map(s => ({ f: `narration ${s.slideId}`, t: narrationOf(s) })), ...frameText, ...planTitles, ...chapterLines]
    const hits = []
    for (const term of terms) for (const x of hay) if (x.t.toLowerCase().includes(term.toLowerCase())) hits.push(`"${term}" in ${x.f}`)
    add(hits.length ? 'fail' : 'pass', 'N78', 'private-string deny list', hits.length ? hits.slice(0, 6).join('; ') + (hits.length > 6 ? ` (+${hits.length - 6})` : '') : `${terms.length} term(s), no hits`)
  }
}

// Output
const w = Math.max(...rows.map(r => r.rule.length))
console.log(`prerelease check: ${proj}${mp4Arg ? `  (mp4: ${mp4Arg})` : ''}`)
for (const r of rows) console.log(`${r.status.padEnd(8)}${r.rule.padEnd(w + 2)}${r.check}: ${r.detail}`)
const n = s => rows.filter(r => r.status === s).length
console.log(`\n${n('pass')} pass, ${n('warn')} warn, ${n('fail')} fail, ${n('not-run')} not run (${Math.round((Date.now() - t0) / 1000)} s)`)
console.log(`
Not checked automatically; look at these in the stills and the storyboard:
  N33, N68   every claim has a picture; a problem is shown as a problem (only the timing of visual events is checked)
  N5, N16    connector ends touch box edges and arrowheads are whole (lint covers position and style only)
  N44        he reviews the rendered draft in the review tool (a storyboard only when he asks; then only its freshness is checked)
  N50        bridges between sections read as a story (only the opening words are checked)
  N65, N73   the title page is a hook with one striking picture, not a slide heading
  N78        no private detail in pictures, screenshots, tabs, sidebars (the deny list covers text only)
  N87, N88   a relationship is drawn only when the narration states one
  D5, D6     facts are plain text; sequences get a step card
  D9-D12     highlight, quote, chat and stat look right in the stills
  N63        companion content quality: section steppers, links that seek the video
A warning needs one sentence in the build report. A fail blocks the release.`)
process.exit(n('fail') ? 1 : 0)
