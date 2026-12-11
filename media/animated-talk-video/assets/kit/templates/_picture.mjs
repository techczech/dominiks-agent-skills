// Data-driven picture parts for illustrated video frames. Coordinates are in frame pixels.
import { stageMap, samplingDial } from './_stage-map.mjs'
import * as D from './_draw.mjs'
import * as C from './_cast.mjs'

const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]))
const n = x => +Number(x).toFixed(3)
const colour = v => ({ink:D.INK, paper:D.PAPER, teal:D.GREEN, tint:D.GT, umber:'#8b5629', warm:'#ebd5ad', muted:'#6b655b', hair:'#bfb6a7', error:'#a8321e', clear:'none'}[v] ?? v ?? D.INK)
const rect = (x,y,w,h,fill='paper',stroke='clear',rx=0,sw=2) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${colour(fill)}" stroke="${colour(stroke)}" stroke-width="${sw}"/>`
const circ = (x,y,r,fill='clear',stroke='ink',sw=3) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${colour(fill)}" stroke="${colour(stroke)}" stroke-width="${sw}"/>`
const label = (value,x,y,size=48,ink='ink',anchor='start',mono=false,role) => `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${colour(ink)}" text-anchor="${anchor}"${role?' data-text-role="'+role+'"':''}${mono?' style="font-family:var(--mono),monospace"':''}>${esc(value)}</text>`
const stroke = (path,ink='ink',sw=4,dash='') => `<path d="${path}" stroke="${colour(ink)}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${dash?'stroke-dasharray="'+dash+'"':''} fill="none"/>`
const line = (a,b,ink,sw,dash) => stroke(`M${a}L${b}`,ink,sw,dash)
const seq = (n, f) => Array.from({length:n},(_,i)=>f(i)).join('')
const local = (x,y,scale,body) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`
const part = (id, body) => `<g id="${id}">${body}</g>`
const linePath = pts => pts.map(([x,y],i)=>`${i?'L':'M'}${n(x)} ${n(y)}`).join('')
// D37: an arrow is 6 px by default, its head 30 px along each side (about 27 px long and 27 px wide); axes pass a thinner sw
const arrow = (a,b,ink='teal',dash='',sw=6) => {
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]), hl=Math.max(30,sw*5)
  const side=t=>[n(b[0]-hl*Math.cos(angle+t)),n(b[1]-hl*Math.sin(angle+t))]
  return line(a,b,ink,sw,dash)+stroke(`M${side(-.47)}L${b}L${side(.47)}`,ink,sw)
}

function photo(e,id) {
  const {x=0,y=0,w=1920,h=910}=e
  const mode=e.cover?'slice':'meet'
  return `<defs><clipPath id="${id}-mat"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs>`
    + `<g clip-path="url(#${id}-mat)"><image href="${esc(e.src)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid ${mode}"/></g>`
    + (e.frame===false?'':rect(x,y,w,h,'clear','hair',0,1))
    + (e.credit?label(e.credit,1800,990,e.creditSize??28,'muted','end',false,'source'):'')   // D38: the one credit slot, bottom right
}

// Estimate text widths for a deterministic SVG wrap. Word backgrounds, connector anchors and text
// share the same positions. The transparent rounded rect is present throughout each word's lifetime.
// Advance widths at regular weight from the bundled Geist font. This also gives
// the fill behind the word an identical width to the word's line advance.
const geistAdvance = {"0":0.663,"1":0.384,"2":0.619,"3":0.613,"4":0.615,"5":0.626,"6":0.593,"7":0.524,"8":0.604,"9":0.593," ":0.25,"!":0.213,"\"":0.346,"#":0.478,"$":0.629,"%":0.802,"&":0.62,"'":0.178,"(":0.274,")":0.274,"*":0.43,"+":0.558,",":0.201,"-":0.419,".":0.201,"/":0.48,":":0.297,";":0.297,"<":0.544,"=":0.54,">":0.544,"?":0.559,"@":0.906,"A":0.668,"B":0.68,"C":0.703,"D":0.694,"E":0.603,"F":0.59,"G":0.7,"H":0.713,"I":0.27,"J":0.597,"K":0.64,"L":0.58,"M":0.877,"N":0.743,"O":0.739,"P":0.65,"Q":0.733,"R":0.672,"S":0.64,"T":0.552,"U":0.689,"V":0.667,"W":0.945,"X":0.606,"Y":0.576,"Z":0.544,"[":0.347,"\\":0.455,"]":0.347,"^":0.426,"_":0.557,"`":0.248,"a":0.551,"b":0.595,"c":0.546,"d":0.595,"e":0.561,"f":0.395,"g":0.594,"h":0.581,"i":0.244,"j":0.26,"k":0.59,"l":0.267,"m":0.877,"n":0.581,"o":0.573,"p":0.595,"q":0.595,"r":0.379,"s":0.52,"t":0.392,"u":0.575,"v":0.536,"w":0.819,"x":0.585,"y":0.537,"z":0.537,"{":0.389,"|":0.264,"}":0.389,"~":0.523,"’":0.203,"“":0.368,"”":0.368,"‐":0.419,"–":0.591,"−":0.52,"×":0.502,"→":1,"₂":0.2778,"₃":0.2778,"₁":0.2783,"°":0.404,"π":0.5049,"√":0.5488,"Σ":0.582,"ŷ":0.5,"⁹":0.2778,"⁸":0.2783,"⁷":0.2778,"⁶":0.2783,"⁵":0.2778,"⁴":0.2778,"³":0.332,"²":0.348,"¹":0.242,"∴":0.6035}
export function advance(word,size,mono=false) {
  return size*(mono ? .603*[...word].length : [...word].reduce((sum,c)=>sum+(geistAdvance[c]??.56),0))
}

export function passage(e,id) {
  const {x=110,y=200,w=1680,size=68,leading=size*1.27,mono=false}=e
  const tokens=Array.isArray(e.words)?e.words:String(e.text??'').split(/(\n| +)/).filter(w=>w&&w!==' ')
  let left=x,top=y
  return tokens.map((token,i)=>{
    const data=typeof token==='string'?{text:token}:token
    const word=data.text
    if (word==='\n') {left=x;top+=leading;return ''}
    const width=advance(word,size,mono)
    if (left>x&&left+width>x+w) {left=x;top+=leading}
    const fill=data.fill??'#b9d9dc'
    const highlight=`<g id="${id}-word-bg-${i}" opacity="${data.highlight?1:0}">${rect(left-5,top-size*.82,width+10,size*1.04,fill,'clear',8)}</g>`
    const underline=data.underline?line([left,top+8],[left+width,top+8],data.underline,4):''
    const content=part(`${id}-word-${i}`,highlight+label(word,left,top,size,data.ink??e.ink??'ink','start',mono)+underline)
    left+=width+size*.31
    return content
  }).join('')
}

function wordBars(e,id) {
  const {x=100,y=110,w=1680,h=720,rows=[],size=42}=e
  const labelW=e.labelW??w*.22, endW=e.endW??w*.24, barW=w-labelW-endW
  const max=e.max??Math.max(...rows.map(r=>r.value),.0000001), spacing=h/(rows.length||1)
  const body=rows.map((row,i)=>{
    const yy=y+(i+.5)*spacing, width=barW*row.value/max
    const value=row.display??(row.value<.001?row.value.toFixed(4):row.value<.02?row.value.toFixed(3):row.value.toFixed(2))
    const outline=row.outline||row.guess
    return part(`${id}-row-${i}`,
      (row.separator?line([x,yy-spacing/2],[x+w,yy-spacing/2],'hair',1,'9 6'):'')
      +label(row.label,x,yy+size*.32,size,'ink')
      +part(`${id}-bar-${i}`,rect(x+labelW,yy-spacing*.24,Math.max(width,1),spacing*.48,row.outline?'clear':row.ink??'teal',row.outline?'umber':'clear',3))
      +(row.segment?part(`${id}-segment-${i}`,rect(x+labelW+barW*row.segment.from/max,yy-spacing*.24,
          barW*(row.value-row.segment.from)/max,spacing*.48,row.segment.ink??'umber','clear',0)):'')
      +(e.numbers===false?'':label(value,x+labelW+Math.max(width,1)+14,yy+size*.29,Math.max(34,size*.89),'ink','start',true))
      +(outline?part(`${id}-guess-${i}`,rect(x-10,yy-spacing*.43,labelW-20,spacing*.86,'clear','umber',8,2)+
        (row.guess?label('our guess',x+w-133,yy+size*.29,31,'umber','start',false,'axis') : '')):''))
  }).join('')
  return line([x+labelW,y],[x+labelW,y+h],'hair',1)+body+(e.source?label(e.source,1800,990,e.sourceSize??28,'muted','end',false,'source'):'')
}

export function plot(e,id) {
  const {x=100,y=100,w=1650,h=720,domain=[0,1,0,1],series=[],size=35}=e
  const [xmin,xmax,ymin,ymax]=domain
  const px=a=>x+w*(a-xmin)/(xmax-xmin)
  const py=b=>y+h-h*(e.log?(Math.log(b)-Math.log(ymin))/(Math.log(ymax)-Math.log(ymin)):(b-ymin)/(ymax-ymin))
  const xy=([a,b])=>[px(a),py(b)]
  const xTicks=e.xTicks??[], yTicks=e.yTicks??[]
  const axes=e.axes===false?'':line([x,y],[x,y+h],'ink',3)+line([x,y+h],[x+w,y+h],'ink',3)
    +xTicks.map(v=>line([px(v),y+h],[px(v),y+h+8],'ink',2)+label(v,px(v),y+h+37,size,'muted','middle',false,'axis')).join('')
    +yTicks.map(v=>line([x,py(v)],[x+w,py(v)],'hair',1)+label(e.percent?`${+(v*100).toPrecision(3)}%`:v,x-14,py(v)+11,size,'muted','end',false,'axis')).join('')
    +(e.xlabel?label(e.xlabel,x+w,y+h+(xTicks.length?78:42),size,'ink','end',false,'axis'):'')
    +(e.ylabel?label(e.ylabel,x,y-18,size,'ink','start',false,'axis'):'')
  const body=series.map((s,i)=>{
    const pts=(s.points??[]).map(xy)
    if (s.kind==='points') return part(`${id}-series-${i}`,`<g opacity="${s.opacity??1}">${pts.map(([a,b])=>circ(a,b,s.r??7,s.hollow?'paper':s.ink??'teal',s.hollow?s.ink??'teal':'clear',s.sw??3)).join('')}</g>`)
    if (s.kind==='columns') return part(`${id}-series-${i}`,pts.map(([a,b])=>rect(a-(s.width??18)/2,b,s.width??18,py(0)-b,s.ink??'teal')).join(''))
    if (s.kind==='errors') return part(`${id}-series-${i}`,pts.map((a,j)=>j%2?'':line(a,pts[j+1],s.ink,s.sw??3)).join(''))
    if (s.kind==='area') return part(`${id}-series-${i}`,`<path d="${linePath(pts)}Z" fill="${colour(s.ink??'tint')}" opacity="${s.opacity??.6}"/>`)
    return part(`${id}-series-${i}`,stroke(linePath(pts),s.ink??'teal',s.sw??6,s.dash))
  }).join('')
  return axes+`<defs><clipPath id="${id}-area"><rect x="${x-2}" y="${y-2}" width="${w+4}" height="${h+4}"/></clipPath></defs><g clip-path="url(#${id}-area)">${body}</g>`
}

function nodeTree(e,id) {
  const {nodes=[],edges=[],radius=48,size=48}=e
  return edges.map(([a,b,text,ink],i)=>{
    const A=nodes[a], B=nodes[b]
    const start=[A.x,A.y+(A.h??radius*2)/2], end=[B.x,B.y-(B.h??radius*2)/2]
    return part(`${id}-edge-${i}`,line(start,end,ink??'teal',4)+(text?label(text,(start[0]+end[0])/2+13,(start[1]+end[1])/2-8,34,'muted'):''))
  }).join('')+nodes.map((a,i)=>part(`${id}-node-${i}`,
    (a.w?rect(a.x-a.w/2,a.y-(a.h??96)/2,a.w,a.h??96,'paper',a.ink??'teal',10,3)
      :a.bare?'':circ(a.x,a.y,a.r??radius,'paper',a.ink??'teal',3))
    +label(a.text,a.x,a.y+(a.size??size)*.33,a.size??size,a.ink??'ink','middle',e.mono))).join('')
}

export function pagePositions(words,match,cols=3) {
  const isHit=new RegExp(match,'i')
  const columnWidth=1760/cols
  const line=36
  let row=0, left=0
  return words.map((word)=>{
    const hit=isHit.test(word)
    const width=hit ? Math.max(78,advance(word,34)+10) : Math.max(10,Math.min(27,6+word.length*2.1))
    if (left+width>columnWidth-26) { left=0;row++ }
    const column=Math.floor(row/23),y=(row%23)*line,x=column*columnWidth+left
    left+=width+4
    return {x,y,width,hit,word}
  })
}
function scriptPage(e,id) {
  const {x=80,y=80,w=1760,h=820,words=[],match='^models?[,.!?]?$',pageColumns=3}=e
  const positions=pagePositions(words,match,pageColumns)
  let index=0
  const maxX=Math.max(1760,...positions.map(p=>p.x+p.width))
  const objects=positions.map(({x:xx,y:yy,width,hit,word})=>hit
    ? part(`${id}-hit-${index++}`,rect(xx,yy-1,width,34,e.lit?'tint':'paper',e.lit?'clear':'hair',4,1)
      +label(word.replace(/[,.!?]$/,''),xx+4,yy+24,34,'teal'))
    : rect(xx,yy+12,width,8,'hair'))
  return `<g transform="translate(${x} ${y}) scale(${w/maxX} ${h/820})">${objects.join('')}</g>`
}

function cloud(e,id) {
  return e.items.map((item,i)=>{
    const {x,y,size=40,word,shared,chip=false,value,ink='ink'}=item
    const width=advance(word,size), off=width+size*.34
    const valueX=off+16
    const full=off+(shared?advance(shared,size):0)+(value?advance(value,Math.max(34,size*.74),true)+20:0)
    return part(`${id}-term-${i}`,(chip?rect(x-12,y-size*.84,full+26,size*1.13,'tint','clear',12):'')
      +label(word,x,y,size,ink)+ (shared?label(shared,x+off,y,size,item.sharedInk??'muted'):'')
      +(value?label(value,x+valueX,y,Math.max(34,size*.74),'teal','start',true):''))
  }).join('')
}

function grid(e,id) {
  const {x=100,y=110,w=1700,h=730,rows=[],cols=rows[0]?.length??1}=e
  const widths=e.columnWidths??Array(cols).fill(w/cols),rh=h/(rows.length||1)
  const starts=widths.map((_,i)=>x+widths.slice(0,i).reduce((sum,width)=>sum+width,0))
  return rows.map((row,i)=>row.map((value,j)=>{
    const a=starts[j],cw=widths[j],b=y+i*rh, spec=typeof value==='object'?value:{text:value}
    const size=spec.size??e.size??46
    return part(`${id}-cell-${i}-${j}`,rect(a,b,cw,rh,spec.fill??(i===0?'tint':'paper'),'hair',0,1)
      + (e.border===false?'':spec.selected?rect(a+2,b+2,cw-4,rh-4,'clear','teal',0,5):'')
      +(spec.text==null?'':label(spec.text,a+16,b+rh/2+size*.34,size,spec.ink??'ink','start',e.mono)))
  }).join('')).join('')
}

function pendulum(e,id) {
  const {x=300,y=90,s=1,angle=18}=e
  const body=part(`${id}-swing`,`<g transform="rotate(${angle} 270 53)">${line([270,53],[270,610],'ink',7)+circ(270,610,50,'teal','ink',4)}</g>`)
  return local(x,y,s,line([70,42],[470,42],'ink',9)+seq(12,i=>line([75+i*33,42],[96+i*33,15],'hair',3))
    +stroke('M125 607 Q270 690 414 607','hair',3,'9 9')+line([270,53],[270,609],'hair',3,'9 9')+body+circ(270,53,11,'paper','ink',4))
}
function molecule(e) {
  const {x=0,y=0,s=1}=e
  return local(x,y,s,line([150,145],[42,230],'ink',14)+line([150,145],[258,230],'ink',14)+circ(150,145,55,'ink','ink')+
    circ(42,230,31,'teal','ink')+circ(258,230,31,'teal','ink')+stroke('M102 196 Q150 251 198 196','umber',4)+label('104.5°',150,295,40,'umber','middle'))
}
function gas(e,id) {
  const {x=100,y=80,s=1,level=150,real=false}=e
  return local(x,y,s,rect(68,61,520,715,'clear','ink',12,7)+part(`${id}-volume`,rect(70,level+62,516,712-level,'tint'))
    +part(`${id}-piston`,rect(68,level,520,62,'warm','ink',8,5)+rect(308,7,47,level-6,'warm','ink',4,5))
    +part(`${id}-particles`,seq(43,i=>{
      const a=94+(i*181)%463,b=level+84+(i*133)%Math.max(1,660-level)
      return (real?circ(a,b,20,'clear','hair',1):'')+circ(a,b,real?8:4,'teal','clear')
    })))
}

function neuron(e,id) {
  const {x=0,y=0,s=1,network=false,active=-1,numbers=false}=e
  const layers=network?[[[95,95],[95,255],[95,415]],[[340,60],[340,190],[340,320],[340,450]],[[620,150],[620,355]]]:
    [[[48,88],[48,259],[48,430]],[[420,259]],[[615,259]],[[785,259]]]
  const lines=layers.slice(0,-1).map((layer,i)=>layer.map((p,j)=>layers[i+1].map((q,k)=>{
    const on=i===0&&active===j
    const width=on?10:4
    const a=[p[0]+34,p[1]], b=[q[0]-34,q[1]]
    const l=line(a,b,on?'teal':'hair',width)
    return part(`${id}-ed-${i}-${j}-${k}`,l+(!network&&i===0?label((numbers?['w₁ = 0.6','w₂ = 0.5','w₃ = 0.3']:['w₁','w₂','w₃'])[j],p[0]+144,(p[1]+q[1])/2-(j===0?72:36),41,'ink','middle'):''))
  }).join('')).join('')).join('')
  const symbols=network?[]:[['x₁','x₂','x₃'],['Σ'],['f'],['ŷ']]
  return local(x,y,s,lines+layers.map((layer,i)=>layer.map(([a,b],j)=>
    part(`${id}-nd-${i}-${j}`,circ(a,b,network?27:38,i>0&&active>=3?'tint':'paper','teal',4)
    +(network?'':label(symbols[i][j],a,b+15,43,'ink','middle'))
    +(numbers&&i===0?label(['0.8','0.2','0.5'][j],a,b+81,36,'umber','middle'):''))
  ).join('')).join(''))
}
function clock(e) {
  const {x=800,y=380,r=150,hour=7,minute=50}=e
  const position=(i,length)=>[x+length*Math.sin(i*Math.PI/30),y-length*Math.cos(i*Math.PI/30)]
  return circ(x,y,r,'paper','ink',5)+seq(60,i=>line(position(i,r*(i%5?.93:.85)),position(i,r*.97),i%5?'hair':'ink',i%5?2:4))
    +line([x,y],position(hour*5+minute/12,r*.55),'ink',9)+line([x,y],position(minute,r*.75),'teal',7)+circ(x,y,8,'ink','clear')
}
function links(e,id) {
  return e.links.map((l,i)=>{
    const {a,b,bend=0,control,ink='teal',dash,head=false}=l, width=l.width??(head?6:4)   // D37: a link with a head is an arrow, 6 px
    if (control) {
      const [c,d]=control
      const tangent=Math.atan2(b[1]-d[1],b[0]-d[0])
      return part(`${id}-link-${i}`,stroke(`M${a}C${c} ${d} ${b}`,ink,width,dash)
        +(head?D.arrowHead(...b,tangent,colour(ink),width,30):''))
    }
    if (!bend) return part(`${id}-link-${i}`,head?arrow(a,b,ink,dash,width):line(a,b,ink,width,dash))
    return part(`${id}-link-${i}`,stroke(`M${a}Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2+bend} ${b}`,ink,width,dash))
  }).join('')
}
function marks(e,id) {
  return e.marks.map((m,i)=>{
    const {x,y,r=14,ink='teal',kind='ring',text,size=36}=m
    if (kind==='arc') {
      const coord=a=>[n(x+r*Math.cos(a)),n(y+r*Math.sin(a))]
      const a=coord(m.start),b=coord(m.end),difference=m.end-m.start
      return part(`${id}-m-${i}`,stroke(`M${a}A${r} ${r} 0 ${Math.abs(difference)>Math.PI?1:0} ${difference>0?1:0} ${b}`,ink,m.sw??4))
    }
    if (kind==='tick') return part(`${id}-m-${i}`,stroke(`M${x-r} ${y}l${r*.65} ${r*.65}l${r*1.35} ${-r*1.6}`,ink,Math.max(4,r*.24)))
    if (kind==='box') return part(`${id}-m-${i}`,rect(x,y,m.w,m.h,m.fill??'clear',ink,m.rx??8,m.sw??3))
    if (kind==='bracket') return part(`${id}-m-${i}`,stroke(`M${x} ${y-13}v13h${m.w}v-13`,ink,3)+(text?label(text,x+m.w/2,y+40,size,ink,'middle'):''))
    if (kind==='cut') return part(`${id}-m-${i}`,stroke(`M${x-r} ${y-r}L${x+r} ${y+r}M${x+r} ${y-r}L${x-r} ${y+r}`,ink,5))
    return part(`${id}-m-${i}`,circ(x,y,r,kind==='dot'?ink:'clear',ink,m.sw??4)+(text?label(text,x+r+12,y+10,size,ink):''))
  }).join('')
}
function timeline(e,id) {
  const {x=120,y=530,w=1680,start,end,events=[]}=e
  const pos=t=>x+(t-start)*w/(end-start)
  return arrow([x,y],[x+w,y],'ink','',4)+events.map(([time,name,ink,labelLift=0,display=time,offset=65],i)=>part(`${id}-event-${i}`,
    circ(pos(time),y,11,ink??'teal','paper',3)+label(display,pos(time),y+offset,e.size??39,'ink','middle',false,'axis')
    +(name? label(name,pos(time),y-36-labelLift,e.size??39,ink??'teal','middle'):''))).join('')
}

function vignette(e,id) {
  const {x=0,y=0,s=1,kind}=e
  let body=''
  if (kind==='circuit') {
    body=stroke('M110 290V75H465V290H330 M257 290H110','ink',8)+line([257,249],[257,331],'ink',7)+line([330,225],[330,355],'ink',7)
      +circ(465,160,53,'warm','ink',5)+stroke('M434 131L496 189M496 131L434 189','ink',5)+label('+',352,286,40)+arrow([155,75],[270,75],'teal')
  } else if (kind==='water') {
    body=stroke('M96 285V85Q96 58 131 58H430Q470 58 470 93V273Q470 317 427 317H110','teal',17)
      +circ(98,283,53,'tint','ink',5)+stroke('M69 307L109 250L124 306Z','ink',4)
      +stroke('M439 117L501 180L439 244ZM501 117L439 180L501 244Z','ink',5)+arrow([174,58],[285,58],'umber')
  } else if (kind==='gears') {
    body=[[198,195,113,12],[392,257,81,10]].map(([a,b,r,teeth],i)=>part(`${id}-gear-${i}`,circ(a,b,r,'tint','ink',6)+circ(a,b,r*.32,'paper','ink',5)
      +seq(teeth,j=>`<g transform="rotate(${j*360/teeth} ${a} ${b})">${rect(a-14,b-r-13,28,27,'tint','ink',2,3)}</g>`))).join('')
  } else if (kind==='gate') {
    body=line([40,108],[180,108],'ink',5)+line([40,207],[180,207],'ink',5)+line([342,156],[511,156],'ink',5)
      +stroke(e.or?'M180 65Q255 156 180 247Q290 248 348 156Q290 62 180 65Z':'M180 65H244A91 91 0 0 1 244 247H180Z','teal',6)
      +label(e.or?'OR':'AND',253,169,39,'ink','middle')
      +(e.bits?label('1',85,94,41,'umber')+label('0',85,199,41,'umber')+label(e.or?'1':'0',415,143,41,'teal'):'')
  } else if (kind==='book') {
    body=stroke('M280 112Q198 55 62 87V331Q191 312 280 358Q371 312 498 331V87Q367 55 280 112Z','ink',5)+line([280,113],[280,357],'ink',4)
      +seq(9,i=>stroke(`M83 ${116+20*i}Q185 ${104+20*i} 254 ${130+20*i}M304 ${130+20*i}Q392 ${105+20*i} 475 ${115+20*i}`,'hair',4))
      +(e.word?rect(109,193,102,17,'tint')+arrow([113,277],[160,213],'teal'):'')
  } else if (kind==='shelves') {
    body=seq(4,row=>line([18,92+87*row],[548,92+87*row],'ink',5)+seq(16,i=>rect(22+i*32,86+row*87-(37+(i*11+row*7)%40),24,37+(i*11+row*7)%40,['hair','tint','warm'][i%3],'ink',1,1)))
  } else if (kind==='block') {
    body=line([30,283],[520,283],'ink',5)+rect(174,153,170,126,'warm','ink',3,4)
      +arrow([52,215],[169,215],'teal')+arrow([350,216],[507,216],'umber')+label('F',86,202,44,'teal')+label('a',409,203,44,'umber')
  } else if (kind==='particles') {
    body=rect(10,15,260,300,'clear','ink',4,4)+seq(75,i=>circ(24+i*127%233,29+i*61%273,3.7,'teal','clear'))
      +line([292,315],[551,315],'ink',3)+line([292,315],[292,34],'ink',3)
      +seq(19,i=>{const h=240*(i/7)**2*Math.exp(1-(i/7)**2);return rect(295+i*13,315-h,10,h,'teal')})
  } else if (kind==='door') {
    body=rect(18,20,254,289,'warm','umber',12,4)+rect(35,37,220,255,'clear','umber',4,2)
      +stroke('M52 270L72 250M235 58L215 78','umber',2)+circ(230,170,7,'umber','clear')+label(e.text,145,181,48,'ink','middle')
  } else if (kind==='rope') {
    body=stroke(e.wave?'M60 210Q140 193 220 210T380 210T540 210':'M60 210H540','umber',10)+circ(35,210,24,'paper','umber',7)+circ(565,210,24,'paper','umber',7)
  } else if (kind==='viewfinder') {
    body=stroke('M12 74V14H92M468 14H548V74M548 315V375H468M92 375H12V315','teal',5)+stroke('M259 194H301M280 173V215','hair',3)
  } else if (kind==='reader') {
    body=C.person(id+'-reader',254,350,{pose:'hold',s:1.55,who:'main'})+local(115,147,.45,vignette({kind:'book'},id+'-book'))
  } else {
    throw new Error(`Unknown picture vignette ${kind}`)
  }
  return local(x,y,s,body)
}
function venn(e,id) {
  const {x=0,y=0,s=1,mode='outline'}=e
  const union=mode==='or', intersect=mode==='and'
  return local(x,y,s,`<defs><clipPath id="${id}-left"><circle cx="235" cy="180" r="151"/></clipPath></defs>`
    +circ(235,180,151,union?'tint':'clear','teal',4)+circ(415,180,151,union?'tint':'clear','umber',4)
    +(intersect?`<g clip-path="url(#${id}-left)">${circ(415,180,151,'warm','clear')}</g>`:'')
    +seq(40,i=>circ(80+i*83%490,62+i*79%240,5,i%2?'teal':'umber','clear'))
    +label('contains “model”',158,375,36,'teal','middle')+label('contains “wrong”',499,375,36,'umber','middle'))
}
function chat(e,id) {
  const types=e.parts??['frame',...e.messages.map((_,i)=>'msg:'+i)]
  return types.map(partName=>D.chatEl(id+'-'+partName.replace(':','-'),{...e,parts:[partName]})).join('')
}

export const PICTURE_TYPES = {
  photo, passage, wordBars, plot, nodeTree, scriptPage, cloud, grid, pendulum, molecule,
  gas, neuron, stageMap, samplingDial, clockFace:clock, links, marks, timeline, vignette, venn, mockChat:chat,
}

export function pictureGroup(e,id,draw) {
  const content=(e.children??[]).map((child,i)=>{
    const name=`${id}-${child.id??i}`
    const body=draw(child,name,e)
    return child.id || child.opacity != null
      ? `<g id="${name}"${child.opacity != null?` opacity="${child.opacity}"`:''}>${body}</g>`
      : body
  }).join('')
  return `<g id="${id}-canvas" transform="${poseString(e.pose)}">${content}</g>`
}
export function poseString(p={}) {
  const {x=0,y=0,s=1,angle=0,cx=0,cy=0,sx=s,sy=s}=p
  return `translate(${x} ${y}) rotate(${angle} ${cx} ${cy}) scale(${sx} ${sy})`
}
