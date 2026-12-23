#!/usr/bin/env node
// Turn a page that can draw any moment of a song into a film, stills or a check.
//
//   node render.mjs PAGE.html SONG WORDS.json OUT_FOLDER              the whole film
//   node render.mjs ... --from 40 --to 55                             one passage
//   node render.mjs ... --stills 12.4,31,58.2                         single pictures
//   node render.mjs ... --check 12.4,31,58.2                          is each picture always the same?
//   add --no-words for a clean picture, --size 960x540 for a quick draft
//
// The page must define window.draw(seconds, {words, showWords}) and may define a
// window.ready promise. Needs ffmpeg, and Playwright: npm i playwright && npx playwright install chromium
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const args = process.argv.slice(2), flags = {}
const files = []
while (args.length) {
  const a = args.shift()
  if (a === '--no-words') flags.clean = true
  else if (['--stills', '--check', '--from', '--to', '--size'].includes(a)) flags[a.slice(2)] = args.shift() ?? stop(`${a} needs a value`)
  else if (a.startsWith('--')) stop(`I do not know ${a}`)
  else files.push(a)
}
function stop(message) { console.error(message); process.exit(1) }
const [page, song, wordFile, outDir] = files
if (!outDir) stop('Usage: node render.mjs PAGE.html SONG WORDS.json OUT_FOLDER [--stills 1,2] [--check 1,2] [--from 1 --to 2] [--size 960x540] [--no-words]')

const FPS = 25
const [width, height] = (flags.size || '1920x1080').split('x').map(Number)
if (!(width > 0 && height > 0) || width % 2 || height % 2) stop('--size needs two even numbers, such as 960x540')
const words = JSON.parse(readFileSync(wordFile, 'utf8'))
checkWords(words)
const length = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', song])
const seconds = value => { const t = Number(value); return Number.isFinite(t) && t >= 0 && value !== '' ? t : stop(`${value} is not a time in seconds`) }
const times = list => list.split(',').map(seconds)
const from = seconds(flags.from ?? 0), to = Math.min(seconds(flags.to ?? length), length)
if (to <= from) stop('--to must be later than --from')
const stills = flags.stills && times(flags.stills), checks = flags.check && times(flags.check)
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch()
try {
  const tab = await browser.newPage({ viewport: { width, height } })
  const errors = []
  tab.on('pageerror', e => errors.push(e.message))
  const open = async () => {
    await tab.goto(pathToFileURL(resolve(page)).href)
    await tab.evaluate(async () => { await document.fonts.ready; await window.ready })
  }
  await open()
  const options = { words, showWords: !flags.clean }
  const picture = async (t, type = 'jpeg') => {
    await tab.evaluate(([t, o]) => window.draw(t, o), [t, options])
    if (errors.length) throw Error(`At ${t.toFixed(2)} s: ${errors[0]}`)
    return tab.screenshot(type === 'png' ? { type } : { type, quality: 95 })
  }
  if (stills) {
    for (const t of stills) writeFileSync(join(outDir, `still-${t.toFixed(2).padStart(7, '0')}.png`), await picture(t, 'png'))
  } else if (checks) await check(picture, open, checks)
  else await film(picture)
} finally { await browser.close() }

// A picture must depend on the time alone. Draw each one on a
// freshly opened page, then again after the second that leads up to it. A difference means that something remembers.
async function check(picture, open, list) {
  let bad = 0
  for (const t of list) {
    await open()
    const cold = await picture(t, 'png')
    for (let f = FPS; f > 0; f--) await picture(Math.max(0, t - f / FPS))
    const same = cold.equals(await picture(t, 'png'))
    console.log(`${t.toFixed(2)} s: ${same ? 'same' : 'DIFFERENT after playing up to it'}`)
    if (!same) bad++
  }
  if (bad) process.exitCode = 1
}

async function film(picture) {
  const target = join(outDir, flags.clean ? 'film-clean.mp4' : 'film.mp4')
  if (existsSync(target)) throw Error(`${target} exists. Use a new folder for each version.`)
  const unfinished = target.replace('.mp4', '.part.mp4')
  const frames = Math.round((to - from) * FPS)
  const encoder = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-ss', String(from), '-t', String(to - from), '-i', song, '-map', '0:v', '-map', '1:a:0',
    '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-crf', '19', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', unfinished],
    { stdio: ['pipe', 'inherit', 'inherit'] })
  const closed = once(encoder, 'close')
  for (let i = 0; i < frames; i++) {
    if (!encoder.stdin.write(await picture(from + i / FPS))) await once(encoder.stdin, 'drain')
    if (i % 250 === 0) console.log(`${i} of ${frames} pictures`)
  }
  encoder.stdin.end()
  if ((await closed)[0]) throw Error('ffmpeg failed')
  renameSync(unfinished, target)   // The final name appears only when the whole film is there.
  writeFileSync(join(outDir, 'captions.vtt'), captions(from, to))
  console.log(target)
}

function captions(from, to) {
  const stamp = t => new Date(Math.round(Math.max(0, t) * 1000)).toISOString().slice(11, 23)
  return 'WEBVTT\n\n' + words.filter(([end, , on]) => end > from && on[0] < to)
    .map(([end, line, on]) => `${stamp(on[0] - from)} --> ${stamp(Math.min(end, to) - from)}\n${line}\n`).join('\n')
}

// Each line is [end, "the words", [when each word starts]], all in seconds.
// Lines may overlap, as they do when one singer answers before another has finished.
function checkWords(lines) {
  let first = 0
  lines.forEach(([end, line, on], i) => {
    const where = `Line ${i + 1}, "${line}"`
    if (line.split(' ').length !== on.length) throw Error(`${where}: ${line.split(' ').length} words but ${on.length} times`)
    if (on[0] < first) throw Error(`${where}: starts before the line above it`)
    let last = first = on[0]
    for (const t of on) { if (!(t >= last)) throw Error(`${where}: ${t} comes after ${last} in the list`); last = t }
    if (end <= last) throw Error(`${where}: ends before its last word`)
  })
}
