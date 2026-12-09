#!/usr/bin/env node
// Runs the pinned HyperFrames CLI with telemetry, update checks and skill installs off.
// usage (from the project folder): node tools/hf.mjs check (HyperFrames check + the N32 empty-frame warnings from scenes.json + prerelease) | prerelease [--mp4 file] | snapshot [--at 4,17,36 | --scenes] | render [--wait] [--local] | status | doctor | <any hyperframes command>
//   snapshot --scenes   one still per scene at its "settled" time from scenes.json, into snaps/
//   render              renders on the Mac Studio (SSH alias bigmac) by default; log in render.log; returns at once.
//                       `status` shows the log tail. Add --wait to block (use only for short videos; keep any single wait under 4 minutes).
// Uses a project-local install (node_modules/hyperframes, version-checked) if there is one, else `npx --yes hyperframes@<PIN>`.
import { spawn, spawnSync } from 'node:child_process'
import { closeSync, existsSync, readFileSync, openSync, mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PIN = '0.8.214'
const proj = process.cwd()
const env = { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1', HYPERFRAMES_SKIP_SKILLS: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1' }
// Real Chrome is never used: point at chrome-headless-shell when one is cached (puppeteer or HyperFrames).
if (!env.HYPERFRAMES_BROWSER_PATH && process.env.CHROME_HEADLESS_SHELL) env.HYPERFRAMES_BROWSER_PATH = process.env.CHROME_HEADLESS_SHELL

function cli() {
  const local = path.join(proj, 'node_modules/hyperframes/package.json')
  if (existsSync(local)) {
    const v = JSON.parse(readFileSync(local, 'utf8')).version
    if (v !== PIN) console.error(`warn local hyperframes is ${v}, the kit is tested with ${PIN}`)
    const bin = path.join(proj, 'node_modules/.bin/hyperframes')
    if (existsSync(bin)) return [bin, []]
  }
  return ['npx', ['--yes', `hyperframes@${PIN}`]]
}
const [cmd, base] = cli()
const [sub, ...rest] = process.argv.slice(2)
if (!sub) { console.error('usage: node tools/hf.mjs check | prerelease | snapshot | render | status | doctor'); process.exit(1) }

const run = args => spawnSync(cmd, [...base, ...args], { stdio: 'inherit', env, cwd: proj }).status ?? 1

if (sub === 'telemetry-off') process.exit(run(['telemetry', 'disable']))
if (sub === 'snapshot') {
  let at = null, args = rest.filter(a => a !== '--scenes')
  if (rest.includes('--scenes')) {
    const sc = JSON.parse(readFileSync(path.join(proj, 'scenes.json'), 'utf8'))
    at = sc.map(s => s.settled).join(',')
    const mid = sc.slice(1).map(s => (s.start + (s.settle - s.start) / 2).toFixed(2))   // middle of each move
    if (rest.includes('--moves')) at += ',' + mid.join(',')
    args = args.filter(a => a !== '--moves')
  }
  if (!args.includes('-o')) args.push('-o', 'snaps')
  process.exit(run(['snapshot', ...(at ? ['--at', at] : []), ...args]))
}
const studio = 'bigmac'
const ssh = ['ssh', '-oBatchMode=yes', '-oConnectTimeout=8', '-oStrictHostKeyChecking=yes',
  '-oForwardAgent=no', '-oForwardX11=no', '-oClearAllForwardings=yes', '-oSendEnv=-*',
  '-oServerAliveInterval=15', '-oServerAliveCountMax=2']
const quote = value => "'" + value.replaceAll("'", "'\\''") + "'"
const rsync = ['-rt', '-e', ssh.join(' ')]

function transfer(args, step) {
  const result = spawnSync('rsync', [...rsync, ...args], { stdio: 'inherit' })
  if (result.status !== 0) throw new Error(`${step} failed (${result.error?.message ?? result.status ?? result.signal})`)
}

// A job created on the Studio must report failures there. Only a connection
// failure before the transfer can trigger a render on this machine.
function renderOnStudio(args, output) {
  const started = Date.now()
  const scratch = spawnSync(ssh[0], [...ssh.slice(1), studio, 'mktemp -d /tmp/hyperframes.XXXXXXXX'], { encoding: 'utf8' })
  if (scratch.status !== 0) {
    const diagnostic = scratch.stderr?.trim() || scratch.error?.message || String(scratch.status)
    const unreachable = /Could not resolve hostname|Connection (timed out|refused)|No route to host|Network is unreachable|Operation timed out/i
    if (scratch.status === 255 && unreachable.test(diagnostic)) {
      console.error(`WARNING: Mac Studio is unreachable. Rendering LOCALLY on this machine.\n${diagnostic}`)
      return run(['render', ...args, '-o', output])
    }
    throw new Error(`Mac Studio SSH setup failed: ${diagnostic}`)
  }

  const workspace = scratch.stdout.trim()
  if (!/^\/tmp\/hyperframes\.[A-Za-z0-9]{8}$/.test(workspace)) throw new Error('Unexpected Mac Studio scratch path')
  console.log(`Rendering on Mac Studio (${studio}); scratch: ${workspace}`)
  let staging
  try {
    transfer([
      '--links', '--safe-links',
      ...['/renders/', '/deliver/', '/review/', '/snaps/', '/storyboard-stills/', '/render.log',
        'node_modules/', '.*', '*.pem', '*.key', 'auth.json', 'cookies.txt'].map(pattern => `--exclude=${pattern}`),
      '--', proj + '/', `${studio}:${workspace}/project/`
    ], 'Project upload')

    console.log('Project uploaded; starting HyperFrames on Mac Studio')
    const video = 'video' + (path.extname(output) || '.mp4')
    const remoteRender = [
      'set -e',
      'export PATH=/opt/homebrew/bin:/usr/local/bin:$PATH',
      'node -e \'if (+process.versions.node.split(".")[0] < 22) process.exit(1)\'',
      'command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null || { echo "Mac Studio needs ffmpeg and ffprobe" >&2; exit 1; }',
      `cd ${quote(workspace + '/project')}`,
      `export TMPDIR=${quote(workspace)}`,
      'export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_SKIP_SKILLS=1 HYPERFRAMES_NO_UPDATE_CHECK=1',
      'if [ -f package-lock.json ]; then npm ci --no-audit --no-fund --loglevel=error; fi',
      `mkdir -p ${quote(workspace + '/output')}`,
      'if [ -x node_modules/.bin/hyperframes ]; then set -- node_modules/.bin/hyperframes; ' +
        `else set -- npx --yes hyperframes@${PIN}; fi`,
      `"$@" render ${[...args, '-o', workspace + '/output/' + video].map(quote).join(' ')}`,
      'for caption in captions.vtt captions.srt; do',
      `  if [ -f "$caption" ]; then cp "$caption" ${quote(workspace + '/output')}/; fi`,
      'done'
    ].join('\n')
    const render = spawnSync(ssh[0], [...ssh.slice(1), studio, remoteRender], { stdio: 'inherit' })
    if (render.status !== 0) throw new Error(`Mac Studio render failed (${render.error?.message ?? render.status ?? render.signal})`)

    mkdirSync(path.dirname(output), { recursive: true })
    staging = mkdtempSync(path.join(path.dirname(output), '.hf-download-'))
    transfer(['--', `${studio}:${workspace}/output/`, staging + '/'], 'Render download')
    const rendered = path.join(staging, video)
    if (!statSync(rendered).size) throw new Error('Mac Studio returned an empty render')
    for (const ext of ['.vtt', '.srt']) {
      const caption = path.join(staging, 'captions' + ext)
      if (existsSync(caption)) renameSync(caption, path.join(path.dirname(output), path.parse(output).name + ext))
    }
    renameSync(rendered, output)
  } finally {
    if (staging) rmSync(staging, { recursive: true, force: true })
    const cleanup = spawnSync(ssh[0], [...ssh.slice(1), studio, `rm -rf -- ${quote(workspace)}`], { stdio: 'inherit' })
    if (cleanup.status !== 0) console.error(`WARNING: Could not remove Mac Studio scratch ${workspace}`)
  }
  console.log(`Mac Studio render returned to ${output} in ${((Date.now() - started) / 1000).toFixed(1)}s`)
  return 0
}

if (sub === 'render') {
  if (rest.includes('--help') || rest.includes('-h')) process.exit(run(['render', '--help']))
  const wait = rest.includes('--wait')
  const local = rest.includes('--local')
  const args = []
  let output = `renders/${path.basename(proj)}.mp4`
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]
    if (arg === '--local' || arg === '--wait') continue
    if (arg === '-o' || arg === '--output' || arg.startsWith('--output=')) {
      output = arg.startsWith('--output=') ? arg.slice('--output='.length) : rest[++i]
      if (!output || output.startsWith('-')) {
        console.error('Render output requires a file path')
        process.exit(1)
      }
    } else args.push(arg)
  }
  mkdirSync(path.join(proj, 'renders'), { recursive: true })
  if (wait) {
    try {
      process.exit(local ? run(['render', ...args, '-o', output]) : renderOnStudio(args, path.resolve(output)))
    } catch (error) {
      console.error(error.message)
      process.exit(1)
    }
  }
  const log = openSync(path.join(proj, 'render.log'), 'w')
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'render', '--wait', ...rest], {
    cwd: proj, env: { ...env, HYPERFRAMES_RENDER_DETACHED: '1' }, detached: true, stdio: ['ignore', log, log]
  })
  closeSync(log)
  child.unref()
  console.log(`render started (pid ${child.pid}); log: render.log; output: ${output}\ncheck with: node tools/hf.mjs status`)
  process.exit(0)
}
if (sub === 'status') {
  const p = path.join(proj, 'render.log')
  if (!existsSync(p)) { console.log('no render.log'); process.exit(0) }
  console.log(readFileSync(p, 'utf8').split('\n').slice(-15).join('\n'))
  process.exit(0)
}
// Known HyperFrames lint codes that do not apply to this kit's design: shown as one line, not 12 repeated warnings (nothing is hidden).
// nested_structure_needs_subcomposition: every kit scene is a div with child elements inside one root timeline (one GSAP timeline, one
// shared clock for scenes, builds and captions); HyperFrames wants each scene in its own data-composition-src file. Splitting would give each
// scene its own timeline and break the cross-scene moves, so the kit keeps one composition. The timeline panel shows one row per scene either way.
const silent = (() => { try { return JSON.parse(readFileSync(path.join(proj, 'plan.json'), 'utf8')).profile === 'silent' || JSON.parse(readFileSync(path.join(proj, 'look.json'), 'utf8')).profile === 'silent' } catch { return false } })()
// Under the silent profile (D16) short step cards use a 1.2 s floor; HyperFrames' own line_unread floor (0.5 s + 0.3 s a word) is not configurable, so only lines held >= 1.2 s are listed as known; film_silent is the point of a silent film.
const KNOWN = {
  nested_structure_needs_subcomposition: [() => true, 'kit scenes are nested divs in one root timeline by design (shared clock for moves, builds, captions)'],
  ...(silent ? {
    line_unread: [t => +(t.match(/on screen ([\d.]+) s/)?.[1] ?? 0) >= 1.2, 'silent profile (D16): short step cards are held 1.2 s or more; the HyperFrames floor cannot be tuned'],
    film_silent: [() => true, 'silent profile (D16): the film is silent on purpose']
  } : {})
}
function runCheck(args) {
  const r = spawnSync(cmd, [...base, ...args], { env, cwd: proj, encoding: 'utf8', maxBuffer: 1 << 28 })
  const out = (r.stdout ?? '') + (r.stderr ?? ''), lines = out.split('\n'), keep = [], seen = {}
  const at = []   // keep-index where a finding was dropped: its section's count line is the next one
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*⚠ (\w+):/)
    if (m && KNOWN[m[1]]?.[0](lines[i])) {
      seen[m[1]] = (seen[m[1]] ?? 0) + 1; at.push(keep.length)
      while (i + 1 < lines.length && /^\s{4}\S/.test(lines[i + 1])) i++
      continue
    }
    keep.push(lines[i])
  }
  for (const p of at) { const k = keep.findIndex((l, j) => j >= p && /\d+ warning\(s\)/.test(l)); if (k >= 0) keep[k] = keep[k].replace(/(\d+) warning\(s\)/, (_, n) => `${Math.max(0, n - 1)} warning(s)`) }
  console.log(keep.join('\n').replace(/\n+$/, ''))
  for (const [k, n] of Object.entries(seen)) console.log(`known    ${k} x${n}: ${KNOWN[k][1]}`)
  return r.status ?? 1
}
if (sub === 'check') {
  const code = runCheck(['check', ...rest])
  // N32 empty-frame check (build-video writes scenes.json `sparse`): warnings only, they never fail the check
  const sj = path.join(proj, 'scenes.json')
  if (existsSync(sj)) {
    const bad = JSON.parse(readFileSync(sj, 'utf8')).filter(s => s.sparse)
    for (const s of bad) console.log(`warn ${s.id} (${s.slideId ?? s.layout}): EMPTY FRAME (N32) ${s.sparse}`)
    console.log(bad.length ? `${bad.length} scene(s) nearly empty while the voice runs: illustrate them (frame JSON / widget) or merge them` : 'empty-frame check: ok')
  }
  // D14 pre-release gate: runs after the HyperFrames check unless prerelease.mjs itself called this check (PRERELEASE_INNER)
  if (!process.env.PRERELEASE_INNER) {
    console.log('\n--- prerelease ---')
    const pr = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'prerelease.mjs'), proj], { stdio: 'inherit', env: { ...env, PRERELEASE_HF_STATUS: String(code) }, cwd: proj }).status ?? 1
    process.exit(code || pr)
  }
  process.exit(code)
}
if (sub === 'prerelease') process.exit(spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'prerelease.mjs'), proj, ...rest], { stdio: 'inherit', env, cwd: proj }).status ?? 1)
process.exit(run([sub, ...rest]))
