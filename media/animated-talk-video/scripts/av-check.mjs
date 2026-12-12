#!/usr/bin/env node
// Sound-and-picture checks on an encoded MP4 (rules D45, D46; 12 Dec 2026, Day 12 v3/v4 shipped the first-cut voice
// under a picture timed to the paused voice, and burned caption pills that duplicated the player's own captions).
//   node tools/av-check.mjs sync <mp4> <voice> [--maxlag 90]   offset of the MP4's sound against the composition's voice, per 30 s window
//   node tools/av-check.mjs pills <mp4>          frames with a caption pill burned into the bottom band
// Library: import { syncCurve, captionPills } from './av-check.mjs'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const read = (args) => new Promise((resolve, reject) => {
  const p = spawn('ffmpeg', ['-v', 'error', ...args], { stdio: ['ignore', 'pipe', 'pipe'] })
  const out = []; let err = ''
  p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => { err += d })
  p.on('error', reject)
  p.on('close', c => c ? reject(Error(err.trim() || `ffmpeg exit ${c}`)) : resolve(Buffer.concat(out)))
})

// RMS envelope in 20 ms frames (50 per second) of the first audio stream, mono 8 kHz.
const RATE = 50
async function envelope(file) {
  const b = await read(['-i', file, '-map', '0:a:0', '-ac', '1', '-ar', '8000', '-f', 's16le', '-'])
  const s = new Int16Array(b.buffer, b.byteOffset, b.length >> 1), n = 8000 / RATE, env = new Float32Array(Math.floor(s.length / n))
  for (let i = 0; i < env.length; i++) { let a = 0; for (let j = i * n; j < (i + 1) * n; j++) a += s[j] * s[j]; env[i] = Math.sqrt(a / n) }
  return env
}

// For each WIN-second window of the MP4's sound, the lag (s) within ±MAXLAG at which it best matches the voice, and
// the normalised correlation there. Offset > 0: the MP4 plays that passage later than the voice file (picture and
// captions follow the voice file's clock, so the sound is out of step by that much).
export async function syncCurve(mp4, voice, { win = 30, maxLag = 20 } = {}) {
  const [a, v] = await Promise.all([envelope(mp4), envelope(voice)])
  const W = win * RATE, L = maxLag * RATE, out = []
  for (let s = 0; s + W <= a.length; s += W) {
    const seg = a.subarray(s, s + W); let ms = 0; for (const x of seg) ms += x; ms /= W
    let ss = 0; for (const x of seg) ss += (x - ms) ** 2
    if (ss / W < 1e4) { out.push({ t: s / RATE, offset: null, r: null }); continue }   // near silence: no evidence
    let best = { r: -2, lag: 0 }
    for (let lag = -L; lag <= L; lag++) {
      const o = s - lag; if (o < 0 || o + W > v.length) continue
      let mv = 0; for (let i = 0; i < W; i++) mv += v[o + i]; mv /= W
      let sxy = 0, syy = 0; for (let i = 0; i < W; i++) { const y = v[o + i] - mv; sxy += (seg[i] - ms) * y; syy += y * y }
      const r = syy ? sxy / Math.sqrt(ss * syy) : 0
      if (r > best.r) best = { r, lag }
    }
    out.push({ t: s / RATE, offset: best.r > -2 ? best.lag / RATE : null, r: best.r > -2 ? +best.r.toFixed(3) : null })
  }
  return { windows: out, mp4Seconds: a.length / RATE, voiceSeconds: v.length / RATE }
}

// Caption pills in the bottom band (y 950-1080 of 1080), sampled every `every` s at 480x270. The kit pill and the Astra
// stage pill are near-black (luma about 45; ink blue is about 85) on paper (about 239); D44 keeps every picture element above y 950, so a
// cluster of dark pixels centred in the band is a burned caption.
export async function captionPills(mp4, { every = 2 } = {}) {
  const W = 480, H = 270, y0 = 238, BH = H - y0
  const b = await read(['-i', mp4, '-map', '0:v:0', '-vf', `fps=1/${every},scale=${W}:${H},crop=${W}:${BH}:0:${y0},format=gray`, '-f', 'rawvideo', '-'])
  const size = W * BH, hits = []
  for (let f = 0; f * size < b.length; f++) {
    let n = 0, sx = 0, rows = 0
    for (let y = 0; y < BH; y++) {
      let r = 0
      for (let x = 0; x < W; x++) if (b[f * size + y * W + x] < 65) { r++; sx += x }
      n += r; if (r >= 20) rows++
    }
    // a pill is a filled block (about 18 rows here); a drawn line or a stroke is a few rows
    if (rows >= 8 && Math.abs(sx / n - W / 2) < 40) hits.push({ t: f * every, dark: n })
  }
  return { samples: Math.floor(b.length / size), hits }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, mp4, voice] = process.argv.slice(2)
  const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
  if (cmd === 'sync' && mp4 && voice) {
    const i = process.argv.indexOf('--maxlag'), r = await syncCurve(mp4, voice, { maxLag: i > 0 ? +process.argv[i + 1] : 20 })
    console.log(`MP4 sound ${r.mp4Seconds.toFixed(2)} s, voice ${r.voiceSeconds.toFixed(2)} s`)
    for (const w of r.windows) console.log(`${mmss(w.t)}  offset ${w.offset == null ? '   -  ' : (w.offset >= 0 ? '+' : '') + w.offset.toFixed(2) + ' s'}  r ${w.r ?? '-'}`)
  } else if (cmd === 'pills' && mp4) {
    const r = await captionPills(mp4)
    console.log(`${r.hits.length} of ${r.samples} sampled frames have a caption pill${r.hits.length ? ': ' + r.hits.slice(0, 12).map(h => mmss(h.t)).join(', ') : ''}`)
  } else { console.error('usage: av-check.mjs sync <mp4> <voice> | pills <mp4>'); process.exit(2) }
}
