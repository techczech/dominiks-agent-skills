// section: a "##" divider. Variants: section (default), title, closing (also used for the deck title slide).
// slide: { title, accent, variant, kicker?, subtitle?, byline?, picture? }   (no kicker unless given: Dominik's note 1)
// Section card (D39, 11 Dec 2026): the picture large above the title (1500 px wide, 560-600 px tall: 40% of the frame or more), the title
//   centred under it in the display face at 120-140 px (two lines at most), the block centred vertically, on the section tint (distinct
//   from content screens). The picture fades in, then the title words rise in. `picture` = image src (path relative to the project) or an
//   icon name; a card without one is drawn title-only and reported (prerelease fails it, N47). `quick: true` is retired: drawn as this card.
//   Hold (prerelease): max(2.5 s, 1.2 s + 0.3 s per title word).
// title / closing: the title left with an accent bar, optional picture right (D6), 640 x 360.
import { kit, esc } from './_kit.mjs'
import { isImageSrc } from './_geom.mjs'

export const layout = 'section'
export const aliases = ['title', 'closing']
export const units = () => []          // no builds: the words arrive by themselves just after the cut

export const css = `
.sect .stack { position: absolute; left: 120px; right: 120px; top: 70px; bottom: 90px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 44px; text-align: center; }
.sect .pic { flex: none; width: 1500px; height: 600px; border-radius: 28px; overflow: hidden; display: flex; align-items: center; justify-content: center; background: var(--paper); color: var(--green); }
.sect.two .pic { height: 560px; }
.sect .pic img { width: 100%; height: 100%; object-fit: contain; display: block; }
.sect .pic .ico, .sect .pic .ico svg { width: 360px; height: 360px; display: block; }
.sect h1 { margin: 0; max-width: 1600px; line-height: 1.06; font-family: var(--display); font-weight: var(--dw); letter-spacing: var(--track); }
.sect h1 .w { display: inline-block; }
.sect .kicker { font-size: 44px; letter-spacing: 0.06em; }
.ttl .wrap { position: absolute; left: 160px; top: 330px; width: 1600px; }
.ttl h1 { font-size: 104px; line-height: 1.08; font-family: var(--display); font-weight: var(--dw); letter-spacing: var(--track); margin-top: 24px; }
.ttl h1 .w { display: inline-block; margin-right: 0.18em; }
.ttl .sub { font-size: 44px; margin-top: 34px; color: var(--muted); }
.ttl .by { font-family: var(--mono); font-size: 26px; letter-spacing: 0.1em; text-transform: uppercase; margin-top: 40px; color: var(--muted); }
.ttl .pic { position: absolute; right: 150px; top: 360px; width: 640px; height: 360px; border-radius: 28px; overflow: hidden; display: flex; align-items: center; justify-content: center; background: var(--tint-green); font-size: 180px; color: var(--green); }
.ttl .pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ttl.has-pic .wrap { width: 900px; }
.ttl .bar { position: absolute; left: 100px; top: 330px; width: 12px; height: 380px; transform-origin: top center; }
`

// D39: 140 px for a short title, 130 px, then 120 px with two lines for a long one (about 0.55 em a character in the display face)
function titleSize(title) {
  const n = String(title ?? '').length
  if (n * 0.55 * 140 <= 1600) return { size: 140, two: false }
  if (n * 0.55 * 130 <= 1600) return { size: 130, two: false }
  return { size: 120, two: true }
}

export function render(slide, ctx) {
  const k = kit(ctx), A = `var(--${slide.accent ?? 'green'})`, v = slide.variant ?? 'section'
  const words = String(slide.title).split(' ').map(w => `<span class="w">${esc(w)}</span>`).join(' ')
  const T = k.t0
  const picBody = slide.picture ? (isImageSrc(slide.picture) ? `<img src="${esc(slide.picture)}" alt="">` : k.icon({ icon: slide.picture })) : ''
  const pic = slide.picture ? `<div class="pic" id="${ctx.sid}pic">${picBody}</div>` : ''
  if (v === 'section') {
    if (!slide.picture) k.warn(`section card "${String(slide.title).slice(0, 40)}" has no picture (D39, N47): give it slide.picture`)
    const { size, two } = titleSize(slide.title)
    const html = `<div class="stack">${pic}${slide.kicker ? `<div class="kicker" style="color:${A}">${esc(slide.kicker)}</div>` : ''}<h1 style="font-size:${size}px">${words}</h1></div>`
    const js = (pic ? k.show(`#${ctx.sid}pic`, T + 0.1, 'none') : '') + (slide.kicker ? k.show(k.q('.kicker'), T + 0.3, 'u', { travel: 20 }) : '') +
      (k.P.travel ? `tl.from(${JSON.stringify(k.q('h1 .w'))}, { opacity: 0, y: 60, duration: 0.8, stagger: ${k.P.stagger}, ease: "power3.out" }, ${T + 0.5});\n`
                  : k.show(k.q('h1'), T + 0.4, 'none'))
    return { html, js, cls: 'sect' + (two ? ' two' : '') + (pic ? ' has-pic' : ''), style: `background:var(--tint-${slide.accent ?? 'orange'})` }
  }
  // title / closing
  const picJs = pic ? k.show(`#${ctx.sid}pic`, T + 1.0, 'none') : ''
  const hp = pic ? ' has-pic' : ''
  const html = `<div class="bar" style="background:${A}"></div><div class="wrap">${slide.kicker ? `<div class="kicker" style="color:${A}">${esc(slide.kicker)}</div>` : ''}<h1>${words}</h1>${slide.subtitle ? `<div class="sub">${esc(slide.subtitle)}</div>` : ''}${slide.byline ? `<div class="by">${esc(slide.byline)}</div>` : ''}</div>${pic}`
  const js = picJs + k.draw(k.q('.bar'), T, 'Y', 0.9) + (slide.kicker ? k.show(k.q('.kicker'), T + 0.2, 'u', { travel: 20 }) : '') +
    (k.P.travel ? `tl.from(${JSON.stringify(k.q('h1 .w'))}, { opacity: 0, y: 60, duration: 0.8, stagger: ${k.P.stagger}, ease: "power3.out" }, ${T + 0.5});\n`
                : k.show(k.q('h1'), T + 0.4, 'none')) +
    (slide.subtitle ? k.show(k.q('.sub'), T + 1.6, 'u') : '') + (slide.byline ? k.show(k.q('.by'), T + 2.2, 'none') : '')
  return { html, js, cls: 'ttl' + hp }
}
