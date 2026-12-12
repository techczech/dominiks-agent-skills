// illustration: a full-frame line-art picture (people, objects, interfaces, the talk's charts) whose build groups arrive at the spoken words.
// The picture is a frame JSON (format and element types: _frame.mjs header; fields: references/inputs.md). The generator draws it as SVG here,
// so no manual step sits between the frame file and the video.
//
// slide: { title, frame: "frames/search.json" (relative to the project folder) | frameData: {frame object}, items?: ignored }
//   outline:  ### Search by a person {illustration frame=frames/search.json id=search}
//             (or an image line ![](frames/search.json))
//   units     one per build, text = the build's `cue` words, so the planner finds them in the speech like any bullet; a build with `at`
//             (seconds from the scene start) is a hand time (handTimes()).
//   key       the frame's one key phrase (<= 9 words, top-left, 58 px); with none given the slide title is used.
// Motion: rise | fade | pop | slide | move | wipe per build or element (every one has a job); calm = fade only.
// Ids are prefixed with the scene id, so scenes never clash.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { kit } from './_kit.mjs'
import { poseString } from './_picture.mjs'
import { resolveTarget, tokensLayout } from './_geom.mjs'
import { mapTransforms } from './_embedding.mjs'
import { frameToSvg, zoomTransform, karaokeWords, timingWords, viewBox } from './_frame.mjs'

export const layout = 'illustration'
export const css = `
.il { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; }
.il svg { width: 1920px; height: 1080px; display: block; overflow: visible; }
.il text { font-family: var(--sans); }
.il [data-cut] { opacity: 0; }
`
const f2 = n => +Number(n).toFixed(2)

export function loadFrame(slide, projDir) {
  if (slide.frameData) return JSON.parse(JSON.stringify(slide.frameData))
  const src = slide.frame ?? slide.images?.find(i => /\.json$/i.test(i.src))?.src
  if (!src) throw new Error('illustration slide needs frame=<file.json> (or an image line ![](frames/x.json))')
  return JSON.parse(readFileSync(path.resolve(projDir ?? process.cwd(), src), 'utf8'))
}
export const units = (slide, ctx) => (loadFrame(slide, ctx?.projDir).builds ?? []).map(b => b.cue ?? b.text ?? '')
// seconds from the scene start for builds that carry `at` (null = from the speech)
export const handTimes = (slide, ctx) => (loadFrame(slide, ctx?.projDir).builds ?? []).map(b => b.at ?? null)

// Character spans retain identity across a split or merge. Whitespace remains
// in the registry when every space is visibly tokenised (e.g. Python indents).
function tokenSpans(spec) {
  if (spec?.type !== 'tokens') throw new Error('tokenMorph source must be a tokens element')
  let end = 0
  return tokensLayout(spec).chips.map(chip => {
    const start = end
    const text = String(spec.items[chip.i])
    end += (spec.spaces === 'all' ? text : text.replace(/\s+/g, '')).length
    return { ...chip, start, end }
  })
}

export function motionJs(sel, mot, tt, calm, hasTransform = false) {
  const [name, arg = ''] = String(mot).split(':')
  const fade = `tl.fromTo(${sel}, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power1.out" }, ${tt});\n`
  if (calm || name === 'fade') return fade
  if (name === 'turn') {
    const [cx = 960, cy = 792, dur = 0.9] = arg.split(',').map(Number)
    return `tl.set(${sel}, { opacity: 1 }, ${tt});\ntl.fromTo(${sel}, { attr: { transform: "rotate(0 ${cx} ${cy})" } }, { attr: { transform: "rotate(360 ${cx} ${cy})" }, duration: ${dur}, ease: "none" }, ${tt});\n`
  }
  if (name === 'rise') return `tl.fromTo(${sel}, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }, ${tt});\n`
  if (name === 'pop') return `tl.fromTo(${sel}, { opacity: 0, scale: 0.9, transformOrigin: "50% 50%", transformBox: "fill-box" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(1.7)" }, ${tt});\n`
  if (name === 'slide') {
    const [dx = 0, dy = 0, dd = 0.8] = arg.split(',').map(Number)
    return `tl.fromTo(${sel}, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "none" }, ${tt});\ntl.fromTo(${sel}, { x: ${dx}, y: ${dy} }, { x: 0, y: 0, duration: ${dd}, ease: "power2.out" }, ${tt});\n`
  }
  // glide (11 Dec 2026, rule D40): the element appears at once where its earlier copy stood and moves and scales into place,
  // so a shared element animates between states instead of cutting. arg = dx,dy,k,ox,oy[,sec] (offset to the old place, old/new scale, new centre).
  if (name === 'glide') {
    const [dx = 0, dy = 0, k = 1, ox = 960, oy = 540, dur = 0.8] = arg.split(',').map(Number)
    return `tl.fromTo(${sel}, { opacity: 0 }, { opacity: 1, duration: 0.01, ease: "none" }, ${tt});\ntl.fromTo(${sel}, { x: ${dx}, y: ${dy}, scale: ${k}, svgOrigin: "${ox} ${oy}", smoothOrigin: false }, { x: 0, y: 0, scale: 1, svgOrigin: "${ox} ${oy}", smoothOrigin: false, duration: ${dur}, ease: "power2.inOut" }, ${tt});\n`
  }
  if (name === 'move') { const [dx = 0, dy = 0] = arg.split(',').map(Number); return `tl.from(${sel}, { x: "+=${dx}", y: "+=${dy}", duration: 0.9, ease: "power2.inOut" }, ${tt});\n` }
  if (name === 'wipe') {
    const [dir = 'r', dur = '0.8'] = arg.split(',')
    const hid = { r: 'inset(0% 100% 0% 0%)', l: 'inset(0% 0% 0% 100%)', d: 'inset(0% 0% 100% 0%)', u: 'inset(100% 0% 0% 0%)' }[dir] ?? 'inset(0% 100% 0% 0%)'
    return `tl.fromTo(${sel}, { clipPath: ${JSON.stringify(hid)} }, { clipPath: "inset(0% 0% 0% 0%)", duration: ${Number(dur)}, ease: "power1.inOut" }, ${tt});\ntl.set(${sel}, { clipPath: "none" }, ${f2(tt + Number(dur) + 0.02)});\n`
  }
  throw new Error(`unknown motion "${mot}"`)
}

export function render(slide, ctx) {
  const k = kit(ctx), sid = ctx.sid
  const frame = loadFrame(slide, ctx.projDir)
  if (!frame.key && frame.key !== false) frame.key = slide.title
  frame.id = frame.id ?? sid
  const r = frameToSvg(frame, { prefix: `${sid}-`, look: ctx.look, iconSets: ctx.iconSets, warn: m => k.warn(m) })
  const n = r.builds.length
  const b = k.B(n)
  const calm = ctx.motion === 'calm'
  const q = id => JSON.stringify(`#${sid}-${id}`)
  let js = ''
  const zoomState = {}
  const svgSel = JSON.stringify(`#${sid}fig svg`)
  let viewNow = viewBox(frame.view)
  if (frame.view || r.builds.some(bd => bd.view)) js += `tl.set(${svgSel}, { attr: { viewBox: "${viewNow}" } }, 0);\n`
  const actionState = new Map()
  const groups = new Map([...(frame.elements ?? []), ...(frame.builds ?? []).flatMap(bd => bd.elements ?? [])].map(el => [el.id, el]))
  r.builds.forEach((bd, i) => {
    const t = frame.exactBuilds && Number.isFinite(ctx.builds[i]) ? Math.max(ctx.start, ctx.builds[i]) : b[i]
    for (const action of bd.actions) {
      const { id, kind, duration = 0.55, stagger = 0, from, to, delay = 0 } = action
      const at = f2(t + delay)
      if (kind === 'pose') {
        const key = id + '-canvas'
        const start = actionState.get(key) ?? groups.get(id)?.pose ?? {}
        const end = { ...start, ...to }
        actionState.set(key, end)
        js += `tl.fromTo(${q(key)}, { attr: { transform: ${JSON.stringify(poseString(start))} } }, { attr: { transform: ${JSON.stringify(poseString(end))} }, duration: ${duration}, ease: "sine.inOut", immediateRender: false }, ${at});
`
      } else if (kind === 'mapView') {
        const map = groups.get(id)
        if (!map?.views?.[action.view]) throw new Error(`${frame.id}: unknown map view "${action.view}" for "${id}"`)
        const previous = actionState.get(id) ?? map.view
        const starts = mapTransforms(map, previous)
        const ends = mapTransforms(map, action.view)
        actionState.set(id, action.view)
        for (const [name, end] of Object.entries(ends)) {
          const before = starts[name]
          const sel = q(`${id}-${name}`)
          if (before.opacity && end.opacity) {
            js += `tl.fromTo(${sel}, { attr: ${JSON.stringify(before.attributes)} }, { attr: ${JSON.stringify(end.attributes)}, duration: ${duration}, ease: "sine.inOut", immediateRender: false }, ${at});\n`
          } else if (before.opacity) {
            js += `tl.to(${sel}, { opacity: 0, duration: ${Math.min(.5,duration)} }, ${at});\n`
          } else if (end.opacity) {
            const later = f2(at + Math.max(0,duration-.5))
            js += `tl.set(${sel}, { attr: ${JSON.stringify(end.attributes)} }, ${later});\n`
            js += `tl.to(${sel}, { opacity: 1, duration: ${Math.min(.5,duration)} }, ${later});\n`
          }
        }
      } else if (kind === 'tokenText') {
        const chips = action.chips
        const selector = chips && chips !== 'all'
          ? chips.map(index => `[id$="-chip-${index}"] .token-piece`).join(',')
          : '.token-piece'
        const sel = JSON.stringify(`#${sid}-${id} :is(${selector})`)
        js += `tl.to(${sel}, { opacity: ${action.opacity ?? .12}, duration: ${duration}, ease: "sine.inOut" }, ${at});\n`
      } else if (kind === 'tokenSpawn' || kind === 'tokenMorph') {
        const destination = groups.get(id)
        if (destination?.type !== 'tokens') throw new Error(`${kind} destination must be a tokens element`)
        const next = tokenSpans(destination)
        const prior = kind === 'tokenMorph' ? tokenSpans(groups.get(from)) : null
        const spawn = kind === 'tokenSpawn' ? resolveTarget(from, { byId: groups }) : null
        for (const c of next) {
          const shared = prior?.filter(p => p.start < c.end && p.end > c.start) ?? []
          const origin = spawn
            ? [spawn[0] + spawn[2] / 2, spawn[1] + spawn[3] / 2]
            : shared.length ? [
                shared.reduce((x, p) => x + p.cx, 0) / shared.length,
                shared.reduce((y, p) => y + p.y + p.h / 2, 0) / shared.length,
              ] : [c.cx,c.y + c.h / 2]
          const sel = q(`${id}-tk-chip-${c.i}`)
          js += `tl.fromTo(${sel}, { x: ${f2(origin[0]-c.cx)}, y: ${f2(origin[1]-c.y-c.h/2)} }, { x: 0, y: 0, duration: ${duration}, ease: "sine.inOut", immediateRender: false }, ${at});\n`
          if (spawn || shared.length > 1 ||
            (shared.length === 1 && (shared[0].start !== c.start || shared[0].end !== c.end))) {
            const letters = JSON.stringify(`#${sid}-${id}-tk-chip-${c.i} .token-piece`)
            js += `tl.fromTo(${letters}, { opacity: 0 }, { opacity: 1, duration: ${f2(duration * .36)}, immediateRender: false }, ${f2(at+duration*.54)});\n`
          }
        }
      } else if (kind === 'reveal' || kind === 'pulse' || kind === 'sweep') {
        const sel = JSON.stringify(`#${sid}-${id}${action.selector ? ` :is(${action.selector})` : ''}`)
        if (kind === 'reveal' && action.initial !== false) js += `tl.set(${sel}, { opacity: 0 }, 0);
`
        if (kind === 'sweep') {
          js += `tl.fromTo(${sel}, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: ${duration}, ease: "none", immediateRender: false }, ${at});
`
        } else {
          js += `tl.fromTo(${sel}, { opacity: ${from ?? (kind === 'pulse' ? 0.3 : 0)} }, { opacity: ${to ?? 1}, duration: ${duration}, stagger: ${stagger}, ease: "sine.inOut", immediateRender: false }, ${at});
`
        }
      } else if (kind === 'highlight') {
        const sel = q(id)
        js += `tl.set(${sel}, { opacity: 1 }, ${at});
`
        if (duration > 0) js += `tl.set(${sel}, { opacity: 0 }, ${f2(at + duration)});
`
      } else if (kind === 'attribute') {
        const sel = JSON.stringify(`#${sid}-${id}${action.selector ? ` :is(${action.selector})` : ''}`)
        js += `tl.fromTo(${sel}, { attr: ${JSON.stringify(from)} }, { attr: ${JSON.stringify(to)}, duration: ${duration}, repeat: ${action.repeat ?? 0}, yoyo: ${action.yoyo ?? false}, ease: "sine.inOut", immediateRender: false }, ${at});
`
      } else {
        throw new Error(`${frame.id}: unknown action "${kind}"`)
      }
    }
    if (bd.view) {
      // camera move (D34): tween the SVG viewBox from the view in force to this build's view
      const nextT = r.builds.map((b2, i2) => (i2 > i && b2.view ? b[i2] : null)).find(v => v != null)
      const vdur = f2(nextT != null ? Math.max(0.3, Math.min(0.9, nextT - t - 0.02)) : 0.9)
      js += `tl.fromTo(${svgSel}, { attr: { viewBox: "${viewNow}" } }, { attr: { viewBox: "${viewBox(bd.view)}" }, duration: ${vdur}, ease: "power2.inOut", immediateRender: false }, ${f2(t)});\n`
      viewNow = viewBox(bd.view)
    }
    if (bd.zoom) {
      // 12 Nov 2026: tween between two explicit transforms. A bare tl.to read the markup's transform (the LAST zoom's end state) as its
      // start, so the first zoom of every picture flashed blank and regrew from a corner (the "jumps" at the picture screens).
      const z = zoomTransform(bd.zoom), zid = bd.zoom.id, ident = 'translate(0 0) scale(1)'
      const from = zoomState[zid] ?? ident
      if (!(zid in zoomState)) js += `tl.set(${q(zid)}, { attr: { transform: "${ident}" } }, 0);\n`
      // a zoom that the next zoom of the same picture interrupts ends where that one starts, so no tween is cut mid-way
      const nextT = r.builds.map((b2, i2) => (i2 > i && b2.zoom?.id === zid ? b[i2] : null)).find(v => v != null)
      const zdur = f2(nextT != null ? Math.max(0.3, Math.min(1.2, nextT - t - 0.02)) : 1.2)
      zoomState[zid] = `translate(${z.x} ${z.y}) scale(${z.scale})`
      js += `tl.fromTo(${q(zid)}, { attr: { transform: "${from}" } }, { attr: { transform: "${zoomState[zid]}" }, duration: ${zdur}, ease: "sine.inOut", immediateRender: false }, ${f2(t)});\n`
    }
    // 11 Dec 2026 (D40): when a build swaps content, new items fade in only after the old ones have gone (0.3 s), so old and
    // new text never overlap mid-swap; glided items replace their old copy at once.
    // Glided items move together (no stagger): a staggered re-layout crosses items over each other (Day 12 v3, 26 tokens over 4 s).
    // 12 Dec 2026 (D40): a build with xfade: true (a token restyled in place, Day 12 scene 04) crossfades old and new at once,
    // unstaggered; the out-then-in swap left a staggered row of tokens missing for up to a second.
    const swap = !bd.cut && !bd.xfade && bd.hide.some(h => !bd.glide.includes(h))
    // New items also wait for a glide to clear (0.55 s), so a title rising from the centre never passes behind them.
    const gliding = bd.items.some(it => String(it.motion).startsWith('glide'))
    let k = 0
    bd.items.forEach((it, j) => {
      const glided = String(it.motion).startsWith('glide')
      const at = t + (glided || bd.xfade ? 0 : k++ * bd.stagger) + (glided ? 0 : Math.max(swap ? 0.3 : 0, gliding ? 0.55 : 0))
      ;(r.shownAt ??= {})[it.id] = at
      // Cut groups start hidden in CSS. A sub-frame tween preserves timing on arbitrary seeks.
      js += bd.cut
        ? `tl.fromTo(${q(it.id)}, { opacity: 0 }, { opacity: 1, duration: 0.001, ease: "none", immediateRender: false }, ${f2(at)});\n`
        : motionJs(q(it.id), it.motion, f2(at), calm)
      const element = frame.builds[i].elements[j]
      if (!calm && element.type === 'chart' && element.bars?.some(b => b.count > 0)) {
        const sel = JSON.stringify(`#${sid}-${it.id} [data-bar-grow]`)
        js += `if (document.querySelector(${sel})) tl.fromTo(${sel}, { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.65, ease: "power2.out", immediateRender: false }, ${f2(at)});\n`
      }
      // These authored rings briefly accent the spoken picture part, then clear.
      if (it.id.startsWith('picture-focus-')) js += `tl.to(${q(it.id)}, { opacity: 0, duration: 0.18, ease: "power1.out" }, ${f2(at + 0.8)});\n`
    })
    // 12 Dec 2026: an item hidden by the next build before its own staggered fade-in has run stayed visible under its replacement
    // (Day 12 v3, scene 04: builds 0.8 s apart). A hide never starts before the item has finished arriving.
    for (const id of bd.hide) js += `tl.to(${q(id)}, { opacity: 0, duration: ${bd.cut || bd.glide.includes(id) ? 0.001 : id.includes("v3-label") ? 0 : bd.xfade ? 0.5 : 0.3}, ease: "power1.out" }, ${f2(Math.max(t, (r.shownAt?.[id] ?? -1) + 0.42))});\n`
    for (const [id, v] of Object.entries(bd.dim)) js += `tl.to(${q(id)}, { opacity: ${v}, duration: 0.5, ease: "power1.inOut" }, ${f2(t)});\n`
  })
  const collectQuotes = (element, id) => [
    ...(element.type === 'quote' && element.karaoke ? [{ element, id }] : []),
    ...(element.children ?? []).flatMap((child, i) => collectQuotes(child, `${id}-${child.id ?? i}`)),
  ]
  const quotes = [
    ...(frame.elements ?? []).flatMap((element, i) => collectQuotes(element, r.base[i])),
    ...(frame.builds ?? []).flatMap((build, i) => (build.elements ?? []).flatMap(
      (element, j) => collectQuotes(element, r.builds[i].items[j].id))),
  ]
  if (quotes.length) {
    const words = timingWords(JSON.parse(readFileSync(path.resolve(ctx.projDir ?? '.', 'words.json'), 'utf8')))
    for (const { element, id } of quotes) {
      if (!id) throw new Error(`${frame.id}: a karaoke quote requires an id`)
      const timed = karaokeWords(element, words)
      if (timed.some(w => w.s < ctx.start - 0.01 || w.e > ctx.end + 0.01)) throw new Error(`${frame.id}: karaoke timing outside the scene`)
      timed.forEach((w, i) => {
        const sel = q(`${id}-q-word-${i}`)
        js += `tl.set(${sel}, { attr: { fill: "${ctx.look.accents.green}" } }, ${f2(w.s)});\n`
        js += `tl.set(${sel}, { attr: { fill: "${ctx.look.ink}" } }, ${f2(w.e)});\n`
      })
    }
  }
  if (!n && !quotes.length) k.warn('illustration has no builds: nothing arrives while the voice runs (N32); add builds')
  const html = `<div class="il" id="${sid}fig">${r.svg.replace(/<svg ([^>]*)>/, '<svg $1 style="font-family:var(--sans)">').replace(/<title>[\s\S]*?<\/title>/, '')}</div>`
  return { html, js, cls: 'il-scene' }
}
