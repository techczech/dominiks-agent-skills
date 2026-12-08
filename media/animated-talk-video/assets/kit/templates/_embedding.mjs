// Diagram geometry and rendering for embedding illustrations. All coordinates are frame pixels.
import * as D from './_draw.mjs'
import { tb, twEst, wants } from './_geom.mjs'

const escape = value => String(value ?? '').replace(/[&<>"']/g,
  c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'}[c]))
const rect = (x,y,w,h,fill,extra='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`
const circle = (x,y,r,fill,stroke=fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="4"/>`
const line = (a,b,color,dash='') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="4" stroke-linecap="round" ${dash?'stroke-dasharray="'+dash+'"':''}/>`
const label = (t,fill,id) => `<text${id?' id="'+id+'"':''} x="${t.ax}" y="${t.base}" font-size="${t.size}" text-anchor="${t.anchor}" fill="${fill}">${escape(t.text)}</text>`
const box = t => [t.x,t.y,t.w,t.h]
const shifted = (point, dx, dy) => [point[0]+dx,point[1]+dy]
const bounds = boxes => {
  if (!boxes.length) return [0,0,0,0]
  const x = Math.min(...boxes.map(b=>b[0])), y = Math.min(...boxes.map(b=>b[1]))
  return [x,y,Math.max(...boxes.map(b=>b[0]+b[2]))-x,Math.max(...boxes.map(b=>b[1]+b[3]))-y]
}
const layout = (parts,textBoxes,segs=[]) => {
  const [x,y,w,h] = bounds(Object.values(parts))
  return {x,y,w,h,parts,textBoxes,kind:'picture',segs,solids:[]}
}
const edge = (a,b,gap) => {
  const size = Math.hypot(b[0]-a[0],b[1]-a[1])
  const shift = size ? Math.min(gap,size*.36) / size : 0
  return [a[0]+(b[0]-a[0])*shift,a[1]+(b[1]-a[1])*shift]
}
const arrowPath = (a,b) => {
  const ang=Math.atan2(b[1]-a[1],b[0]-a[0])
  const tip=turn=>shifted(b,-20*Math.cos(ang+turn),-20*Math.sin(ang+turn))
  return `M${a}L${b}M${tip(-.52)}L${b}L${tip(.52)}`
}
const arrow = (a,b,color,width=5) => `<path d="${arrowPath(a,b)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
const scale = (v,a,b) => (v-a)/(b-a)

export function mapGeometry(e, view) {
  const target = e.views?.[view]
  const [loX,hiX,loY,hiY] = target?.domain ?? e.domain ?? [0,1,0,1]
  const coords = ([u,v]) => [
    e.x+e.w*scale(u,loX,hiX), e.y+e.h*(1-scale(v,loY,hiY)),
  ].map(n=>Math.round(n*100)/100)
  const points = new Map(e.points.map(p=>{
    const location=target?.points?.[p.id]
    return [p.id,{...p,pos:coords(location ?? p.xy),visible:!target || !!location}]
  }))
  const edges = (e.arrows ?? []).concat((e.links ?? []).map(l=>({...l,dotted:true}))).flatMap(l=>{
    const p=points.get(l.from), q=points.get(l.to)
    if (!p || !q) return []
    const a=edge(p.pos,q.pos,p.kind==='photo'?70:21)
    const b=edge(q.pos,p.pos,q.kind==='photo'?70:30)
    return [{...l,a,b,visible:p.visible && q.visible}]
  })
  return {points,edges}
}
const pointLabel = p => {
  const side=p.labelSide ?? 'n', size=p.size ?? 44, [x,y]=p.pos
  const radius=p.kind==='photo'?60:13
  const dx=side.includes('w')?-radius-12:side.includes('e')?radius+12:0
  const dy=side.includes('n')?-radius-11:side.includes('s')?radius+size*.84+10:size*.34
  return tb(x+dx+(p.labelDx??0),y+dy+(p.labelDy??0),p.label,size,dx<0?'end':dx>0?'start':'middle')
}
const edgeLabel = l => tb((l.a[0]+l.b[0])/2+(l.labelDx??0),(l.a[1]+l.b[1])/2+(l.labelDy??-20),l.value,l.size??34,'middle')
const dotBox = p => p.kind==='photo'?[p.pos[0]-75,p.pos[1]-55,150,110]:[p.pos[0]-15,p.pos[1]-15,30,30]
function mapLayout(e) {
  const g=mapGeometry(e,e.view), want=wants(e), parts={},textBoxes=[],segs=[]
  for (const p of g.points.values()) {
    if (!p.visible) continue
    if (want('dot:'+p.id)) parts['dot:'+p.id]=dotBox(p)
    if (p.label && want('label:'+p.id)) {
      const t=pointLabel(p); parts['label:'+p.id]=box(t); textBoxes.push(t)
    }
  }
  for (const l of g.edges) {
    if (!l.visible) continue
    const key=(l.dotted?'link:':'arrow:')+l.id
    if (want(key)) {
      parts[key]=bounds([[...l.a,1,1],[...l.b,1,1]])
      segs.push([...l.a,...l.b])
    }
    if (l.value != null && want('value:'+l.id)) {
      const t=edgeLabel(l); parts['value:'+l.id]=box(t); textBoxes.push(t)
    }
  }
  return layout(parts,textBoxes,segs)
}
export function mapTransforms(e, view) {
  const g=mapGeometry(e,view)
  const want=wants(e)
  const points=[...g.points.values()].flatMap(p=>want('dot:'+p.id)||(p.label&&want('label:'+p.id))
    ? [[`point-${p.id}`,{attributes:{transform:'translate('+p.pos.join(' ')+')'}, opacity:p.visible?1:0}]] : [])
  const edges=g.edges.flatMap(l=>{
    const name=(l.dotted?'link':'arrow')+'-'+l.id
    const shape=l.dotted?{x1:l.a[0],y1:l.a[1],x2:l.b[0],y2:l.b[1]}:{d:arrowPath(l.a,l.b)}
    const score=edgeLabel(l)
    return [
      ...(want(name.replace('-',':'))?[[name,{attributes:shape,opacity:l.visible?1:0}]]:[]),
      ...(l.value!=null&&want('value:'+l.id)?[['value-'+l.id,{attributes:{x:score.ax,y:score.base},opacity:l.visible?1:0}]]:[]),
    ]
  })
  return Object.fromEntries(points.concat(edges))
}
export function meaningMap(e,id) {
  const g=mapGeometry(e,e.view), want=wants(e), drawings=[]
  for (const l of g.edges) {
    const key=(l.dotted?'link:':'arrow:')+l.id
    if (want(key)) {
      const shape=l.dotted?line(l.a,l.b,l.ink??D.MUTED,'4 11'):arrow(l.a,l.b,l.ink??D.GREEN)
      drawings.push(shape.replace(/^<(line|path)/,`<$1 id="${id}-${key.replace(':','-')}" opacity="${l.visible?1:0}"`))
    }
    if (l.value != null && want('value:'+l.id)) {
      const score=label(edgeLabel(l),l.ink??D.INK,id+'-value-'+l.id)
      drawings.push(score.replace(/^<text /,`<text opacity="${l.visible?1:0}" `))
    }
  }
  for (const p of g.points.values()) {
    const ink=p.ink??D.GREEN
    const content=[]
    if (want('dot:'+p.id)) {
      if (p.kind==='photo') content.push(
        `<image href="${escape(p.src)}" x="-75" y="-55" width="150" height="110" preserveAspectRatio="xMidYMid meet"/>`,
        rect(-75,-55,150,110,'none',`stroke="${D.MUTED}"`))
      else if (p.kind==='query') content.push(`<path d="M0,-16L16,0L0,16L-16,0Z" fill="${ink}"/>`)
      else if (p.kind==='passage') content.push(rect(-10,-10,20,20,ink))
      else if (p.kind==='result') content.push(circle(0,0,16,'none',ink))
      else content.push(circle(0,0,p.r??10,ink))
    }
    if (p.label && want('label:'+p.id)) content.push(label(pointLabel({...p,pos:[0,0]}),p.labelInk??D.INK,id+'-label-'+p.id))
    if (content.length) drawings.push(D.g(id+'-point-'+p.id,content,`transform="translate(${p.pos.join(' ')})" opacity="${p.visible?1:0}"`))
  }
  return D.g(id+'-map',drawings)
}

const cellMargins = e => {
  const {x,y,n,cols,pitch}=e
  const rows=Math.floor(n/cols), partial=n%cols
  return {x,y,rows,partial,pitch,w:Math.min(n,cols)*pitch,h:Math.ceil(n/cols)*pitch}
}
export function cellField(e,id) {
  const l=cellMargins(e), want=wants(e), fill=e.fill??D.GREEN
  const {x,y,w,rows,partial,pitch}=l, size=e.cell??pitch*.76
  const pattern=id+'-pattern'
  const shapes=want('cells')?[
    `<defs><pattern id="${pattern}" x="${x}" y="${y}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse">${rect((pitch-size)/2,(pitch-size)/2,size,size,fill)}</pattern></defs>`,
    rows?rect(x,y-rows*pitch,w,rows*pitch,`url(#${pattern})`):'',
    partial?rect(x,y-(rows+1)*pitch,partial*pitch,pitch,`url(#${pattern})`):'',
  ]:[]
  if (want('label') && e.label) shapes.push(label(tb(x+w/2,y+(e.labelSize??44)+11,e.label,e.labelSize??44,'middle'),D.INK))
  return D.g(id+'-field',shapes)
}
function cellLayout(e) {
  const {x,y,w,h}=cellMargins(e), want=wants(e),parts={},text=[]
  if (want('cells')) parts.cells=[x,y-h,w,h]
  if (want('label') && e.label) {
    const t=tb(x+w/2,y+(e.labelSize??44)+11,e.label,e.labelSize??44,'middle')
    parts.label=box(t); text.push(t)
  }
  return layout(parts,text)
}

function trackParts(e) {
  const [a,b]=e.domain, want=wants(e), step=e.h/(e.layers-1), parts={},texts=[],items=[]
  for (let i=0;i<e.layers;i++) {
    if (!want('row:'+i)) continue
    const y=e.y+i*step
    items.push({key:'row-'+i,a:[e.x,y],b:[e.x+e.w,y],ink:D.HAIR})
    parts['row:'+i]=[e.x,y,e.w,1]
    const text=e.rowLabels?.[i]
    if (text) texts.push(tb(e.x-24,y+11,text,e.rowSize??34,'end'))
  }
  for (const [i,text] of (e.ends??[]).entries()) {
    if (want('end:'+i)) texts.push(tb(e.x+i*e.w,e.y-34,text,42,i===0?'start':'end'))
  }
  for (const t of e.tracks) {
    const points=t.values.map((v,i)=>[e.x+e.w*scale(v,a,b),e.y+i*step])
    points.forEach((p,i)=>{
      const key='track:'+t.id+':'+i
      if (!want(key)) return
      parts[key]=[p[0]-10,p[1]-10,20,20]
      items.push({key:key.replaceAll(':','-'),p,a:points[i-1],ink:t.ink})
    })
  }
  return {parts,texts,items}
}
export function layerTrack(e,id) {
  const {texts,items}=trackParts(e)
  return D.g(id+'-track',[
    ...items.map(i=>D.g(id+'-'+i.key,[
      i.a?line(i.a,i.p??i.b,i.ink):'',
      i.p?circle(...i.p,8,i.ink):'',
    ])),
    ...texts.map(t=>label(t,D.MUTED)),
  ])
}
function trackLayout(e) {
  const {parts,texts}=trackParts(e)
  return layout(parts,texts)
}

function concordanceParts(e) {
  const {x,y,keyX=x,size=44,lines}=e, want=wants(e), gap=19
  const parts={},text=[]
  lines.forEach((row,i)=>{
    if (!want('line:'+i)) return
    const base=y+i*size*1.5
    const before=row.left.split(/\s+/).filter(Boolean)
    let left=keyX-gap-twEst(before.join(' '),size)
    const pitch=twEst(' ',size)
    const texts=before.map((word,j)=>{
      const t={...tb(left,base,word,size),i,j,kind:'left',hit:(row.highlight??[]).includes(j)}
      left+=t.w+pitch
      return t
    })
    const keyword={...tb(keyX,base,row.key,size),kind:'key'}
    const after={...tb(keyX+keyword.w+gap,base,row.right??'',size),kind:'right'}
    text.push(...texts,keyword,...(row.right?[after]:[]))
    parts['line:'+i]=bounds(texts.concat(keyword,after).map(box))
    parts['key:'+i]=box(keyword)
  })
  return {parts,text}
}
export function concordance(e,id) {
  const l=concordanceParts(e)
  return D.g(id+'-concordance',[
    ...l.text.filter(t=>t.hit).map(t=>rect(t.x-5,t.y+1,t.w+10,t.h+3,D.GT,
      `id="${id}-word-bg-${t.i}-${t.j}" rx="6" opacity="0"`)),
    ...l.text.map(t=>label(t,t.kind==='key'?D.GREEN:D.INK)),
  ])
}
function concordanceLayout(e) {
  const {parts,text}=concordanceParts(e)
  return layout(parts,text)
}

function axesParts(e) {
  const origin=[e.x,e.y], want=wants(e),parts={},texts=[],lines=[]
  const v=e.axes.map(a=>a.dir.map(s=>s*e.size))
  v.forEach((a,i)=>{
    if (!want('axis:'+i)) return
    const end=shifted(origin,...a), spec=e.axes[i]
    const t=tb(end[0]+(spec.dx??0),end[1]+(spec.dy??0),spec.label,44,spec.anchor??'middle')
    parts['axis:'+i]=bounds([[...origin,1,1],[...end,1,1],box(t)])
    lines.push({a:origin,b:end,arrow:true}); texts.push(t)
  })
  const points=[]
  for (const [i,p] of e.points.entries()) {
    const pos=p.v.reduce((point,s,j)=>shifted(point,s*v[j][0],s*v[j][1]),origin)
    if (want('guides:'+i)) p.v.forEach((s,j)=>lines.push({a:pos,b:shifted(origin,s*v[j][0],s*v[j][1])}))
    if (want('point:'+i)) {
      const t=tb(pos[0]+30,pos[1]-10,p.label,44)
      parts['point:'+i]=bounds([[pos[0]-9,pos[1]-9,18,18],box(t)])
      points.push(pos); texts.push(t)
    }
  }
  return {parts,texts,lines,points}
}
export function axes3d(e,id) {
  const g=axesParts(e)
  return D.g(id+'-axes',[
    ...g.lines.map(l=>l.arrow?arrow(l.a,l.b,D.MUTED,3):line(l.a,l.b,D.GREEN,'5 10')),
    ...g.points.map(p=>circle(...p,9,D.GREEN)),
    ...g.texts.map(t=>label(t,D.INK)),
  ])
}
function axesLayout(e) {
  const {parts,texts,lines}=axesParts(e)
  return layout(parts,texts,lines.map(l=>[...l.a,...l.b]))
}
export const EMBEDDING_TYPES = {meaningMap,cellField,layerTrack,concordance,axes3d}
export const EMBEDDING_LAYOUTS = {meaningMap:mapLayout,cellField:cellLayout,layerTrack:trackLayout,
  concordance:concordanceLayout,axes3d:axesLayout}
