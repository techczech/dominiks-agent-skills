#!/usr/bin/env node
// Sample the built composition at real GSAP times. Report candidates for still review.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { shoot } from './shoot.mjs'

function inspect(times) {
  const root = document.querySelector('[data-composition-id="main"]')
  const timeline = window.__timelines?.main
  if (!root || !timeline) throw new Error('Built main composition timeline is unavailable')
  const viewport = root.getBoundingClientRect()
  const scenes = [...root.querySelectorAll('.scene[data-start]')]
  if (!scenes.length) throw new Error('Built composition contains no timed scenes')
  const reports = new Map()
  const idOf = node => node.closest('[id]')?.id || node.tagName
  const textOf = node => node.textContent.trim().replace(/\s+/g, ' ').slice(0, 58)
  function report(t, kind, a, b) {
    const key = JSON.stringify([kind, idOf(a), textOf(a), idOf(b), b.matches('text') ? textOf(b) : b.tagName])
    const prior = reports.get(key)
    if (!prior) reports.set(key, { t, kind, text: textOf(a), id: idOf(a), other: idOf(b), otherText: b.matches('text') ? textOf(b) : '', samples: 1 })
    else prior.samples++
  }
  const overlap = (a,b) => ({
    left: Math.max(a.left,b.left), right: Math.min(a.right,b.right),
    top: Math.max(a.top,b.top), bottom: Math.min(a.bottom,b.bottom),
  })
  const area = b => Math.max(0,b.right-b.left)*Math.max(0,b.bottom-b.top)
  const inside = (x,y,b) => x>=b.left && x<=b.right && y>=b.top && y<=b.bottom
  const trim = (b,x,y) => ({left:b.left+x,right:b.right-x,top:b.top+y,bottom:b.bottom-y})

  for (const t of times) {
    timeline.seek(t, false)
    const scene = scenes.findLast(clip => +clip.dataset.start <= t)
    if (!scene) continue
    const opacity = new Map()
    function alpha(node) {
      if (opacity.has(node)) return opacity.get(node)
      const css = getComputedStyle(node)
      const a = css.display === 'none' || css.visibility === 'hidden' || node.matches('defs,clipPath,mask')
        ? 0 : Number(css.opacity) * (node === scene ? 1 : alpha(node.parentElement))
      opacity.set(node, a)
      return a
    }
    const elements = [...scene.querySelectorAll('svg text, svg image, svg rect, svg path, svg line, svg polyline')]
      .filter(node => alpha(node) >= .55)
      .map(node => ({ node, bounds: node.getBoundingClientRect() }))
    const texts = elements.filter(({node,bounds}) => node.matches('text') && textOf(node) && area(overlap(bounds,viewport)) > 0)
      .map(({node,bounds}) => ({node,bounds:trim(overlap(bounds,viewport),1,bounds.height*.16)}))
    const blockers = elements.filter(({node,bounds}) => {
      if (area(overlap(bounds,viewport)) < 1600) return false
      if (node.matches('image')) return true
      return node.matches('rect') && !['none','transparent'].includes(getComputedStyle(node).fill)
    })
    const strokes = elements.filter(({node}) => node.matches('path,line,polyline') &&
      node.closest('[id*="-link-"],[id*="-edge-"],[id*="-ed-"]') &&
      getComputedStyle(node).stroke !== 'none')
    const strokePoints = new Map()

    for (const [i,a] of texts.entries()) {
      for (const b of texts.slice(i+1)) {
        if (area(overlap(a.bounds,b.bounds)) > Math.max(16, Math.min(area(a.bounds),area(b.bounds))*.10)) {
          report(t,'text-text',a.node,b.node)
        }
      }
      for (const b of blockers) {
        if (!(a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING)) continue
        if (area(overlap(a.bounds,b.bounds)) > area(a.bounds)*.35) report(t,'text-covered',a.node,b.node)
      }
      for (const b of strokes) {
        const pad = 3
        const range = trim(b.bounds,-pad,-pad)
        if (area(overlap(a.bounds,range)) < 12) continue
        if (!strokePoints.has(b.node)) {
          const matrix = b.node.getScreenCTM()
          const len = b.node.getTotalLength()
          const count = Math.min(2000, Math.ceil(len * Math.hypot(matrix.a,matrix.b)/3))
          const points = Array.from({length:count},(_,i)=>b.node.getPointAtLength(len*(i+.5)/count).matrixTransform(matrix))
          strokePoints.set(b.node,points)
        }
        const core = trim(a.bounds,3,2)
        if (strokePoints.get(b.node).filter(({x,y}) => inside(x,y,core)).length >= 3) report(t,'line-through-text',a.node,b.node)
      }
    }
  }
  return [...reports.values()]
}

const args = process.argv.slice(2)
const project = resolve(args.shift() ?? '.')
const option = args.shift()
const explicit = option === '--at' ? (args.shift() ?? '').split(',').filter(Boolean).map(Number) : null
const index = resolve(project,'index.html')
const plan = JSON.parse(readFileSync(resolve(project,'plan.json'),'utf8'))
const duration = plan.duration
if (args.length || (option && option !== '--at') || !Number.isFinite(duration) || duration <= 0 ||
    (explicit && (!explicit.length || explicit.some(t => !Number.isFinite(t) || t<0 || t>=duration)))) {
  throw new Error('usage: node rendered-overlaps.mjs <project> [--at seconds,seconds,…]')
}
const cues = plan.scenes.flatMap(s => [s.start,...(s.units ?? []).map(u=>u.t)])
const ticks = Array.from({length:Math.ceil(duration/3)},(_,i)=>i*3)
const times = explicit ?? [...new Set([...cues.flatMap(t=>[t-.06,t+.16,t+.58]), ...ticks]
  .filter(t=>t>=0 && t<duration).map(t=>Math.round(t*100)/100))].sort((a,b)=>a-b)
const [reports] = await shoot({
  url:pathToFileURL(index).href,
  shots:[{evaluate:`(async () => { await document.fonts.ready; return (${inspect.toString()}) (${JSON.stringify(times)}); })()`}],
})
console.log(JSON.stringify({samples:times.length,reports},null,2))
