// 顔の色。線になる物 (まつげ・ふたえ・下まぶた・まゆ・口) は細い面で作り、やわらかい色 (ほほ・くちびる・まぶたの赤み) は顔の絵に、ひとみは専用の絵に描く
import * as T from 'three'
import { men, KATA, MABUTA, meTama } from './nd-kata.js'

export const IRO = {
  hada:'#fff4ef', kage:[.966,.852,.858], sakai:[.985,.795,.80], hoho:'#ff8f8c', sen:'#b8706c', // 肌・影の掛け色・影のふちの赤み・ほほ・輪郭の線
  matsuge:['#7a3b48','#1c1940','#3c3a78','#5e2c40'], ura:'#45304a', futae:'#c98a86', shita:['#74323f','#e2a7a0'], // まつげ (目頭がわ・まん中・つや・目じりがわ)・まぶたの裏・ふたえ・下まぶたの線
  mayu:['#3d52b0','#5a72cf'], kuchi:['#8d3f4d','#c06a72'],
  hitomi:['#131b5c','#2546c4','#4d93f5','#c9f1ff'], fuchi:'#101a58', doukou:'#0b1145',
}
export const EHIROSA = { hada:2048, hitomi:1024, shiro:512 } // 絵の細かさ (たて = よこ)
export const HITOMI = { x:-.008, y:.010, rx:.172, ry:.210 }
const GAMEN = { x:0, y:-.05, h:1.05 } // 顔の絵が受け持つ広さ (正面から写す)

const kami = n => { const c = document.createElement('canvas'); c.width = c.height = n; return [c,c.getContext('2d')] }
const ransu = s => () => { s = s*16807%2147483647; return s/2147483647 } // いつも同じ並びの でたらめ
const rgba = (h,a) => { const v = parseInt(h.slice(1),16); return `rgba(${v>>16},${v>>8&255},${v&255},${a})` }
const maze = (a,b,t) => { const f = h => { const v = parseInt(h.slice(1),16); return [v>>16,v>>8&255,v&255] }, p = f(a), q = f(b); return '#'+p.map((v,i) => Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('') }
const S = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t) }
const e = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; return t }

// ---- 目のふちの線 (目の中心からの位置ではなく 顔の座標) ----
const sen = (idx,n) => { const p = new T.CatmullRomCurve3(idx.map(i => new T.Vector3(MABUTA.e0[i][0]+KATA.me.x,MABUTA.e0[i][1]+KATA.me.y,0))).getPoints(n); return p.map((v,i) => { const a = p[Math.max(0,i-1)], b = p[Math.min(n,i+1)], l = Math.hypot(b.x-a.x,b.y-a.y); return { x:v.x, y:v.y, nx:-(b.y-a.y)/l, ny:(b.x-a.x)/l, t:i/n } }) } // n = 目の外がわ向き

// ---- ひとみの絵 ----
export const hitomiE = (n = EHIROSA.hitomi) => { const [c,x] = kami(n), H = IRO.hitomi, R = ransu(7), h = n/2, maru = (px,py,rx,ry,st) => { x.save(); x.translate(h+px*h,h-py*h); x.scale(rx*h,ry*h); const g = x.createRadialGradient(0,0,0,0,0,1); st.forEach(([p,k]) => g.addColorStop(p,k)); x.fillStyle = g; x.fillRect(-1,-1,2,2); x.restore() }
  const g = x.createLinearGradient(0,0,0,n); [[0,H[0]],[.24,maze(H[0],H[1],.55)],[.46,H[1]],[.70,H[2]],[.93,H[3]],[1,H[3]]].forEach(([p,k]) => g.addColorStop(p,k)); x.fillStyle = g; x.fillRect(0,0,n,n)
  maru(0,-.62,.80,.52,[[0,'rgba(226,252,255,.85)'],[.45,'rgba(160,226,255,.45)'],[1,'rgba(120,200,255,0)']]) // 下の明るい所
  x.save(); x.translate(h,h); x.lineCap = 'round' // 細いすじ: 中心から外へ
  for (let i=0; i<150; i++) { const a = R()*Math.PI*2, s = .36+R()*.16, l = .20+R()*.36, up = Math.sin(a) > .1; x.strokeStyle = up ? `rgba(120,160,255,${.05+R()*.13})` : R() < .6 ? `rgba(235,252,255,${.06+R()*.20})` : `rgba(30,80,200,${.05+R()*.14})`; x.lineWidth = n*(.0016+R()*.0040); x.beginPath(); x.moveTo(Math.cos(a)*s*h,-Math.sin(a)*s*h); x.lineTo(Math.cos(a)*Math.min(.90,s+l)*h,-Math.sin(a)*Math.min(.90,s+l)*h); x.stroke() }
  for (const [r,w,k,al] of [[.60,.045,'#0f2a94',.20],[.665,.022,'#bfe9ff',.16],[.80,.020,'#1a3fb0',.20]]) { x.strokeStyle = rgba(k,al); x.lineWidth = w*n/2; x.beginPath(); x.ellipse(0,0,r*h,r*h,0,0,Math.PI*2); x.stroke() } // 輪
  x.restore()
  for (let i=0; i<22; i++) { const f = i/21; x.strokeStyle = rgba(IRO.fuchi,.085); x.lineWidth = n*(.030+.11*f); x.beginPath(); x.arc(h,h,h,0,Math.PI*2); x.stroke() } // ふち: 外ほど濃く
  x.strokeStyle = IRO.fuchi; x.lineWidth = n*.052; x.beginPath(); x.arc(h,h,h,0,Math.PI*2); x.stroke()
  maru(0,.02,.33,.45,[[0,rgba('#0f1c6e',.75)],[.72,rgba('#1631a0',.45)],[1,rgba('#1631a0',0)]]) // ひとみの中心
  x.save(); x.translate(h,h-.02*h); x.beginPath(); x.ellipse(0,0,.215*h,.335*h,0,0,Math.PI*2); const d = x.createLinearGradient(0,-.335*h,0,.335*h); d.addColorStop(0,IRO.doukou); d.addColorStop(.55,IRO.doukou); d.addColorStop(1,'#2a49c4'); x.fillStyle = d; x.fill(); x.strokeStyle = rgba('#9fd4ff',.55); x.lineWidth = n*.0055; x.stroke(); x.restore()
  { const up = x.createLinearGradient(0,0,0,n*.44); up.addColorStop(0,rgba('#0a0f3e',.92)); up.addColorStop(.45,rgba('#0d1552',.60)); up.addColorStop(1,rgba('#0d1552',0)); x.fillStyle = up; x.fillRect(0,0,n,n*.44) } // まぶたの影
  for (const [px,py,s,a,al] of [[-.70,-.22,.075,.5,.75],[-.58,-.40,.045,.2,.6],[.70,-.16,.060,-.5,.6],[.55,-.46,.05,-.3,.5]]) { x.save(); x.translate(h+px*h,h-py*h); x.rotate(a); x.fillStyle = `rgba(214,244,255,${al})`; x.beginPath(); x.moveTo(0,-s*h); x.quadraticCurveTo(s*.25*h,-s*.25*h,s*.75*h,0); x.quadraticCurveTo(s*.25*h,s*.25*h,0,s*h); x.quadraticCurveTo(-s*.25*h,s*.25*h,-s*.75*h,0); x.quadraticCurveTo(-s*.25*h,-s*.25*h,0,-s*h); x.fill(); x.restore() } // 小さなきらめき
  return c }

// ---- 白目の絵 (目の中心から ±.31) ----
const SW = .31
export const shiroE = (n = EHIROSA.shiro) => { const [c,x] = kami(n), X = a => (a+SW)/(2*SW)*n, Y = b => (SW-b)/(2*SW)*n; x.fillStyle = '#fbfaff'; x.fillRect(0,0,n,n); const U = sen([13,0,1,2,3,4,5,6],60); x.lineCap = x.lineJoin = 'round'
  for (let i=0; i<26; i++) { x.strokeStyle = rgba('#a9add8',.036); x.lineWidth = n*(.02+.30*i/25); x.beginPath(); U.forEach((p,j) => x[j ? 'lineTo' : 'moveTo'](X(p.x-KATA.me.x),Y(p.y-KATA.me.y+.012))); x.stroke() }
  for (const [a,b,r] of [[-.235,-.03,.10],[.262,-.02,.10]]) { const g = x.createRadialGradient(X(a),Y(b),0,X(a),Y(b),r/(2*SW)*n); g.addColorStop(0,'rgba(244,170,165,.26)'); g.addColorStop(1,'rgba(240,150,150,0)'); x.fillStyle = g; x.fillRect(0,0,n,n) }
  return c }

// ---- 顔の絵 ----
export const hadaE = (n = EHIROSA.hada) => { const [c,x] = kami(n), G = GAMEN, X = a => (a-G.x+G.h)/(2*G.h)*n, Y = b => (G.h-(b-G.y))/(2*G.h)*n, L = v => v/(2*G.h)*n
  x.fillStyle = IRO.hada; x.fillRect(0,0,n,n)
  const boke = (px,py,rx,ry,k,al,rot = 0) => { x.save(); x.translate(X(px),Y(py)); x.rotate(rot); x.scale(L(rx),L(ry)); const g = x.createRadialGradient(0,0,0,0,0,1); for (let i=0; i<=8; i++) g.addColorStop(i/8,rgba(k,al*(1-S(i/8)))); x.fillStyle = g; x.fillRect(-1,-1,2,2); x.restore() }
  const suji = (P,k,al,w0,w1,kai = 14) => { x.lineCap = x.lineJoin = 'round'; for (let i=0; i<kai; i++) { x.strokeStyle = rgba(k,al/kai); x.lineWidth = L(w0+(w1-w0)*i/(kai-1)); x.beginPath(); P.forEach((p,j) => x[j ? 'lineTo' : 'moveTo'](X(p[0]),Y(p[1]))); x.stroke() } }
  for (const s of [-1,1]) {
    boke(s*.585,-.285,.30,.185,IRO.hoho,.42,s*.10); boke(s*.60,-.27,.17,.10,IRO.hoho,.16,s*.10) // ほほ
    for (let i=0; i<3; i++) { const a = s*(.515+i*.062), b = -.295+(i%2)*.012; suji([[a+.016,b+.030],[a-.016,b-.030]],'#f0686c',.36,.004,.009,6) } // ほほの細い線
    const U = sen([0,1,2,3,4,5,6],40).map(p => [s*(p.x+p.nx*.045),p.y+p.ny*.045]), D = sen([6,7,8,9,10,11,12],40).map(p => [s*p.x,p.y])
    suji(U.slice(9,38),'#ef9a92',.26,.02,.10,18); suji(D.slice(0,34),'#f3988f',.30,.01,.07,18) // まぶたの赤み
  }
  boke(0,-.318,.060,.050,'#ffffff',.95); boke(0,-.365,.085,.050,'#f3a59c',.30) // 鼻先の明るい所・鼻の下の赤み
  suji([[.004,-.352],[-.004,-.372]],'#c0726e',.95,.006,.011,8) // 鼻のしるし
  boke(0,KATA.kuchiY-.030,.110,.036,'#f59a98',.40); boke(.012,KATA.kuchiY-.040,.026,.008,'#ffffff',.55); boke(0,KATA.kuchiY-.092,.085,.018,'#f0a79c',.20) // 下くちびる・つや・その下の影
  return c }

// ---- 前髪が顔に落とす影 (白 = 影なし)。束の形を 光の向きの反対へ少しずらして写す ----
export const kageE = (K,n = 1024) => { const [c,x] = kami(n), G = GAMEN, X = a => (a-G.x+G.h)/(2*G.h)*n, Y = b => (G.h-(b-G.y))/(2*G.h)*n; x.fillStyle = '#fff'; x.fillRect(0,0,n,n); x.fillStyle = '#000'; for (const k of K) { x.beginPath(); k.forEach(([a,b],i) => x[i ? 'lineTo' : 'moveTo'](X(a*.97+.022),Y(b-.075))); x.fill() } return e(c) }

// ---- 肌の塗り: 影の境目に細い赤み ----
// 生えぎわ: 髪を付けている時だけ、おでこの上・こめかみ・もみあげの地肌を 髪の根もとの色に (前髪の奥に地肌が見えないように)
const HAE = `float a = abs(atan(vP.x,vP.z+.02)), hl = .95-.17*smoothstep(.40,.85,a)-.95*smoothstep(.94,1.47,a)-.75*smoothstep(1.7,2.4,a)+.055*abs(fract(a*6.3)*2.-1.)+.035*abs(fract(a*14.7+.3)*2.-1.)-.045, he = max(fwidth(vP.y-hl),.0005);`
export const hadaMat = (uHi,uTe,tex,uKe = { value:null },uKa = { value:0 }) => new T.ShaderMaterial({ side:T.DoubleSide, uniforms:{ uHi, uTe, uE:{ value:tex }, uKe, uKa, uH:{ value:new T.Color().setStyle(IRO.hada,T.LinearSRGBColorSpace) }, uK:{ value:new T.Vector3(...IRO.kage) }, uS:{ value:new T.Vector3(...IRO.sakai) }, uN:{ value:new T.Color().setStyle('#27398f',T.LinearSRGBColorSpace) } },
  vertexShader:`attribute vec3 aN; attribute float aK; varying vec3 vN,vG; varying vec2 vE; varying float vK,vM; varying vec3 vP; void main(){ vP = position; vM = smoothstep(.50,.82,position.z); vN = aN; vG = normal; vK = aK; vE = (position.xy-vec2(${GAMEN.x.toFixed(3)},${GAMEN.y.toFixed(3)})+${GAMEN.h.toFixed(3)})/${(2*GAMEN.h).toFixed(3)}; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform vec3 uHi,uK,uS; uniform float uTe; uniform sampler2D uE,uKe; uniform float uKa; uniform vec3 uH,uN; varying vec3 vN,vG,vP; varying vec2 vE; varying float vK,vM; void main(){ ${HAE} vec3 c = mix(uH,texture2D(uE,vE).rgb,vM); float d = dot(normalize(mix(vG,vN,uTe)),uHi)-vK*1.1*uTe, w = max(fwidth(d)*.8,.014);
  float h = smoothstep(-w,w,d)*mix(1.,texture2D(uKe,vE).r,uKa*vM)*mix(1.,smoothstep(-he,he,hl-.085-vP.y),uKa); vec3 k = c*mix(uS,uK,max(smoothstep(0.,.075,-d),step(.0,d))); gl_FragColor = vec4(mix(mix(k,c,h),uN*(.92+.16*abs(fract(a*21.)*2.-1.)),(gl_FrontFacing ? smoothstep(-he,he,vP.y-hl)*uKa : 0.)),1.); }` }) // 内がわ (口のすきまから見える) は塗らない

// ---- 部品 ----
// kao = 描く面 (細かい版)。線は 式の面でなく この面に貼る (浮くと 下から見た時に すきまが見える)
export const kaoBuhin = kao => { const g = new T.Group(), M = meTama(), H = HITOMI, kx = KATA.me.x, ky = KATA.me.y, tH = e(hitomiE()), tS = e(shiroE())
  const nuri = (side = T.DoubleSide) => new T.ShaderMaterial({ side, vertexShader:'attribute vec3 iro; varying vec3 c; void main(){ c = iro; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader:'varying vec3 c; void main(){ gl_FragColor = vec4(c,1.); }' }), mN = nuri()
  const hari = t => new T.ShaderMaterial({ side:T.DoubleSide, uniforms:{ t:{ value:t } }, vertexShader:'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader:'uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(t,u).rgb,1.); }' }), mH = hari(tH), mS = hari(tS)
  const kesu = [], kumi = (name,P,I,o,mat) => { const m = new T.BufferGeometry(); m.setAttribute('position',new T.Float32BufferAttribute(P,3)); if (o.uv) m.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2)); if (o.iro) m.setAttribute('iro',new T.Float32BufferAttribute(o.iro,3)); m.setIndex(I); const h = new T.Mesh(m,mat); h.name = name; g.add(h); return h }
  const rgb = h => { const v = parseInt(h.slice(1),16); return [(v>>16)/255,(v>>8&255)/255,(v&255)/255] }
  const sankaku = kao.Q.flatMap(([a,b,c,d]) => [[a,b,c],[a,c,d]]).map(t => t.map(i => kao.V[i])).filter(t => t.every(p => p[0] > -.02 && p[0] < .95 && p[1] > -.8 && p[1] < .6 && p[2] > .3))
  const zH = (x,y) => { let z = -9; for (const [p,q,r] of sankaku) { const d = (q[1]-r[1])*(p[0]-r[0])+(r[0]-q[0])*(p[1]-r[1]); if (Math.abs(d) < 1e-12) continue; const u = ((q[1]-r[1])*(x-r[0])+(r[0]-q[0])*(y-r[1]))/d, v = ((r[1]-p[1])*(x-r[0])+(p[0]-r[0])*(y-r[1]))/d; if (u < -1e-6 || v < -1e-6 || u+v > 1.000001) continue; z = Math.max(z,u*p[2]+v*q[2]+(1-u-v)*r[2]) } return z > -8 ? z : men(x,y) }
  // まつげの奥行き: 目じりの先は顔に沿わせず、外へ流す
  const zL = (x,y) => x <= .755 ? men(x,y) : men(.755,y)-1.05*(x-.755)
  for (const s of [-1,1]) { const na = s < 0 ? 'R' : 'L'
    { const n = 20, P = [], I = [], uv = []; for (let j=0; j<=n; j++) for (let i=0; i<=n; i++) { const a = -.262+.558*i/n, b = -.175+.325*j/n; P.push(s*(kx+a),ky+b,M.shiro(a,b)); uv.push((a+SW)/(2*SW),(b+SW)/(2*SW)) } for (let j=0; j<n; j++) for (let i=0; i<n; i++) { const k = j*(n+1)+i; I.push(k,k+1,k+n+2,k,k+n+2,k+n+1) } kumi('shirome'+na,P,I,{ uv },mS) }
    const maru = (name,cx,cy,rx,ry,dz,mat,iro,seg = 56,rin = 8,rot = 0) => { const P = [], I = [], uv = [], C = []; for (let j=0; j<=rin; j++) for (let i=0; i<seg; i++) { const r = j/rin, q = i/seg*Math.PI*2, u = Math.cos(q)*r, v = Math.sin(q)*r, a = cx+(u*rx*Math.cos(rot)-v*ry*Math.sin(rot)), b = cy+(u*rx*Math.sin(rot)+v*ry*Math.cos(rot)); P.push(s*(kx+a),ky+b,M.z(a,b)+dz); uv.push(.5+u/2,.5+v/2); if (iro) C.push(...rgb(iro)) } for (let j=0; j<rin; j++) for (let i=0; i<seg; i++) { const k = j*seg+i, l = j*seg+(i+1)%seg; if (j) I.push(k,l,l+seg); I.push(k,l+seg,k+seg) } return kumi(name,P,I,{ uv, iro:iro && C },mat) }
    maru('hitomi'+na,H.x,H.y,H.rx,H.ry,0,mH)
    // 光の粒 (左右とも同じ向き = 光は左上から)。目の表情で動かせるよう別の部品
    maru('hikari1'+na,H.x-s*.050,H.y+.070,.034,.043,.0035,mN,'#ffffff',36,3,s*.25); maru('hikari2'+na,H.x-s*.012,H.y+.012,.011,.014,.0035,mN,'#ffffff',20,2); maru('hikari3'+na,H.x+s*.066,H.y-.092,.019,.023,.0035,mN,'#e9f9ff',28,2,-s*.4)
    // 帯: 点ごとに [x,y] を何列か。色も点ごと
    const obi = (name,G,Z) => { const P = [], I = [], C = [], w = G[0].length; G.forEach((r,i) => r.forEach(([x,y,k],j) => { P.push(s*x,y,Z(x,y,i,j)); C.push(...rgb(k)); if (i && j) { const a = i*w+j; I.push(a-w-1,a-1,a,a-w-1,a,a-w) } })); return kumi(name+na,P,I,{ iro:C },mN) }
    const mc = IRO.matsuge, mIro = (t,k) => { const b = t < .16 ? maze(mc[0],mc[1],S(t/.16)) : t > .80 ? maze(mc[1],mc[3],S((t-.80)/.20)) : mc[1]; return maze(b,mc[2],k*.75*Math.exp(-(((t-.40)/.17)**2))) } // k = つやの強さ
    const cv = sen([0,1,2,3,4,5,6],56), atsu = t => .0125+.036*Math.sin(Math.PI*Math.min(1,.02+t*.90))**.8+.014*S(t/.18)-.012*(1-S(t/.10))+.006*S((t-.75)/.25), mae = t => .024*Math.sin(Math.PI*Math.min(1,.12+t*.88))
    // まつげの本体
    obi('matsuge',cv.map(p => [0,.35,.70,1].map((k,j) => { const w = (-.013+atsu(p.t)*k)*S(p.t/.09); return [p.x+p.nx*w,p.y+p.ny*w,mIro(p.t,[0,.3,1,.15][j])] })),(x,y,i,j) => zL(x,y)+.006+[0,.35,.70,1][j]*mae(i/56)*S(i/56/.09))
    // 束のトゲ: 根もと t・長さ・太さ・外への倒れ (度)
    const toge = (name,p,w0,len,wid,ang,k0,k1,Z,mage = .5,n = 7) => { const L = [], q = ang*Math.PI/180; for (let i=0; i<=n; i++) { const u = i/n, a = q-mage*u, d = [Math.cos(a),Math.sin(a)], c = [p.x+p.nx*w0+d[0]*len*u,p.y+p.ny*w0+d[1]*len*u], h = wid*(1-u)**.8/2; L.push([[c[0]-d[1]*-h,c[1]+d[0]*-h,maze(k0,k1,u)],[c[0]-d[1]*h,c[1]+d[0]*h,maze(k0,k1,u)]]) } obi(name,L,(x,y,i) => Z(x,y,i/n)) }
    const at = t => cv[Math.round(t*56)], zT = t => (x,y,u) => zL(x,y)+.008+mae(t)+.030*u
    ;[[1,.008,.125,.046,-10,-.62],[.955,.026,.066,.024,8,-.45],[.875,.037,.044,.018,30,-.30],[.60,.044,.024,.012,74,.20],[.36,.042,.020,.011,102,.25]].forEach(([t,w0,l,wd,a,m],i) => toge('toge'+i,at(t),w0-.014,l,wd,a,mIro(t,0),t > .85 ? '#4a2038' : mc[1],zT(t),m))
    // まぶたの裏 (厚みの面)
    obi('mabutaura',cv.map(p => { const x = p.x-p.nx*.013, y = p.y-p.ny*.013; const f = S(p.t/.16); return [[x,y,maze(IRO.ura,mc[1],.4)],[x+(p.x+(kx-p.x)*.085-x)*f,y+(p.y+(ky-p.y)*.085-y)*f,IRO.ura]] }),(x,y,i,j) => men(x,y)+.006-(j ? .074*S(i/56/.16) : 0))
    // ふたえの線
    obi('futae',cv.filter(p => p.t > .07 && p.t < .95).map(p => { const u = (p.t-.07)/.88, o = atsu(p.t)+.012+.018*Math.sin(Math.PI*u)**.7, w = .0015+.0065*Math.sin(Math.PI*u)**.6, k = maze(IRO.hada,IRO.futae,Math.min(1,.35+1.6*Math.sin(Math.PI*u))); return [[p.x+p.nx*o,p.y+p.ny*o,k],[p.x+p.nx*(o+w),p.y+p.ny*(o+w),k]] }),(x,y) => zH(x,y)+.0035)
    // 下まぶた: 目じりは太く赤茶、目頭へ細く薄く
    const cs = sen([6,7,8,9,10,11,12,13],56), sc = IRO.shita
    obi('shitamabuta',cs.filter(p => p.t < .86).map(p => { const w = .0050*(1-S((p.t-.45)/.42))+.026*Math.max(0,1-p.t/.30)**1.5, k = maze(sc[0],p.t > .5 ? maze(sc[1],IRO.hada,S((p.t-.5)/.36)*.8) : sc[1],S(p.t/.34)); return [0,.25,.5,.75,1].map(f => { const d = -.002+(w+.002)*f; return [p.x+p.nx*d,p.y+p.ny*d,f < 1 ? k : maze(k,IRO.hada,.2+.5*S((p.t-.4)/.4))] }) }),(x,y,i,j) => (j ? zH(x,y) : zH(x+cs[i].nx*.006,y+cs[i].ny*.006)-.003)+.0045)
    ;[[.20,.034,-52],[.30,.030,-66],[.40,.024,-80]].forEach(([t,l,a],i) => toge('shitatoge'+i,cs[Math.round(t*56)],0,l,.011,a,maze(sc[0],sc[1],.25),maze(sc[0],sc[1],.6),(x,y,u) => zH(x,y)+.004+.014*u,-.3,4))
    // まゆ
    obi('mayu',Array.from({ length:41 },(_,i) => { const t = (i/40)**1.5, x = .235+.545*t, y = .352+.062*Math.sin(Math.PI*(.12+.74*t))-.034*t, w = .0290*Math.sqrt(Math.max(0,1-(1-Math.min(1,t/.24))**2))*(1-t)**.80+.0012, k = maze(IRO.mayu[0],IRO.mayu[1],S(t*1.1)*.7); return [[x,y-w/2,k],[x+.004,y+w/2,k]] }),(x,y) => zH(x,y)+.004)
    // 口の線: 口角は少し太く
    obi('kuchi',Array.from({ length:25 },(_,i) => { const t = i/24, x = KATA.kuchiW*1.04*t, y = KATA.kuchiY+.001+.021*t*t, w = .0085+.0040*S((t-.72)/.2)*(1-S((t-.93)/.10)), k = maze(IRO.kuchi[1],IRO.kuchi[0],S(t)); return [[x,y-w/2,k],[x,y+w/2,k]] }),(x,y) => men(x,y)+.005)
  }
  // 前髪ごしの透け: 髪に隠れた所だけ薄く重ねる (髪が付けた印のある所)。後ろや横からは出さない
  const mT = new T.ShaderMaterial({ side:T.DoubleSide, transparent:true, depthWrite:false, depthFunc:T.GreaterDepth, stencilWrite:true, stencilRef:1, stencilFunc:T.EqualStencilFunc, vertexShader:'attribute vec3 iro; varying vec3 c; varying float m; void main(){ c = iro; m = smoothstep(.45,.80,(modelViewMatrix*vec4(0.,0.,1.,0.)).z); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader:'varying vec3 c; varying float m; void main(){ gl_FragColor = vec4(c*.75,.34*m); }' })
  g.userData.suke = []; for (const h of [...g.children]) if (/^(mayu|matsuge)/.test(h.name)) { const k = new T.Mesh(h.geometry,mT); k.renderOrder = 5; k.name = 'suke-'+h.name; g.add(k); g.userData.suke.push(k) }
  return g }

// ---- 輪郭の線 (裏返した ひと回り大きい面)。鼻すじの横だけは細くして、点線のような線を出さない ----
export const senMat = (futosa = .0058,uKa = { value:0 }) => new T.ShaderMaterial({ side:T.BackSide, uniforms:{ uW:{ value:futosa }, uKa, uN:{ value:new T.Color().setStyle('#202c7c',T.LinearSRGBColorSpace) }, uC:{ value:new T.Color().setStyle(IRO.sen,T.LinearSRGBColorSpace) } }, vertexShader:'uniform float uW; varying vec3 vP; void main(){ vP = position; vec4 p = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal); vec2 k = vec2(max(0.,abs(position.x)-.13)/.09,(position.y+.02)/.26); p.xyz += n*uW*(1.-exp(-dot(k,k))*step(.5,position.z)*smoothstep(.20,.60,(modelViewMatrix*vec4(0.,0.,1.,0.)).z)); p.z -= .009; gl_Position = projectionMatrix*p; }', fragmentShader:`uniform vec3 uC,uN; uniform float uKa; varying vec3 vP; void main(){ ${HAE} gl_FragColor = vec4(mix(uC,uN,smoothstep(-he,he,vP.y-hl)*uKa),1.); }` })
export const hadaTex = () => e(hadaE())
