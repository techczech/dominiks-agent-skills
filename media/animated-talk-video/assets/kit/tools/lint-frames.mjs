#!/usr/bin/env node
// Frame lint: reads frames/*.json (and plan.json for build times when present) and reports the screen defects Dominik keeps finding,
// before a video goes out. Each line: `error|warn  <frame>  <element>  <rule> (D.., N..): message`. Exit 1 on any error.
//
//   node kit/tools/lint-frames.mjs <project-or-frames-dir> [--rules]
//
// Geometry comes from templates/_geom.mjs (the same numbers the kit draws with); text width is an estimate, so checks keep a small margin.
// Sizes are rendered sizes: text and strokes are measured in the kit's own SVG with their group transforms, times the camera scale of each
// state (frame `view`, then the latest build `view`: 1920 / view.w). D33-D43 are the 11 Dec 2026 rules (Day 12 v2 audit).
// Rules are written D<n> (the 13 Nov 2026 consolidation plan decisions); N<n> are the older motion-principles ids where the plan names them.
// A `_lint-skip.json` in the frames directory ({ "skip": { "file.json": "why" } }) leaves out frames kept only as legacy examples; they are listed.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bbox, twEst } from '../templates/_geom.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const target = args.find(a => !a.startsWith('--'))
if (!target) { console.error('usage: node lint-frames.mjs <project-or-frames-dir> [--rules]'); process.exit(2) }

// ---------------------------------------------------------------- rule table
const RULES = {
  'text-floor': ['D33', 'D1 N22', 'text below its floor at its rendered size (camera `view` and group scales applied): body and prose 60 px, labels and pills 52, other text 44 (axis, text in pictures), credits 28'],
  'text-target': ['D33', '', 'the largest text on a content state is under 72 px while the state holds 30 words or fewer'],
  'credit': ['D38', 'N59', 'production wording on screen ("Illustration", "schematic", "context:", "motif", "teaching example", "Day N"); a credit outside the bottom-right slot or over 8 words (errors); a repeated or crowded credit (warn)'],
  'box-style': ['D36', 'D2', 'a box holding text with under 10% accent tint (and not the look\'s tint) or a border under 3 px'],
  'label-gap': ['D42', '', 'label under 24 px from another label, or under 20 px from a panel it is not in'],
  'bold-body': ['D1', 'N22', 'bold text over three words'],
  'slide-shape': ['D4', 'N54', 'a heading above bullets or stacked short lines'],
  'repeated-icon': ['D21', '', 'one icon appears in more than three distinct placements'],
  'icon-card-layout': ['D21', '', 'more than 40% of picture states or running time uses an icon and a short label'],
  'large-svg-text': ['D13', 'N54', 'an image covering over 40% of the frame contains SVG text'],
  'whole-screen-image': ['D13', 'N54', 'a near-full-frame image replaces the entire composition'],
  'label-size': ['D1', 'N35', 'label in a box below 44 px'],
  'text-padding': ['D2', 'N22', 'text closer than 28 px to the border of the box that holds it'],
  'overlap': ['D3', '', 'an element runs into another element\'s text'],
  'edge-crosses-text': ['D3 D42', '', 'a box, window, highlight or `marks` box edge cuts through another element\'s text'],
  'connector-clearance': ['D7', '', 'text or icon within 16 px of a connector it is not the end of'],
  'measure': ['D19', '', 'a text box wider than 1400 px (about 60-70 characters a line is the measure; centre a narrower block)'],
  'heading': ['D4', 'N54 N56', 'a heading on a screen (top-left title, accent bar over a heading, key phrase)'],
  'raw-highlight': ['D13 D9', '', 'a no-fill rounded rect used as a highlight: use `focus`'],
  'highlight-clearance': ['D9 D42', '', 'highlight, no-fill rect or `marks` box edge under 24 px from what it frames'],
  'raw-quote': ['D13 D10', 'N29', 'quote drawn from raw text, icon or box: use `quote`'],
  'raw-polyline': ['D13 D7', '', 'lines and arrows chained into a polyline: use `cycle` (or one straight connector)'],
  'arrow-style': ['D37', 'D8', 'an arrow under 6 px or over 10 px wide rendered, red, or long and diagonal (errors); under 80 px long (warn)'],
  'arrow-dashed': ['D8', '', 'dashed connector (only a tool call is dashed)'],
  'focus-fast': ['D9', '', 'more than one highlight change within 2 s'],
  'focus-repeat': ['D9', '', 'the same target highlighted twice in a row'],
  'focus-only': ['D9', '', 'highlight on the only content on the screen'],
  'too-many': ['N49', 'N49', 'more than five content elements on one screen at once'],
  'relation-facts': ['D5', 'N87 N88', 'a relationship drawing of names, organisations or dates: plain text instead'],
  'unknown-type': ['', '', 'unknown element type'],
  'render': ['', '', 'the frame does not render'],
  'kit-warning': ['', '', 'warning from the kit while drawing'],
  'bad-json': ['', '', 'the file is not valid JSON']
}
if (args.includes('--rules')) { for (const [k, [d, n, t]] of Object.entries(RULES)) console.log(`${k.padEnd(20)} ${d.padEnd(7)} ${n.padEnd(8)} ${t}`); process.exit(0) }

// ---------------------------------------------------------------- geometry helpers
const inset = ([x, y, w, h], d) => [x + d, y + d, Math.max(0, w - 2 * d), Math.max(0, h - 2 * d)]
const R = t => [t.x, t.y, t.w, t.h]
// a text box for the checks: the width estimate runs 5-20% high, so shrink it toward its anchor and trim the line's empty top and bottom
const TR = t => { const w = t.w * 0.9, x = t.anchor === 'middle' ? t.x + (t.w - w) / 2 : t.anchor === 'end' ? t.x + t.w - w : t.x; return [x, t.y + t.size * 0.1, w, t.size * 0.85] }
const hit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]
const inside = (inner, outer, tol = 0) => inner[0] >= outer[0] - tol && inner[1] >= outer[1] - tol && inner[0] + inner[2] <= outer[0] + outer[2] + tol && inner[1] + inner[3] <= outer[1] + outer[3] + tol
const area = b => b[2] * b[3]
const centre = b => [b[0] + b[2] / 2, b[1] + b[3] / 2]
const pt = (p, b) => p[0] >= b[0] && p[0] <= b[0] + b[2] && p[1] >= b[1] && p[1] <= b[1] + b[3]
function dPtSeg(p, s) {
  const [x1, y1, x2, y2] = s, dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / l2)) : 0
  return Math.hypot(p[0] - (x1 + t * dx), p[1] - (y1 + t * dy))
}
const ccw = (a, b, c) => (c[1] - a[1]) * (b[0] - a[0]) > (b[1] - a[1]) * (c[0] - a[0])
const segX = (s, t) => { const a = [s[0], s[1]], b = [s[2], s[3]], c = [t[0], t[1]], d = [t[2], t[3]]; return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d) }
function dSegRect(s, b) {
  if (pt([s[0], s[1]], b) || pt([s[2], s[3]], b)) return 0
  const [x, y, w, h] = b, edges = [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]]
  if (edges.some(e => segX(s, e))) return 0
  return Math.min(...edges.map(e => Math.min(dPtSeg([s[0], s[1]], e), dPtSeg([s[2], s[3]], e), dPtSeg([e[0], e[1]], s), dPtSeg([e[2], e[3]], s))))
}
const num = n => Math.round(n)
const rectGap = (a, b) => Math.hypot(Math.max(0, a[0] - (b[0] + b[2]), b[0] - (a[0] + a[2])), Math.max(0, a[1] - (b[1] + b[3]), b[1] - (a[1] + a[3])))
const nWords = s => String(s ?? '').trim().split(/\s+/).filter(Boolean).length

// ---------------------------------------------------------------- camera (D33, D34): a frame or a build may set `view: {x, y, w, h}`,
// the SVG viewBox; the output stays 1920x1080, so everything inside renders at 1920 / view.w (meet: the smaller of the two ratios).
const FULL = { x: 0, y: 0, w: 1920, h: 1080 }
const okView = v => (v && v.w > 0 && v.h > 0 ? { x: v.x ?? 0, y: v.y ?? 0, w: v.w, h: v.h } : null)
// state k = -1 is the base; the view in force is the latest build `view` up to k, else the frame `view`
function viewAt(frame, k) { let v = okView(frame.view) ?? FULL; for (let i = 0; i <= k; i++) { const b = okView(frame.builds?.[i]?.view); if (b) v = b } return v }
const camScale = v => Math.min(1920 / v.w, 1080 / v.h)
const toOut = (v, x, y) => { const s = camScale(v); return [(x - v.x) * s + (1920 - v.w * s) / 2, (y - v.y) * s + (1080 - v.h * s) / 2] }
const outBox = (v, b) => { const [x, y] = toOut(v, b[0], b[1]), s = camScale(v); return [x, y, b[2] * s, b[3] * s] }

// ---------------------------------------------------------------- SVG text with its transforms (text inside pictures, groups and poses)
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]
const ID = [1, 0, 0, 1, 0, 0]
function parseTransform(s) {
  let m = ID
  for (const [, fn, args] of String(s ?? '').matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const a = args.split(/[\s,]+/).filter(Boolean).map(Number)
    let n = null
    if (fn === 'translate') n = [1, 0, 0, 1, a[0] ?? 0, a[1] ?? 0]
    else if (fn === 'scale') n = [a[0] ?? 1, 0, 0, a[1] ?? a[0] ?? 1, 0, 0]
    else if (fn === 'rotate') { const r = (a[0] ?? 0) * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r), cx = a[1] ?? 0, cy = a[2] ?? 0; n = mul(mul([1, 0, 0, 1, cx, cy], [c, sn, -sn, c, 0, 0]), [1, 0, 0, 1, -cx, -cy]) }
    else if (fn === 'matrix' && a.length === 6) n = a
    if (n) m = mul(m, n)
  }
  return m
}
const applyM = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
const mScale = m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1
const poseMatrix = (p = {}) => { const { x = 0, y = 0, s = 1, angle = 0, cx = 0, cy = 0, sx = s, sy = s } = p; return parseTransform(`translate(${x} ${y}) rotate(${angle} ${cx} ${cy}) scale(${sx} ${sy})`) }
const mBox = (m, [x, y, w, h]) => { const c = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => applyM(m, a, b)); const xs = c.map(p => p[0]), ys = c.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] }
const attrOf = (a, k) => a.match(new RegExp(`(?:^|\\s)${k}="([^"]*)"`))?.[1]
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&#8220;/g, '“').replace(/&amp;/g, '&')
// every <text> in an SVG string: size and position on the 1920x1080 canvas after the group transforms above it
function svgTexts(svg) {
  const out = [], stack = [ID]
  for (const m of svg.matchAll(/<g\b([^>]*?)(\/?)>|<\/g>|<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    if (m[0] === '</g>') { if (stack.length > 1) stack.pop(); continue }
    if (m[0].startsWith('<g')) { if (!m[2]) stack.push(mul(stack.at(-1), parseTransform(attrOf(m[1], 'transform')))); continue }
    const a = m[3], M = mul(stack.at(-1), parseTransform(attrOf(a, 'transform')))
    const text = unesc(m[4].replace(/<[^>]+>/g, '')).trim()
    if (!text) continue
    const authored = Number(attrOf(a, 'font-size') ?? a.match(/font-size:\s*([\d.]+)/)?.[1] ?? 16)
    const [x, base] = applyM(M, Number(attrOf(a, 'x') ?? 0), Number(attrOf(a, 'y') ?? 0))
    out.push({ text, size: authored * mScale(M), x, base, anchor: attrOf(a, 'text-anchor') ?? 'start', role: attrOf(a, 'data-text-role'), weight: attrOf(a, 'font-weight') })
  }
  return out
}
// a text's box on the canvas (the width estimate runs high, so 0.9 of it; the line's empty top and bottom trimmed, as TR below)
function textBox(t) {
  const w = 0.9 * twEst(t.text, t.size), x = t.anchor === 'middle' ? t.x - w / 2 : t.anchor === 'end' ? t.x - w : t.x
  return [x, t.base - 0.7 * t.size, w, 0.85 * t.size]
}
// D33 text classes and floors (rendered px on the 1920 canvas). Credits (role "source") have their own 28 px (D38).
const FLOOR = { body: 60, label: 52, other: 44, axis: 44, source: 28 }
const BODY_T = new Set(['passage', 'textblock', 'quote', 'chat', 'mockChat', 'message', 'lines', 'scriptPage'])
const SCREEN_T = new Set(['step', 'steps', 'seriesOpen', 'seriesClose'])
const PANEL_T = new Set(['box', 'tagged', 'relate', 'transform', 'cycle', 'tokens', 'stats', 'stat', 'chip', 'tag', 'badge', 'logoCard', 'logoRow'])
// body = prose: a text element of six words or more, or a prose element (passage, textblock, chat ...) holding eight words or more
function textClass(type, t, biggest, screen, pieceWords) {
  if (t.role === 'source') return 'source'
  if (t.role === 'axis') return 'axis'
  if (SCREEN_T.has(type) || (screen && ['text', 'textblock', 'lines'].includes(type))) return 'other'
  if (type === 'tokens' && t.role === 'token-id') return 'other'
  if (PANEL_T.has(type)) return 'label'
  if (BODY_T.has(type)) return t.size < 0.8 * biggest ? 'other' : pieceWords >= 8 ? 'body' : 'label'   // smaller: a quote's source line, a chat window's title
  if (type === 'text') return nWords(t.text) >= 6 ? 'body' : 'label'
  return 'other'
}
// D38: words that never go on screen (production wording, framing captions). The series cards' "Day N of M" masthead is exempt.
const BANNED = /\billustrations?\b|\bschematic\b|context:|\bmotif\b|teaching example|\bday \d+\b/i
// colours (D36 box style): a fill's strength as a tint of the nearest accent over the paper, 0-1, times its alpha
let DRAW = null
try { DRAW = await import('../templates/_draw.mjs') } catch { /* no kit beside this file */ }

// ---------------------------------------------------------------- load
function findDirs(p) {
  const abs = path.resolve(p)
  const fr = path.join(abs, 'frames')
  const framesDir = fs.existsSync(fr) && fs.statSync(fr).isDirectory() ? fr : abs
  const planPath = [path.join(abs, 'plan.json'), path.join(path.dirname(framesDir), 'plan.json')].find(fs.existsSync)
  return { project: framesDir === abs ? path.dirname(framesDir) : abs, framesDir, planPath }
}
const { project, framesDir, planPath } = findDirs(target)
let TYPES = null
try { TYPES = (await import('../templates/_frame.mjs')).TYPES } catch { /* the kit's drawing code is not beside this file; skip the render check */ }
let frameToSvg = null
try { frameToSvg = (await import('../templates/_frame.mjs')).frameToSvg } catch { /* as above */ }
let look = {}
for (const lp of [path.join(project, 'look.json'), path.join(framesDir, '..', 'look.json')]) if (fs.existsSync(lp)) { try { look = JSON.parse(fs.readFileSync(lp, 'utf8')) } catch { /* ignore */ } break }
const iconSets = look.iconSets ? path.resolve(project, look.iconSets) : undefined
const NAMED = () => ({ ink: DRAW?.INK, paper: DRAW?.PAPER, teal: DRAW?.GREEN, tint: DRAW?.GT, umber: '#8b5629', warm: '#ebd5ad', muted: '#6b655b', hair: '#bfb6a7', error: '#a8321e', white: '#ffffff' })
function rgba(c) {
  c = String(c ?? '').trim()
  if (!c || /^(none|clear|transparent)$/i.test(c)) return null
  c = NAMED()[c] ?? c
  let m
  if ((m = /^#([0-9a-f]{3})$/i.exec(c))) return [...m[1]].map(h => parseInt(h + h, 16)).concat(1)
  if ((m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c))) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)).concat(m[2] ? parseInt(m[2], 16) / 255 : 1)
  if ((m = /^rgba?\(([^)]+)\)$/i.exec(c))) { const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v[3] ?? 1] }
  return null
}
function tintOf(fill, opacity = 1) {
  const c = rgba(fill), p = rgba(look.paper ?? DRAW?.PAPER)
  if (!c || !p) return 0
  let best = 0
  for (const a of [...Object.values(look.accents ?? {}), DRAW?.GREEN, DRAW?.ORANGE].map(rgba).filter(Boolean)) {
    const d = [0, 1, 2].map(i => a[i] - p[i]), v = [0, 1, 2].map(i => c[i] - p[i]), l2 = d.reduce((s, x) => s + x * x, 0)
    if (l2) best = Math.max(best, Math.min(1, d.reduce((s, x, i) => s + x * v[i], 0) / l2))
  }
  return best * c[3] * opacity
}
const isLookTint = fill => { const c = rgba(fill); return !!c && c[3] > 0.95 && [...Object.values(look.tints ?? {}), DRAW?.GT].some(t => { const u = rgba(t); return u && [0, 1, 2].every(i => Math.abs(u[i] - c[i]) <= 3) }) }

let skip = {}
const skipFile = path.join(framesDir, '_lint-skip.json')
if (fs.existsSync(skipFile)) skip = JSON.parse(fs.readFileSync(skipFile, 'utf8')).skip ?? {}
const files = fs.readdirSync(framesDir).filter(f => f.endsWith('.json') && !f.startsWith('_')).sort()
let plan = null
if (planPath) { try { plan = JSON.parse(fs.readFileSync(planPath, 'utf8')) } catch { /* ignore */ } }
const sceneOf = id => plan?.scenes?.find(s => (s.slideId ?? s.slide?.id) === id)

const out = []   // { level, frame, el, rule, msg }
const projectCredits = []   // { frame, text, key }: the same credit in more than one frame of a section warns (D38)
// a box for clearance checks: the kit geometry, else the element's own x, y, w, h (pictures), through a pictureGroup's pose
function looseBox(it) {
  const big = b => b[2] >= 1800 && b[3] >= 1000
  if (it.g && it.g.w > 0 && it.g.h > 0 && it.g.kind !== 'scenery') { const b = R(it.g); return big(b) ? null : b }
  const own = e => [e.x, e.y, e.w, e.h].every(Number.isFinite) && e.w > 0 && e.h > 0 ? [e.x, e.y, e.w, e.h] : null
  if (it.e.type === 'pictureGroup') {
    const m = poseMatrix(it.e.pose), bs = (it.e.children ?? []).map(own).filter(Boolean).map(b => mBox(m, b))
    if (!bs.length) return null
    const x = Math.min(...bs.map(b => b[0])), y = Math.min(...bs.map(b => b[1])), b = [x, y, Math.max(...bs.map(b => b[0] + b[2])) - x, Math.max(...bs.map(b => b[1] + b[3])) - y]
    return big(b) ? null : b
  }
  const b = own(it.e)
  return b && !big(b) ? b : null
}
const report = (level, frame, el, rule, msg) => out.push({ level, frame, el: el ?? '-', rule, msg })
const iconPlacements = new Map()
const pictureStates = { total: 0, cards: 0, seconds: 0, cardSeconds: 0 }

function checkIconUse(fid, frame, states) {
  for (const state of states) {
    for (const { id, e } of state) {
      if (typeof e.icon !== 'string') continue
      if (!iconPlacements.has(e.icon)) iconPlacements.set(e.icon, new Map())
      // A held icon is one placement, even when neighbouring elements build or disappear.
      iconPlacements.get(e.icon).set(`${fid}/${id}`, fid)
    }
  }

  const scene = sceneOf(fid)
  const builds = frame.builds ?? []
  const times = [0, ...builds.map((build, i) => buildTime(frame, build, i)), scene ? scene.end - scene.start : null]
  states.forEach((state, index) => {
    const visible = state.filter(({ e }) => !['source', 'axis'].includes(e.role))
    if (!visible.length) return
    const content = visible.filter(isContent)
    const label = content.length === 1 ? content[0] : null
    const wordCount = label?.g.textBoxes.map(t => t.text).join(' ').trim().split(/\s+/).filter(Boolean).length ?? 0
    const hasShortLabel = wordCount > 0 && wordCount <= 10
    const iconCard = hasShortLabel && ['text', 'lines', 'textblock'].includes(label.e.type)
      && visible.filter(({ e }) => e.type === 'icon').length === 1
    const boxedIconCard = hasShortLabel && label.e.type === 'box' && typeof label.e.icon === 'string'
    const duration = times[index] != null && times[index + 1] != null ? Math.max(0, times[index + 1] - times[index]) : 0
    pictureStates.total++
    pictureStates.seconds += duration
    if (iconCard || boxedIconCard) {
      pictureStates.cards++
      pictureStates.cardSeconds += duration
    }
  })
}

// ---------------------------------------------------------------- per-frame model
const HIGHLIGHT_ID = /focus|ring|highlight|halo|spot/i
const CONNECTOR_TYPES = new Set(['line', 'arrow'])
const isRed = c => { if (!c) return false; const m = /^#?([0-9a-f]{6})$/i.exec(String(c).trim()); if (!m) return /^red$/i.test(c); const v = parseInt(m[1], 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255; return r > 150 && g < 100 && b < 100 }
const SCREEN_ID = /^(title|section|step|chapter)(\b|-|_|\d)/i
// a frame whose only content is a `steps` list is a screen too: its lead line is allowed (D4, D16)
const isScreen = (frame, els) => SCREEN_ID.test(frame.id ?? '') || ['title', 'section', 'step'].includes(frame.kind ?? frame.screen ?? frame.role) || els.some(i => i.e.type === 'step') || (els.length > 0 && els.every(i => i.e.type === 'steps'))

function lintFrame(frame, file) {
  const fid = frame.id ?? file.replace(/\.json$/, '')
  const all = []
  const byId = new Map()
  const addEl = (e, b) => { const it = { id: e.id ?? `${e.type}@${all.length}`, e, b }; all.push(it); if (e.id) byId.set(e.id, e) }
  for (const e of frame.elements ?? []) addEl(e, -1)
  ;(frame.builds ?? []).forEach((bd, i) => (bd.elements ?? []).forEach(e => addEl(e, i)))
  const ctx = { byId }

  // unknown types
  for (const it of all) if (TYPES && !TYPES[it.e.type]) report('error', fid, it.id, 'unknown-type', `type "${it.e.type}"`)
  const known = all.filter(it => !TYPES || TYPES[it.e.type])
  for (const it of known) { try { it.g = bbox(it.e, ctx) } catch (err) { report('error', fid, it.id, 'render', `geometry failed: ${err.message}`); it.g = null } }
  const items = known.filter(it => it.g)

  // the kit's own render (catches exceptions; its warnings that no rule below covers)
  if (frameToSvg) {
    try {
      const r = frameToSvg(frame, { look, iconSets, warn: () => {} })
      const seen = new Set()
      for (const w of r.warnings) {
        const m = w.replace(/^[^:]*:\s*/, '')
        if (/labels in illustrations are 26 px or larger/.test(m) || /key phrase/.test(m) || seen.has(m)) continue
        seen.add(m); report('warn', fid, (/^[^/]*\/([^:]+):/.exec(m) ?? [])[1] ?? '-', 'kit-warning', m)
      }
    } catch (err) { report('error', fid, '-', 'render', err.message) }
  }

  // states: what is on screen together (the base, then after each build; `hide` removes elements)
  const nB = (frame.builds ?? []).length
  const states = []
  for (let k = -1; k < nB; k++) {
    const hidden = new Set((frame.builds ?? []).slice(0, k + 1).flatMap(b => b.hide ?? []))
    states.push(items.filter(it => it.b <= k && !hidden.has(it.id)))
  }
  checkIconUse(fid, frame, states)
  const reported = new Set()
  const once = (level, el, rule, msg, key = `${rule}|${el}|${msg}`) => { if (reported.has(key)) return; reported.add(key); report(level, fid, el, rule, msg) }

  // Inspect each state: text in an earlier or later build cannot legitimise a full-screen image.
  const fraction = ([x, y, w, h]) => Math.max(0, Math.min(1920, x + w) - Math.max(0, x)) * Math.max(0, Math.min(1080, y + h) - Math.max(0, y)) / (1920 * 1080)
  for (const st of states) {
    const hasText = st.some(it => it.g.textBoxes.some(t => t.text.trim() && !['source', 'axis'].includes(t.role ?? it.e.role)))
    for (const it of st) {
      const { e, g } = it
      const source = ['image', 'picture'].includes(e.type) ? e.src : e.type === 'chart' ? e.image : e.type === 'quote' ? e.figure : e.picture
      const box = ['image', 'picture', 'chart'].includes(e.type) ? R(g) : g.parts?.[e.type === 'quote' ? 'figure' : 'picture']
      if (typeof source !== 'string' || !box) continue
      const coverage = fraction(box)
      const src = source
      if (coverage >= 0.85 && !hasText) once('error', it.id, 'whole-screen-image', 'near-full-frame picture with no kit body text in this state')
      if (coverage <= 0.4) continue
      try {
        const svg = /^data:image\/svg\+xml/i.test(src)
          ? (src.slice(0, src.indexOf(',')).includes(';base64') ? Buffer.from(src.split(',')[1], 'base64').toString() : decodeURIComponent(src.slice(src.indexOf(',') + 1)))
          : /\.svg(?:[?#]|$)/i.test(src) ? fs.readFileSync(path.resolve(project, src.split(/[?#]/)[0]), 'utf8') : ''
        if (/<(?:[\w-]+:)?text(?:\s|>)/i.test(svg.replace(/<!--[\s\S]*?-->/g, ''))) once('error', it.id, 'large-svg-text', 'SVG text in a picture covering more than 40% of the frame; compose it from kit elements')
      } catch (err) {
        once('error', it.id, 'large-svg-text', 'cannot inspect SVG source: ' + err.message)
      }
    }
    if (!isScreen(frame, items)) {
      const short = st.flatMap(i => i.g.textBoxes.map(t => ({ ...t, it: i }))).filter(t => t.text.trim() && t.text.trim().split(/\s+/).length <= 10 && !['source', 'axis'].includes(t.role ?? t.it.e.role))
      for (const h of short.filter(t => t.y < 260 && (t.it.e.role === 'heading' || t.size >= 48 && t.it.g.kind === 'text'))) {
        const below = short.filter(t => t.y >= h.y + h.size).sort((a, b) => a.y - b.y)
        const bullet = below.some(t => /^\s*(?:[•◦▪●‣–-]|\d+[.)])\s+/.test(t.text)) || st.some(i => i.g.y > h.y && i.e.type === 'steps')
        const stacked = below.some((t, j) => below.slice(j + 1).some(u => u.y > t.y + 20 && Math.abs(t.ax - u.ax) < 50))
        if (bullet || stacked) once('error', h.it.id, 'slide-shape', 'top heading followed by bullets or stacked short lines')
      }
    }
  }

  // ---- camera: the view in force for each state, and the smallest scale an element is shown at
  const views = states.map((_, i) => viewAt(frame, i - 1))
  const scaleIn = it => { let sc = Infinity; states.forEach((st, i) => { if (st.includes(it)) sc = Math.min(sc, camScale(views[i])) }); return Number.isFinite(sc) ? sc : 1 }
  const screenFrame = isScreen(frame, items)

  // ---- every text of every element, measured in the kit's own SVG with its group transforms (pictureGroup poses, vignette scales);
  // a pictureGroup is drawn one child at a time so each text keeps the class of the child that draws it
  for (const it of items) {
    it.tx = []
    if (!frameToSvg) continue
    const pieces = it.e.type === 'pictureGroup'
      ? (it.e.children ?? []).filter(c => c.type !== 'focus').map(c => ({ e: { ...it.e, children: [c] }, type: c.type }))
      : [{ e: it.e, type: it.e.type }]
    for (const p of pieces) {
      let svg = ''
      try { svg = frameToSvg({ ...frame, view: undefined, key: false, elements: [p.e], builds: [] }, { look, iconSets, warn: () => {} }).svg } catch { continue }
      const ts = svgTexts(svg), biggest = Math.max(0, ...ts.map(t => t.size)), words = ts.reduce((n, t) => n + nWords(t.text), 0)
      for (const t of ts) it.tx.push({ ...t, type: p.type, cls: textClass(p.type, t, biggest, screenFrame, words), box: textBox(t) })
    }
  }

  // ---- D33 text floor (rendered size: authored size x group scale x camera scale), D1 bold body
  const floorSeen = new Set()
  for (const it of items) {
    const keys = JSON.stringify(it.e).match(/"(?:svgl|logo|simple-icons|si):([^"]+)"/g)?.map(x => x.replace(/^"[^:]*:|"$/g, '')) ?? []
    const fallbackName = new Set([...keys, ...(keys.length ? [it.e.name ?? ''] : [])].map(x => x.toLowerCase()))
    const sc = scaleIn(it)
    for (const t of it.tx) {
      if (!['seriesOpen', 'seriesClose', 'step', 'steps'].includes(t.type) && !(screenFrame && ['text', 'textblock'].includes(t.type)) && (t.weight === 'bold' || Number(t.weight) >= 600) && nWords(t.text) > 3) once('error', it.id, 'bold-body', '"' + t.text.slice(0, 45) + '" is bold; keep body text regular')
      const eff = t.size * sc, min = FLOOR[t.cls]
      if (eff < min - 0.5 && !floorSeen.has(it.id) && !fallbackName.has(t.text.toLowerCase())) {
        floorSeen.add(it.id)
        const how = Math.abs(eff - t.size) > 0.5 ? ` rendered (${num(t.size)} px drawn, camera x${sc.toFixed(2)})` : ''
        once('error', it.id, 'text-floor', `"${t.text.slice(0, 40)}" is ${num(eff)} px${how}; ${t.cls} text in ${t.type} is ${min} px or more (D33${t.cls === 'source' ? ', D38' : ''})`)
      }
    }
  }

  // ---- D33 text target: the largest text on a content state is 72 px or more unless the state holds over 30 words
  if (!screenFrame) {
    const small = []
    states.forEach((st, i) => {
      const tx = st.flatMap(it => it.tx.filter(t => !['source', 'axis'].includes(t.cls)))
      if (!tx.length) return
      const words = tx.reduce((n, t) => n + nWords(t.text), 0), big = Math.max(...tx.map(t => t.size)) * camScale(views[i])
      if (words <= 30 && big < 72 - 0.5) small.push({ i, words, big })
    })
    if (small.length) once('warn', '-', 'text-target', `${small.length} state(s) whose largest text is under 72 px with 30 words or fewer, e.g. ${small[0].i ? `after build ${small[0].i}` : 'the base'}: largest ${num(small[0].big)} px, ${small[0].words} words; size the text to the space (key words 96 px or more) or frame it larger with \`view\``)
  }

  // ---- D38 credits: production wording anywhere; role "source" only in the bottom-right slot, 8 words or fewer, 32 px clear
  for (const it of items) for (const t of it.tx) {
    const m = !['seriesOpen', 'seriesClose'].includes(t.type) && t.text.match(BANNED)
    if (m) once('error', it.id, 'credit', `"${t.text.slice(0, 50)}" carries production or framing wording ("${m[0]}"); never "Illustration", "schematic", "context:", "motif", "teaching example" or "Day N" on screen (D38)`)
  }
  const creditIds = new Map()
  states.forEach((st, i) => {
    const v = views[i]
    for (const it of st) for (const t of it.tx.filter(t => t.cls === 'source')) {
      const key = t.text.toLowerCase().replace(/\s+/g, ' ')
      if (!creditIds.has(key)) creditIds.set(key, new Set())
      creditIds.get(key).add(it.id)
      projectCredits.push({ frame: fid, text: t.text, key })
      const ob = outBox(v, t.box), [ox, ob2] = toOut(v, t.x, t.base)
      const right = t.anchor === 'end' ? ox : t.anchor === 'middle' ? ox + ob[2] / 2 : ox + ob[2]
      if (t.anchor !== 'end' || Math.abs(right - 1800) > 12 || Math.abs(ob2 - 990) > 12) once('error', it.id, 'credit', `credit "${t.text.slice(0, 40)}" ends at x ${num(right)}, baseline y ${num(ob2)}${t.anchor !== 'end' ? `, anchored ${t.anchor}` : ''}; the one credit slot is bottom right: anchor end at x 1800, baseline y 990, 28 px (D38). Credit only a real artefact the voice has not named`)
      if (nWords(t.text) > 8) once('error', it.id, 'credit', `credit "${t.text.slice(0, 40)}" is ${nWords(t.text)} words; 8 at most, full references go in the companion (D38)`)
      for (const o of st) {
        if (o === it) continue
        const boxes = [...o.tx.map(u => u.box), ...(looseBox(o) ? [looseBox(o)] : [])]
        const near = boxes.map(b => rectGap(outBox(v, b), ob)).filter(d => Number.isFinite(d))
        if (near.length && Math.min(...near) < 32) { once('warn', it.id, 'credit', `credit "${t.text.slice(0, 32)}" is ${num(Math.min(...near))} px from "${o.id}"; keep 32 px clear of content (D38)`, `cr-clear|${it.id}`); break }
      }
    }
  })
  for (const [key, ids] of creditIds) if (ids.size > 1) once('warn', [...ids][1], 'credit', `the credit "${key.slice(0, 40)}" is shown ${ids.size} times in this scene (${[...ids].slice(0, 4).join(', ')}); once per source per section, and not after the voice has named it (D38)`)

  // text with a box around it: own container (message, box) or a rect element that holds its centre
  const rects = items.filter(it => it.e.type === 'rect' && it.g.w > 0 && area(R(it.g)) < 1200000 && it.e.stroke !== null && !HIGHLIGHT_ID.test(`${it.id} ${it.e.role ?? ''}`))
  const holder = (t, own) => {
    if (t.within) return { box: t.within, id: own.id, own: true }
    const c = centre(TR(t)), cands = rects.filter(r => r.id !== own.id && pt(c, R(r.g)))
    if (!cands.length) return null
    const r = cands.sort((a, b) => area(R(a.g)) - area(R(b.g)))[0]
    return { box: R(r.g), id: r.id }
  }
  const padPairs = new Set()
  for (const it of items) {
    if (['chip'].includes(it.g.kind) || it.e.type === 'tool') continue
    const pads = []
    for (const t of it.g.textBoxes) {
      const h = holder(t, it)
      if (!h) continue
      const [x, y, w, hh] = h.box, tr = TR(t)
      const pad = Math.min(tr[0] - x, x + w - (tr[0] + tr[2]), tr[1] - y, y + hh - (tr[1] + tr[3]))
      pads.push(pad)
      if (pad < 27.5 && !(it.e.type === 'message' && !it.g.single && pad > 24)) { padPairs.add(`${it.id}|${h.id}`); once('error', it.id, 'text-padding', `"${t.text.slice(0, 40)}" is ${num(pad)} px from the border of ${h.own ? 'its box' : `"${h.id}"`}; keep 28 px or more and centre a single label`) }
      if (it.e.type === 'message') { if (it.g.single && !it.e.agent) once('warn', it.id, 'label-size', `message holding one label "${t.text.slice(0, 40)}" at ${t.size} px; a labelled box is \`box\` (centred both ways, 44-56 px, 28 px clear); \`message\` is for chat text`) }
    }
  }
  // older kits drew the agent window's tab above the window (x+22..x+218, y-48..y+8); a label there was covered. The current kit draws the tab in the bar.
  for (const a of items.filter(i => i.e.type === 'agent')) {
    const zone = [a.e.x + 22, a.e.y - 48, 196, 56]
    for (const o of items) if (o !== a) for (const t of o.g.textBoxes) if (hit(zone, TR(t)) && !hit(R(a.g), TR(t))) once('warn', o.id, 'overlap', `"${t.text.slice(0, 32)}" sits where the agent window "${a.id}" drew its tab in kits before 13 Nov 2026 (it covered the label); the current kit puts the tab inside the title bar, so copy the new kit`, `tab|${a.id}|${o.id}`)
  }

  // ---- D3 + D7: overlaps, edges, connectors, per state
  for (const st of states) {
    for (const A of st) {
      for (const B of st) {
        if (A === B) continue
        // A's solid shapes (not boxes that hold text, not scenery) against B's text
        for (const T of B.g.textBoxes) {
          const tr = inset(TR(T), 2)
          for (const S of A.g.solids) {
            if (hit(inset(S, 3), tr) && !(A.g.kind === 'text' && B.g.kind === 'text' && A.id === B.id)) once('error', A.id, 'overlap', `runs into the text "${T.text.slice(0, 32)}" of "${B.id}"`, `ov|${[A.id, B.id].sort().join('|')}`)
          }
          // box / window / highlight edges
          if (['container', 'highlight'].includes(A.g.kind) && A.g.w > 0 && !(A.g.w >= 1800 && A.g.h >= 1000) && !(A.e.type === 'rect' && A.e.stroke === null)) {
            const box = A.g.ring ?? R(A.g)
            if (hit(box, tr) && !inside(tr, box, 4) && !inside(box, tr, 0) && !padPairs.has(`${B.id}|${A.id}`)) once('error', A.id, 'edge-crosses-text', `its edge cuts through the text "${T.text.slice(0, 32)}" of "${B.id}"`, `ed|${A.id}|${B.id}`)
          }
        }
      }
      // connectors: clearance of other elements' text and icons
      if (A.g.segs.length && A.e.type !== 'tool') {
        for (const B of st) {
          if (B === A) continue
          const boxes = [...B.g.textBoxes.map(t => ({ b: TR(t), what: `"${t.text.slice(0, 28)}"` })), ...(B.g.kind === 'icon' ? [{ b: R(B.g), what: 'an icon' }] : [])]
          for (const { b, what } of boxes) {
            let best = Infinity, endHit = false
            for (const s of A.g.segs) {
              const d = dSegRect(s, b)
              if (d < best) best = d
              if (pt([s[0], s[1]], inset(b, -24)) || pt([s[2], s[3]], inset(b, -24))) endHit = true
            }
            if (best < 16 && !endHit) once('error', B.id, 'connector-clearance', `${what} is ${num(best)} px from the connector "${A.id}"; a label sits beside it with 16 px or more clear`, `cc|${A.id}|${B.id}|${what}`)
          }
        }
      }
    }
  }

  // ---- D4: headings (a title that arrived large and centred and glided to its place is D35, not a heading)
  const screen = isScreen(frame, items)
  if (!screen) {
    const keyed = frame.key !== undefined && frame.key !== false && [].concat(frame.key).join('').trim()
    if (keyed) once('error', 'key', 'heading', `the key phrase "${[].concat(frame.key).join(' ').slice(0, 40)}" is a heading drawn top-left; set "key": false`)
    for (const it of items) {
      for (const t of it.g.textBoxes) {
        if (t.size >= 48 && t.y < 220 && !t.within && !holder(t, it) && !['container'].includes(it.g.kind) && !String(it.e.motion ?? '').startsWith('glide')) once('error', it.id, 'heading', `"${t.text.slice(0, 40)}" is ${t.size} px in the top 220 px; no headings on screens (big text only on title, section and step screens)`)
      }
      if (it.e.type === 'rect' && it.g.h <= 14 && it.g.w <= 220 && it.g.y < 260) {
        const near = items.some(o => o !== it && o.g.textBoxes.some(t => t.size >= 48 && t.y >= it.g.y && t.y - (it.g.y + it.g.h) < 70 && t.x < it.g.x + it.g.w + 40 && t.x + t.w > it.g.x - 40))
        if (near) once('error', it.id, 'heading', 'a short bar above a heading')
      }
    }
  }

  // ---- D19: measure. Text never runs the full width of a wide screen (titles, step and quote text have their own caps).
  for (const it of items) {
    if (['step', 'steps', 'textblock', 'quote', 'stat', 'stats', 'cycle', 'box'].includes(it.e.type)) continue
    for (const t of it.g.textBoxes) if (t.w > 1400) { once('warn', it.id, 'measure', `"${t.text.slice(0, 40)}" is about ${num(t.w)} px wide; keep text to 1400 px (60-70 characters a line) and centre the block`); break }
  }

  // ---- D13 / D9 / D10: raw compositions
  const raw = (rule, els, msg) => { if (els.length) once('error', els[0].id, rule, `${msg}${els.length > 1 ? ` (${els.length} elements: ${els.slice(0, 4).map(x => x.id).join(', ')}${els.length > 4 ? ', ...' : ''})` : ''}`, `${rule}|${fid}`) }
  const ringEls = items.filter(it => ['rect', 'circle'].includes(it.e.type) && it.g.outline && HIGHLIGHT_ID.test(`${it.id} ${it.e.role ?? ''}`))
  raw('raw-highlight', ringEls, 'a no-fill rect used as a highlight; use the `focus` element (orange wash plus 4 px outline, radius 24, 24 px clear)')
  const QUOTE_START = /^\s*["“”‘„«]/, QUOTE_END = /["”’»]\s*$/
  const quoteEls = items.filter(it => it.e.type !== 'quote' && ((['text', 'lines'].includes(it.e.type) && ((it.g.textBoxes.some(t => QUOTE_START.test(t.text) || (QUOTE_END.test(t.text) && QUOTE_START.test(it.g.textBoxes[0]?.text ?? ''))))) || /(^|[-_ ])quote([-_ ]|$)/i.test(`${it.id} ${it.e.role ?? ''}`)) && ['text', 'lines', 'rect', 'icon'].includes(it.e.type)))
  const quoteIcon = items.filter(it => it.e.type === 'icon' && /^(book-open|book|quote|quote-left|quotes|message-square-quote|text-quote)$/i.test(String(it.e.icon).replace(/^[a-z]+:/, '')) && items.some(o => ['text', 'lines'].includes(o.e.type) && (/quote/i.test(o.id) || o.g.textBoxes.some(t => QUOTE_START.test(t.text)))))
  raw('raw-quote', [...quoteEls, ...quoteIcon.filter(q => !quoteEls.includes(q))], 'quote drawn from raw text/icons (a book-open or quote icon beside quoted text); use the `quote` element')
  // polyline: line/arrow segments that share an end and turn
  const cons = items.filter(it => CONNECTOR_TYPES.has(it.e.type))
  const poly = new Set()
  for (let i = 0; i < cons.length; i++) for (let j = i + 1; j < cons.length; j++) {
    const a = cons[i].g.segs[0], b = cons[j].g.segs[0]
    const ends = [[[a[0], a[1]], [a[2], a[3]]], [[b[0], b[1]], [b[2], b[3]]]]
    for (const ea of [0, 1]) for (const eb of [0, 1]) {
      const pa = ends[0][ea], pb = ends[1][eb]
      if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) <= 8) {
        const va = [ends[0][1 - ea][0] - pa[0], ends[0][1 - ea][1] - pa[1]], vb = [ends[1][1 - eb][0] - pb[0], ends[1][1 - eb][1] - pb[1]]
        const cos = (va[0] * vb[0] + va[1] * vb[1]) / ((Math.hypot(...va) * Math.hypot(...vb)) || 1)
        if (cos > -0.94) { poly.add(cons[i]); poly.add(cons[j]) }
      }
    }
  }
  raw('raw-polyline', [...poly], 'lines and arrows chained into a polyline; a cycle\'s return is one curved path: use `cycle` (or a single straight connector)')
  // D8, D37: connectors. Red, long diagonal lines and strokes over 10 px fail; an arrow (anything with a head) under 6 px rendered fails; under 80 px long warns.
  for (const it of cons) {
    const c = it.g.connector, s = it.g.segs[0], dx = Math.abs(s[2] - s[0]), dy = Math.abs(s[3] - s[1]), len = Math.hypot(dx, dy)
    const why = []
    if (isRed(c.color)) why.push('red')
    if (c.sw * scaleIn(it) > 10) why.push(`${num(c.sw * scaleIn(it))} px wide`)
    if (dx > 12 && dy > 12 && len > 120) why.push(`diagonal and ${num(len)} px long`)
    if (why.length) once('error', it.id, 'arrow-style', `${why.join(', ')}; arrows are 6-8 px, ink or the accent, curved when diagonal: use \`pointer\` (D37)`)
    if (c.dash) once('warn', it.id, 'arrow-dashed', 'dashed connector; only a tool call is dashed')
  }
  for (const it of items.filter(i => i.e.type === 'pointer')) if (isRed(it.e.color)) once('error', it.id, 'arrow-style', 'pointer in red; use ink or the accent')
  const heads = []   // { it, sw, len } on the canvas, before the camera
  for (const it of items) {
    const t = it.e.type, segLen = sg => Math.hypot(sg[2] - sg[0], sg[3] - sg[1])
    if (t === 'arrow') heads.push({ it, sw: it.g.connector.sw, len: segLen(it.g.segs[0]) })
    if (['pointer', 'tool'].includes(t) && it.g.segs.length) heads.push({ it, sw: 6, len: it.g.segs.reduce((a, sg) => a + segLen(sg), 0) })
    if (t === 'cycle') heads.push({ it, sw: 6, len: Infinity })
    const linkSets = t === 'links' ? [{ e: it.e, m: ID }] : t === 'pictureGroup' ? (it.e.children ?? []).filter(c => c.type === 'links').map(c => ({ e: c, m: poseMatrix(it.e.pose) })) : []
    for (const { e, m } of linkSets) for (const l of e.links ?? []) {
      if (!l.head || !Array.isArray(l.a) || !Array.isArray(l.b)) continue
      heads.push({ it, sw: (l.width ?? 6) * mScale(m), len: Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]) * mScale(m) })
    }
  }
  for (const h of heads) {
    const sc = scaleIn(h.it), sw = h.sw * sc
    if (sw < 6 - 0.05) once('error', h.it.id, 'arrow-style', `an arrow ${sw.toFixed(1)} px wide${sc !== 1 ? ` rendered (camera x${sc.toFixed(2)})` : ''}; arrows are 6-8 px with a head 26 px or more long (D37)`, `aw|${h.it.id}`)
    else if (sw > 10 + 0.05) once('error', h.it.id, 'arrow-style', `an arrow ${num(sw)} px wide; 6-8 px, 10 at most (D37)`, `aw|${h.it.id}`)
    if (h.len * sc < 80) once('warn', h.it.id, 'arrow-style', `an arrow ${num(h.len * sc)} px long; 80 px or more, ending 8-12 px from its target (D37)`, `al|${h.it.id}`)
  }

  // ---- D36, D42: panels (a box that holds text) and rings (a no-fill rect or `marks` box: a highlight or a frame)
  const panels = [], rings = []
  for (const it of items) {
    const t = it.e.type
    if (t === 'box') panels.push({ it, box: R(it.g), fill: ({ ink: DRAW?.PAPER, accent: DRAW?.GT, muted: DRAW?.SOFT, orange: '#fdf0e0' })[it.e.tone ?? 'accent'] ?? DRAW?.GT, sw: 3.5, own: true })
    if (t === 'rect' && it.g.w > 0 && it.e.stroke !== null && !(it.g.w >= 1800 && it.g.h >= 1000)) (it.g.outline ? rings : panels).push({ it, box: R(it.g), fill: it.e.fill, sw: it.e.sw ?? 3.5, opacity: Number(it.e.fillOpacity ?? it.e['fill-opacity'] ?? 1) })
    const markSets = t === 'marks' ? [{ e: it.e, m: ID }] : t === 'pictureGroup' ? (it.e.children ?? []).filter(c => c.type === 'marks').map(c => ({ e: c, m: poseMatrix(it.e.pose) })) : []
    for (const { e, m } of markSets) for (const mk of e.marks ?? []) {
      if (mk.kind !== 'box' || ![mk.x, mk.y, mk.w, mk.h].every(Number.isFinite)) continue
      const box = mBox(m, [mk.x, mk.y, mk.w, mk.h]), clear = !rgba(mk.fill ?? 'clear')
      if (box[2] >= 1800 && box[3] >= 1000) continue
      ;(clear ? rings : panels).push({ it, box, fill: mk.fill, sw: (mk.sw ?? 3) * mScale(m), mark: true })
    }
  }
  const allText = items.flatMap(it => it.tx.map(t => ({ t, it })))
  const holds = (p, x) => pt(centre(x.t.box), p.box) && (p.own ? x.it === p.it : true)
  for (const p of panels) {
    if (!allText.some(x => holds(p, x) && (p.own || x.it !== p.it || p.mark))) continue
    const sc = scaleIn(p.it), tint = tintOf(p.fill, p.opacity ?? 1)
    const why = []
    if (tint < 0.10 && !isLookTint(p.fill)) why.push(`its fill is about ${num(tint * 100)}% accent tint`)
    if (p.sw * sc < 3 - 0.05) why.push(`its border is ${(p.sw * sc).toFixed(1)} px`)
    if (why.length) once('warn', p.it.id, 'box-style', `a box holding text: ${why.join(' and ')}; one box style: accent tint 10-14% (or the look's tint), 3 px border at about 60% accent, radius 20, a coloured role tab (D36)`, `bs|${p.it.id}`)
  }
  states.forEach((st, i) => {
    const sc = camScale(views[i])
    for (const r of [...rings, ...panels.filter(p => p.mark)].filter(r => st.includes(r.it))) {
      // edge-crosses-text for texts the geometry pass above does not see (text inside pictures) and for every `marks` box
      for (const B of st) {
        if (B === r.it) continue
        for (const t of B.tx) {
          if (!r.mark && B.g?.textBoxes?.length) continue
          const tr = inset(t.box, 2)
          if (hit(r.box, tr) && !inside(tr, r.box, 4) && !inside(r.box, tr, 0)) once('error', r.it.id, 'edge-crosses-text', `its edge cuts through the text "${t.text.slice(0, 32)}" of "${B.id}"`, `ed|${r.it.id}|${B.id}`)
        }
      }
      // highlight-clearance for every ring: what it frames keeps 24 px (rendered) from its edge
      if (!rings.includes(r)) continue
      const inner = st.filter(o => o !== r.it).flatMap(o => [...o.tx.map(t => ({ o, b: t.box })), ...(looseBox(o) && !['connector'].includes(o.g?.kind) && !(o.e.type === 'rect' && o.g.outline) ? [{ o, b: looseBox(o) }] : [])]).filter(x => inside(x.b, inset(r.box, -1)))
      const best = inner.map(x => ({ o: x.o, d: Math.min(x.b[0] - r.box[0], r.box[0] + r.box[2] - (x.b[0] + x.b[2]), x.b[1] - r.box[1], r.box[1] + r.box[3] - (x.b[1] + x.b[3])) * sc })).sort((a, b) => a.d - b.d)[0]
      if (best && best.d < 24 && !padPairs.has(`${best.o.id}|${r.it.id}`)) once('error', r.it.id, 'highlight-clearance', `the frame or highlight edge is ${num(best.d)} px from "${best.o.id}"; keep 24 px or more clear on every side (D9, D42)`, `hc|${r.it.id}`)
    }
    // D42 label gaps: label to label 24 px, label to a panel it is not in 20 px (rendered). Lines of one paragraph are left alone.
    const recs = st.flatMap(it => it.tx.filter(t => t.cls !== 'source').map(t => ({ t, it })))
    for (let a = 0; a < recs.length; a++) for (let b = a + 1; b < recs.length; b++) {
      const A = recs[a], B = recs[b]
      if (A.it === B.it || hit(A.t.box, B.t.box)) continue
      if (Math.abs(A.t.x - B.t.x) < 6 && Math.abs(A.t.size - B.t.size) < 1) continue
      const gap = rectGap(A.t.box, B.t.box) * sc
      if (gap < 24) once('warn', B.it.id, 'label-gap', `"${B.t.text.slice(0, 28)}" is ${num(gap)} px from "${A.t.text.slice(0, 28)}" ("${A.it.id}"); keep labels 24 px apart (D42)`, `lg|${[A.it.id, B.it.id].sort().join('|')}`)
    }
    for (const p of panels.filter(p => st.includes(p.it))) for (const x of recs) {
      if (x.it === p.it || pt(centre(x.t.box), p.box) || hit(x.t.box, p.box)) continue
      const gap = rectGap(x.t.box, p.box) * sc
      if (gap < 20) once('warn', x.it.id, 'label-gap', `"${x.t.text.slice(0, 28)}" is ${num(gap)} px from the box "${p.it.id}"; keep 20 px from objects and panels (D42)`, `lp|${x.it.id}|${p.it.id}`)
    }
  })

  // ---- D9: highlight sequence (kit `focus` and raw rings), with times from plan.json when known
  const hl = []
  ;(frame.builds ?? []).forEach((bd, i) => {
    for (const e of bd.elements ?? []) {
      const it = items.find(x => x.e === e)
      if (!it) continue
      if (e.type === 'focus' || (it.g.outline && HIGHLIGHT_ID.test(`${it.id} ${e.role ?? ''}`) && ['rect', 'circle'].includes(e.type))) {
        const tg = e.type === 'focus' ? (it.g.target ?? [0, 0, 0, 0]) : R(it.g)
        hl.push({ i, id: it.id, key: tg.map(v => Math.round(v / 6)).join(','), t: buildTime(frame, bd, i) })
        break
      }
    }
  })
  for (let k = 1; k < hl.length; k++) {
    if (hl[k].key === hl[k - 1].key) once('warn', hl[k].id, 'focus-repeat', `highlights the same target as "${hl[k - 1].id}" again; never re-highlight the target already highlighted`)
    if (hl[k].t != null && hl[k - 1].t != null && hl[k].t - hl[k - 1].t < 2) once('warn', hl[k].id, 'focus-fast', `${(hl[k].t - hl[k - 1].t).toFixed(1)} s after the previous highlight; at most one change every 2 s`)
  }
  const final = states[states.length - 1] ?? []
  const contentOf = st => st.filter(it => isContent(it))
  const focusEls = final.filter(it => it.e.type === 'focus')
  if (focusEls.length) {
    const content = contentOf(final)
    for (const f of focusEls) {
      const tid = typeof f.e.target === 'string' ? f.e.target : null
      // a region [x, y, w, h] picks out part of a screenshot or picture: fine unless it covers most of the only element
      const region = Array.isArray(f.e.target) && content.length === 1 && f.e.target[2] * f.e.target[3] < 0.7 * content[0].g.w * content[0].g.h
      if (content.length <= 1 && !region && (!tid || content.some(c => c.id === tid))) once('warn', f.id, 'focus-only', 'highlights the only content element on the screen')
    }
  }

  // ---- N49: how much is on screen at once
  let maxN = 0, maxAt = 0
  states.forEach((st, k) => { const n = countContent(st); if (n > maxN) { maxN = n; maxAt = k } })
  if (maxN > 5) once('warn', '-', 'too-many', `${maxN} content elements on screen at once${maxAt >= 0 ? ` (after build ${maxAt + 1})` : ''}; about five at most, then a new screen`)

  // ---- D5: relationship drawings of facts
  const seenRel = new Set()
  for (const it of items.filter(i => ['tagged', 'relate', 'transform'].includes(i.e.type))) {
    const key = JSON.stringify({ ...it.e, id: undefined, parts: undefined })
    if (seenRel.has(key)) continue
    seenRel.add(key)
    const strs = relStrings(it.e)
    if (strs.length && strs.every(isFact)) once('warn', it.id, 'relation-facts', `every card and tag is a name, organisation or date (${strs.slice(0, 4).join('; ')}); facts about who, when and where are plain text (\`textblock\`)`)
  }
}

// ---------------------------------------------------------------- helpers for the checks
const FACT_MONTH = /\b(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|jun(e)?|jul(y)?|aug(ust)?|sep(tember)?|oct(ober)?|nov(ember)?|dec(ember)?)\b/i
const isDate = s => /\b(19|20)\d{2}\b/.test(s) || (FACT_MONTH.test(s) && /\d/.test(s))
const WORD = /^\p{Lu}[\p{L}'’.-]*$/u
const isName = s => { const t = s.trim().split(/\s+/); return t.length >= 2 && t.every(w => WORD.test(w) || /^(of|the|and|for|de|van|von|der|&)$/i.test(w)) || /^\p{Lu}{2,6}(\s+\p{Lu}{2,6})*$/u.test(s.trim()) }
const isFact = s => isDate(s) || isName(s)
function relStrings(e) {
  const s = []
  const add = v => { if (typeof v === 'string' && v.trim()) s.push(v.trim()) }
  if (e.type === 'tagged') for (const c of e.cards ?? []) { add(c.name); add(c.caption); add(c.badge?.text); for (const t of c.tags ?? []) add(t.text) }
  if (e.type === 'relate') for (const r of e.rows ?? []) { add(r.subject?.name); add(r.subject?.caption); add(r.result?.label); add(r.result?.caption) }
  if (e.type === 'transform') { add(e.actor?.name); add(e.actor?.caption); add(e.input?.label); add(e.output?.label) }
  return s
}
const SCENERY_OR_MARK = new Set(['floor', 'plant', 'window', 'clock', 'picture', 'desk', 'table', 'keyboard', 'monitor', 'headset', 'stress', 'person', 'crowd'])
function isContent(it) {
  const t = it.e.type
  if (SCENERY_OR_MARK.has(t) || ['rect', 'circle', 'line', 'arrow', 'icon', 'badge', 'agentMark', 'focus', 'pointer', 'tool', 'lens', 'pen', 'thought'].includes(t)) return false
  return true
}
function countContent(st) {
  let n = 0
  const texts = []
  const rel = new Set()
  for (const it of st) {
    const t = it.e.type
    if (t === 'text' || t === 'lines') { texts.push(it); continue }
    if (!isContent(it)) continue
    const key = JSON.stringify({ ...it.e, id: undefined, parts: undefined, motion: undefined })   // one spec in pieces (parts) is one element
    if (rel.has(key)) continue
    rel.add(key)
    n += t === 'cycle' ? (it.e.nodes ?? []).length : t === 'stats' ? (it.e.items ?? []).length : 1
  }
  // text lines of one paragraph (same x and size, next line within 1.7 sizes) count once
  const tx = texts.flatMap(it => it.g.textBoxes.map(b => ({ b, it }))).sort((a, b) => a.b.y - b.b.y)
  const groups = []
  for (const x of tx) {
    const g = groups.find(g => Math.abs(g.ax - x.b.ax) < 6 && g.size === x.b.size && x.b.base - g.base <= x.b.size * 1.7 && x.b.base >= g.base)
    if (g) g.base = x.b.base; else groups.push({ ax: x.b.ax, size: x.b.size, base: x.b.base })
  }
  // a short text on a box (label inside a rect) is the box's label, not a second element
  return n + groups.filter(g => !st.some(it => it.e.type === 'rect' && it.g.w > 0 && g.ax >= it.g.x && g.ax <= it.g.x + it.g.w && g.base >= it.g.y && g.base <= it.g.y + it.g.h)).length
}
function buildTime(frame, bd, i) {
  const sc = sceneOf(frame.id)
  if (bd.at != null) return bd.at
  if (!sc) return null
  const u = (sc.units ?? []).find(x => String(x.text).toLowerCase() === String(bd.cue ?? '').toLowerCase())
  return u?.t != null ? u.t - sc.start : null
}

// ---------------------------------------------------------------- run
const skipped = []
let nFrames = 0
for (const f of files) {
  if (skip[f]) { skipped.push([f, skip[f]]); continue }
  let frame
  try { frame = JSON.parse(fs.readFileSync(path.join(framesDir, f), 'utf8')) } catch (err) { report('error', f.replace(/\.json$/, ''), '-', 'bad-json', err.message); continue }
  nFrames++
  lintFrame(frame, f)
}
for (const [icon, placements] of iconPlacements) {
  if (placements.size > 3) {
    const frames = [...new Set(placements.values())]
    report('warn', 'project', icon, 'repeated-icon', `used in ${placements.size} distinct placements across ${frames.length} frame file(s): ${frames.join(', ')}`)
  }
}
// D38: the same credit in more than one scene of a section (sections start at a `section` scene or a `chapter` scene in plan.json)
if (plan?.scenes && projectCredits.length) {
  let sec = 0
  const secOf = new Map()
  for (const sc of plan.scenes) { if (sc.slide?.layout === 'section' || sc.slide?.chapter) sec++; secOf.set(sc.slideId ?? sc.slide?.id, sec) }
  const seen = new Map()
  for (const c of projectCredits) { const k = `${secOf.get(c.frame) ?? '?'}|${c.key}`; if (!seen.has(k)) seen.set(k, { text: c.text, frames: new Set() }); seen.get(k).frames.add(c.frame) }
  for (const { text, frames } of seen.values()) if (frames.size > 1) report('warn', 'project', '-', 'credit', `the credit "${text.slice(0, 40)}" appears in ${frames.size} scenes of one section (${[...frames].slice(0, 5).join(', ')}); once per source per section, and not after the voice has named it (D38)`)
}
const { total, cards, seconds, cardSeconds } = pictureStates
const stateShare = total ? cards / total : 0
const timeShare = seconds ? cardSeconds / seconds : 0
if (stateShare > 0.4 || timeShare > 0.4) {
  const percent = value => `${(100 * value).toFixed(1)}%`
  const timing = seconds ? `, ${percent(timeShare)} of measured run time` : ''
  report('warn', 'project', '-', 'icon-card-layout', `icon and short label in ${cards}/${total} picture states (${percent(stateShare)}${timing}). Draw the spoken subject and build it on its cues.`)
}
out.sort((a, b) => a.frame.localeCompare(b.frame, 'en', { numeric: true }) || (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1))
for (const o of out) { const r = RULES[o.rule] ?? ['', '', '']; const tags = [r[0], r[1]].filter(Boolean).join(' '); console.log(`${o.level.padEnd(5)}  ${o.frame}  ${o.el}  ${o.rule}${tags ? ` (${tags})` : ''}: ${o.msg}`) }
for (const [f, why] of skipped) console.log(`skip   ${f}  (${why})`)
const counts = {}
for (const o of out) { const k = `${o.level} ${o.rule}`; counts[k] = (counts[k] ?? 0) + 1 }
const nErr = out.filter(o => o.level === 'error').length, nWarn = out.length - nErr
console.log(`\nchecked ${nFrames} frames${skipped.length ? ` (${skipped.length} skipped as legacy)` : ''}: ${nErr} errors, ${nWarn} warnings${plan ? '' : '; no plan.json, so highlight timing was not checked'}`)
for (const [k, v] of Object.entries(counts).sort()) console.log(`  ${String(v).padStart(4)}  ${k}`)
console.log(`rules checked: ${Object.keys(RULES).filter(k => !['bad-json', 'render', 'unknown-type', 'kit-warning'].includes(k)).join(', ')}`)
process.exit(nErr ? 1 : 0)
