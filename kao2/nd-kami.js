// 髪。1 束ずつ厚みのある束で作る。束の通り道は「正面から見た位置」で書き、奥行きは髪の土台の丸み (nenmaku) から決まる
import * as T from 'three'
import { hadaZ } from './nd-kata.js?v=20261224b'

export const TSUYA = { cy:.42, cz:-.22, rx:1.20, ry:1.40, mae:1.58, ushiro:1.28, e:2.2, sori:.085 } // 髪の土台の丸み (中心・半径・下へ行くほど内へ入る量)
const D = TSUYA, D0 = { ...TSUYA }, D1 = { cy:.54, cz:-.02, rx:1.27, ry:1.38, mae:1.38, ushiro:1.34, e:2.05, sori:.064 } // D1 = 球に近い頭の時
const S0 = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t) }; let takasa = 0; const kyuKami = k0 => { const k = Math.max(0,Math.min(1,k0)); for (const n in D0) D[n] = D0[n]+(D1[n]-D0[n])*k; takasa = .0704*k }, ux = x => x*(1+takasa*.80*S0((Math.abs(x)-.45)/.45)), uy = y => y+takasa*Math.max(0,y-.4) // 頭が高くなった分、束の点も持ち上げる
const S = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t) }
const oku = (x,y) => { const k = 1-Math.pow(Math.abs(x)/D.rx,D.e)-(y > D.cy ? Math.pow((y-D.cy)/D.ry,D.e) : 0); return D.cz+D.mae*Math.pow(Math.max(0,k),1/D.e)-(y < D.cy ? D.sori*Math.pow(D.cy-y,1.6) : 0) }
const soto = ([x,y,z]) => { const f = (v,r) => Math.sign(v)*Math.pow(Math.abs(v)/r,D.e-1)/r, n = [f(x,D.rx),y > D.cy ? f(y-D.cy,D.ry) : 0,f(z-D.cz,z > D.cz ? D.mae : D.ushiro)], l = Math.hypot(...n)||1; return n.map(v => v/l) }

// 束: p = 通り道 [x,y] (4 つ目があれば そこの浮き)、w = いちばん太い所の半分の幅、uki = 土台からの浮き、ne = 根もとの細さ
export const TABA = [
  // まん中の扇 (根もとは分け目の 1 点へもぐらせる)。先は左右から交差させ、三日月のように曲げる
  { na:'m0', p:[[.0,1.79,-.07],[.0,1.53,-.02],[.01,1.18],[-.01,.80],[.0,.48],[.04,.24],[.10,.10]], w:.175, uki:-.012, saki:5.0, oku:.22 },
  { na:'m1', p:[[-.01,1.79,-.07],[-.06,1.54,-.01],[-.10,1.20],[-.17,.75],[-.13,.38],[.03,.07],[.17,-.045],[.27,-.05]], w:.205, uki:.034, saki:3.6, atsu:.30 },
  { na:'m2', p:[[-.02,1.79,-.07],[-.15,1.54,-.01],[-.25,1.19],[-.38,.78],[-.365,.43],[-.25,.155],[-.11,.02],[.01,-.012]], w:.195, uki:.010, saki:3.8, atsu:.30 },
  { na:'m3', p:[[.01,1.79,-.07],[.07,1.54,-.01],[.13,1.20],[.19,.76],[.18,.39],[.07,.10],[-.06,-.045],[-.165,-.070]], w:.195, uki:.022, saki:3.6, atsu:.30 },
  { na:'m4', p:[[.02,1.79,-.07],[.16,1.54,-.01],[.29,1.18],[.40,.82],[.39,.48],[.31,.22],[.21,.10],[.12,.06]], w:.150, uki:.002, saki:4.2 },
  { na:'m6', p:[[-.05,1.62,-.15],[-.13,1.40,-.12],[-.20,1.05,-.02],[-.21,.72],[-.08,.44],[.10,.31],[.25,.275]], w:.052, uki:.088, saki:3.0 },
  // 大きな面に沿って流れ、先だけ分かれる束
  { na:'m1b', p:[[.0,1.79,-.09],[-.02,1.54,-.03],[-.02,1.20],[-.03,.76],[.02,.44],[.15,.19],[.28,.085],[.37,.075]], w:.085, uki:.040, atsu:.28, saki:3.2 },
  { na:'m1c', p:[[-.02,1.79,-.09],[-.10,1.54,-.03],[-.18,1.20],[-.25,.76],[-.215,.39],[-.09,.09],[.04,-.065],[.135,-.105]], w:.080, uki:.037, atsu:.28, saki:3.2 },
  { na:'m4b', p:[[.03,1.79,-.09],[.20,1.54,-.03],[.36,1.18],[.475,.82],[.475,.52],[.405,.29],[.32,.17],[.25,.145]], w:.070, uki:.008, atsu:.30, saki:3.2 },
  { na:'m2b', p:[[-.03,1.79,-.09],[-.20,1.54,-.03],[-.33,1.18],[-.485,.80],[-.485,.48],[-.41,.26],[-.33,.155],[-.26,.125]], w:.070, uki:.014, atsu:.30, saki:3.2 },
  // 横の内がわ (すきまの外)
  ...[-1,1].flatMap(s => { const X = P => P.map(([x,y,u,z]) => [x*s,y,u,z]), k = s < 0 ? 'L' : 'R', d = s < 0 ? 0 : .03; return [
    { na:'y1'+k, p:X([[.04,1.79,-.07],[.24,1.54,-.01],[s < 0 ? .44 : .43,1.18],[s < 0 ? .62 : .585,.82],[.70,.46+d],[.675,.24+d],[.60,.12+d]]), hada:[.045,.95,.45], w:s < 0 ? .090 : .104, uki:.0, saki:3.7 },
    { na:'yf'+k, p:X([[.03,1.79,-.10],[.20,1.54,-.05],[.39,1.18,-.04],[.545,.88],[.60,.66]]), hada:[.020,1.10,.40], w:.190, uki:-.004, saki:2.4, atsu:.18, oku:.30, n:26 },
    { na:'y2'+k, p:X([[.05,1.79,-.07],[.29,1.53,-.01],[.52,1.18],[.75,.76],[.815,.38],[.785,.15+d],[.70,.04+d]]), hada:[.040,1.05,.55], w:.125, uki:.012, saki:3.7 },
    { na:'y3'+k, p:X([[.06,1.79,-.07],[.34,1.53,-.01],[.62,1.18],[.885,.70],[.955,.24],[.935,-.03],[.865,-.19],[.775,-.270+d],[.690,-.262+d]]), hada:[.040,1.05,.55], w:.150, uki:.022, saki:3.9 },
    // 大きな束 (分け目からアーチを描いて外へ、毛先はほほへ巻いて 少し上へはねる)
    { na:'s0'+k, p:X([[.05,1.79,-.07],[.28,1.62,-.02],[.60,1.30],[.88,.84],[.985,.34],[.985,.0],[.925,-.34],[.84,-.60],[.75,-.76]]), hada:[.030,1.05,.55], w:.205, uki:.004, ne:.75, atsu:.22, saki:5.0, togari:.9, oku:.12, n:44 }, // 毛先の裏にある大きな 1 枚 (先だけが割れて見えるように)
    { na:'s1'+k, p:X([[.02,1.79,-.10],[.16,1.70,-.055],[.34,1.585,-.038],[.62,1.35,-.008],[.92,.92],[1.02,.36],[1.02,.0],[.95,-.235],[.865,-.345-d],[.785,-.395-d],[.700,-.390-d]]), hada:[.035,1.05,.55], w:.130, uki:.060, ne:.55, saki:3.7, togari:1.12, n:44 },
    { na:'s2'+k, p:X([[.03,1.79,-.09],[.20,1.72,-.048],[.42,1.59,-.030],[.74,1.30,-.008],[1.00,.80],[1.075,.20],[1.075,-.18],[1.00,-.42],[.875,-.545+d],[.745,-.605+d],[.625,-.585+d]]), hada:[.035,1.05,.55], w:.225, uki:.048, ne:.58, saki:3.8, togari:1.10, n:44 },
    { na:'s3'+k, p:X([[.04,1.79,-.08],[.24,1.73,-.03],[.50,1.585,-.015],[.84,1.23],[1.07,.66],[1.13,.0],[1.125,-.38],[1.03,-.62],[.90,-.755],[.79,-.80],[.690,-.795]]), hada:[.035,1.05,.55], w:.140, uki:.034, ne:.62, saki:3.8, togari:1.12, n:44 },
    { na:'s4'+k, p:X([[.05,1.79,-.08],[.30,1.73,-.03],[.60,1.56,-.02],[.92,1.18,-.02],[1.11,.62,-.02],[1.17,.0,-.03],[1.16,-.45,-.03],[1.08,-.74,-.03],[.96,-.87+d,-.03],[.85,-.86+d,-.03]]), hada:[.035,1.05,.55], w:.150, uki:.022, ne:.55, saki:3.2, n:38 },
    // 細い束: 輪郭をくずして やわらかく見せる
    { na:'h2'+k, p:X([[.12,1.70,-.12],[.62,1.38],[1.04,.84,0,.36],[1.22,.25,0,.20],[1.24,-.35,0,.20],[1.17,-.80,0,.26],[1.22,-1.12,0,.30],[1.33,-1.29,0,.32]]), w:.095, uki:.045, ne:.5, togari:1.0, n:34 },
    ...(s < 0 ? [{ na:'h3L', p:X([[.10,1.70,-.12],[.60,1.40,.035],[1.00,.96,.045,.46],[1.17,.62,.03,.36],[1.27,.38,0,.33],[1.42,.25,0,.32],[1.59,.25,0,.32],[1.74,.36,0,.33]]), w:.115, uki:.055, ne:.6, saki:4.2, togari:1.05, n:48, hane:1 }] : [{ na:'h3R', p:X([[.10,1.70,-.12],[.60,1.40,.035],[1.02,.86,.045,.48],[1.19,.40,.03,.36],[1.27,.14,0,.33],[1.40,-.03,0,.32],[1.55,-.05,0,.32],[1.68,.04,0,.33]]), w:.095, uki:.050, ne:.6, saki:4.2, togari:1.05, n:48, hane:1 }]),
    // 前へ落ちる巻いた束 (首の横)
    { na:'k1'+k, p:X([[.56,1.42,-.09],[.94,.96,-.09],[1.015,.42,-.03,.22],[.915,-.28,-.03,.12],[.845,-.72,-.02,.20],[.80,-1.12,0,.44],[.93,-1.50,0,.56],[.90,-1.80,0,.58],[.76,-2.0,0,.55]]), w:.175, uki:.0, ne:.6, saki:2.8, togari:1.0, n:44 },
    { na:'k2'+k, p:X([[.60,1.40,-.09],[.95,.94,-.09],[1.03,.40,-.03,.14],[.955,-.35,-.03,.04],[.925,-.85,-.01,.14],[.92,-1.20,0,.35],[1.03,-1.55,0,.46],[1.14,-1.72,0,.48]]), w:.085, uki:.0, ne:.6, togari:1.0, n:36 },
  ] }),
]

const MAEGAMI = [.068,1.10,.80] // 前髪の先を顔へ寄せる [顔からのすきま, 寄せ始める高さ, 寄せきるまでの長さ] (横髪は束ごとの hada)
const NAGA = 40 // 束の長さ方向の割り
const DAN = [[-1,0],[-.62,.72],[0,1],[.62,.72],[1,0],[.5,-.30],[-.5,-.30]] // 断面 [横, 高さ]: 外がわは丸く、裏は浅い
const taba = (P3,o) => { const c = new T.CatmullRomCurve3(P3.map(p => new T.Vector3(...p)),false,'centripetal'), n = o.n || NAGA, pt = Array.from({ length:n+1 },(_,i) => c.getPointAt(1-Math.pow(1-i/n,1.3))), V = [], N = [], UV = [], C = [], Q = [], hen = [[],[]], m = DAN.length, ne = o.ne ?? .16
  pt.forEach((p,i) => { const t = 1-Math.pow(1-i/n,1.3), a = pt[Math.max(0,i-1)], b = pt[Math.min(n,i+1)], d = b.clone().sub(a).normalize(), s = new T.Vector3(...soto([p.x,p.y,p.z])); if (o.hane) s.lerp(new T.Vector3(0,.25,1),o.hane > 1 ? 1 : S((t-.42)/.26)).normalize(); const y = d.clone().cross(s).normalize(), h = y.clone().cross(d).normalize()
    const w = o.w*(ne+(1-ne)*S(t/.42))*Math.pow(Math.max(0,1-Math.pow(t,o.saki||2.6)),o.togari ?? 1.3)+.0008, at = w*(o.atsu ?? .42)+.004*(1-t)
    DAN.forEach(([u,v],j) => { const q = p.clone().addScaledVector(y,w*u).addScaledVector(h,at*v); V.push(q.toArray()); const sg = v >= 0 ? 1 : -1, g = y.clone().multiplyScalar(u*(sg > 0 ? .75 : .3)).addScaledVector(h,sg*(sg > 0 ? .35+.65*v : 1)).normalize(); N.push({ g:g.toArray(), s:s.clone().lerp(g,.42).normalize().toArray() }); UV.push([(o.u||0)+u*w*.80,q.y+((o.u||0)-.5)*.17+.075*u*u*Math.min(1,w/.12)]); C.push([t,u,v < 0 ? 1 : o.oku||0,o.u||0]) })
    hen[0].push([p.x-y.x*w,p.y-y.y*w]); hen[1].push([p.x+y.x*w,p.y+y.y*w])
    if (i) for (let j=0; j<m; j++) { const k = (i-1)*m, e = i*m, l = (j+1)%m; Q.push([k+l,e+l,e+j,k+j]) } })
  return { na:o.na, V, N, UV, C, Q, katachi:[...hen[0],...hen[1].reverse()] } }

const ransu = s => () => { s = s*16807%2147483647; return s/2147483647 }
export const kamiKata = () => { const R = ransu(11), out = []
  for (const o of TABA) out.push(taba(o.p.map(([x0,y0,u,z0],i) => { const ha = o.hada || MAEGAMI, h = z0 === undefined && (o.hada || /^m/.test(o.na)) ? S((ha[1]-y0)/ha[2]) : 0, x = ux(x0)+(x0-ux(x0))*h, y = uy(y0), z1 = (z0 ?? oku(x,y))-(o.yo||0)*S((i/(o.p.length-1)-.60)/.40), z = h ? z1+(hadaZ(x,y,ha[0])-z1)*h : z1, n = soto([x,y,z]), k = o.uki+(u||0); return [x+n[0]*k,y+n[1]*k,z+n[2]*k] }),{ ...o, u:R() }))
  // 後ろ: 頭のてっぺんから背中へ。向き a (度、0 = 正面) ごとに大きな束
  const mawari = (a,y,uki) => { const q = a*Math.PI/180, sx = Math.sin(q), cz = Math.cos(q), rz = cz > 0 ? D.mae : D.ushiro, k = y > D.cy ? Math.max(0,1-Math.pow((y-D.cy)/D.ry,D.e)) : 1, t = Math.pow(k/(Math.pow(Math.abs(sx)/D.rx,D.e)+Math.pow(Math.abs(cz)/rz,D.e)),1/D.e); return [sx*(t+uki),y,D.cz+cz*(t+uki)] }
  const UCHI = [.215,.075]; for (let i=0; i<17; i++) { const a = 74+i*(212/16), g = i%2, h = (a-180)/106, f = 1-.35*h*h; out.push(taba([[a*.25+135,1.80,-.02],[a*.8+36,1.745,-.015],[a,1.58,0],[a,1.33,0],[a,.95,0],[a,.42,0],[a+(g?2:-2),-.30,.02],[a+(g?-3:3),-1.05,.06+.05*g],[a+(g?3:-2),-1.75-.25*g,.02*f]].map(([b,y,u]) => mawari(b,uy(y),u-.03+.035*g-(UCHI[Math.min(i,16-i)]||0)*S((1.1-y)/.9))),{ na:'u'+i, w:.285, atsu:.30, ne:.30, u:R(), n:34, saki:3.0, togari:.80 })) }
  // ぴょんと出た髪
  out.push(taba([[.03,1.60,.30],[.03,1.82,.345],[.0,2.05,.42],[-.16,2.30,.50],[-.62,2.44,.55],[-1.02,2.22,.56],[-1.06,1.92,.55],[-.86,1.78,.54]].map(([x,y,z]) => [x,uy(y),z+takasa*.7]),{ na:'ahoge', w:.066, atsu:.50, ne:.72, u:.3, n:44, saki:2.4, togari:.9, hane:2 }))
  return out }

// 頭にかぶせる下地 (束のすきまから頭が見えないように)
const shitaji = () => { const V = [], N = [], UV = [], C = [], Q = [], m = 64, n = 26, sh = .972
  for (let j=0; j<=n; j++) for (let i=0; i<=m; i++) { const a = i/m*Math.PI*2, sx = Math.sin(a), cz = Math.cos(a), f = S((Math.cos(a)-.05)/.62), sita = -1.30-.42*(1-Math.abs((i/m*11)%1*2-1))*(1-f)+(1.24+1.30)*f, ue = D.cy+D.ry*sh-.000001, y = ue+(sita-ue)*Math.pow(j/n,1.8), rz = cz > 0 ? D.mae : D.ushiro, k = y > D.cy ? Math.max(0,1-Math.pow((y-D.cy)/(D.ry*sh),D.e)) : 1, t = Math.pow(k/(Math.pow(Math.abs(sx)/D.rx,D.e)+Math.pow(Math.abs(cz)/rz,D.e)),1/D.e)*sh*(1-.10*sx*sx)*(y < D.cy ? 1-.13*(D.cy-y) : 1), p = [sx*t,y,D.cz+cz*t]; V.push(p); const s = soto(p); N.push({ g:s, s }); UV.push([i/m*2,y]); C.push([.05,.30+.65*S((1.5-y)/.9),S((1.35-y)/1.1),.5]); if (j && i < m) { const b = (j-1)*(m+1), c = j*(m+1), l = i+1; Q.push([b+i,c+i,c+l,b+l]) } }
  return { na:'shitaji', V, N, UV, C, Q } }

// ---- 髪の絵: よこ = 毛の並び、たて = 高さ (つやの輪は高さで決まる) ----
export const KAMI_IRO = { ue:'#283b9b', naka:'#3b54be', shita:'#4d68d6', saki:'#7aa6f2', tsuya:'#94b6fb', oku:'#1f2d7e', kage:[.91,.93,1.01], sen:'#202c7c' }
const Y0 = -2.6, YH = 5.2
export const kamiE = (W = 1024,H = 2048) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), R = ransu(5), Y = y => (1-(y-Y0)/YH)*H, K = KAMI_IRO, rgba = (h,a) => { const v = parseInt(h.slice(1),16); return `rgba(${v>>16},${v>>8&255},${v&255},${a})` }
  const g = x.createLinearGradient(0,0,0,H); [[2.6,K.ue],[1.6,K.ue],[1.0,K.naka],[.2,K.naka],[-.6,K.shita],[-2.2,K.saki]].forEach(([y,k]) => g.addColorStop(Math.max(0,Math.min(1,Y(y)/H)),k)); x.fillStyle = g; x.fillRect(0,0,W,H)
  const suji = (px,w,k,al) => { for (const d of [0,W,-W]) { const q = x.createLinearGradient(px+d-w,0,px+d+w,0); q.addColorStop(0,rgba(k,0)); q.addColorStop(.5,rgba(k,al)); q.addColorStop(1,rgba(k,0)); x.fillStyle = q; x.fillRect(px+d-w,0,2*w,H) } }
  for (let i=0; i<40; i++) suji(R()*W,22+R()*44,R() < .5 ? '#2a3ca6' : '#7d95f5',.08+R()*.12) // 太いむら
  for (let i=0; i<70; i++) suji(R()*W,2.5+R()*5,R() < .55 ? '#2a3a9c' : '#93a8ff',.05+R()*.10) // 細い毛
  return c }

export const kamiMat = (uHi,uTe,tex) => new T.ShaderMaterial({ side:T.DoubleSide, uniforms:{ uHi, uTe, t:{ value:tex }, uK:{ value:new T.Vector3(...KAMI_IRO.kage) }, ...Object.fromEntries([['uP','saki'],['uT','tsuya'],['uN','oku']].map(([k,n]) => [k,{ value:new T.Color().setStyle(KAMI_IRO[n],T.LinearSRGBColorSpace) }])) },
  vertexShader:'attribute vec3 aN; attribute vec4 aC; varying vec3 vN,vG; varying vec4 vC; varying vec2 u; varying float vS; void main(){ vec3 v = (inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-vec3(0.,.4,0.); vS = clamp(v.y/max(length(v),1e-4),-.7,.7); vN = aN; vG = normal; vC = aC; u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`uniform sampler2D t; uniform vec3 uHi,uK,uP,uT,uN; uniform float uTe; varying vec3 vN,vG; varying vec4 vC; varying vec2 u; varying float vS; float hs(float n){ return fract(sin(n*127.1)*4375.5453); } float nz(float x){ float i = floor(x), f = x-i; return mix(hs(i),hs(i+1.),f*f*(3.-2.*f)); } void main(){ vec3 c = texture2D(t,u).rgb; c = mix(c,uP,smoothstep(.50,1.,vC.x)*.62); float a = abs(vC.y); c = mix(c,uN,.66*smoothstep(.38,1.,a)*(1.-vC.x*.55)); c *= .96+.05*sin(vC.y*6.+vC.w*31.)*sin(vC.y*13.+vC.w*57.); // 束のふちは紺、中は毛の流れの むら
  // つや: 毛の流れにそった 両はしのとがった細い筋の集まり。まん中の高さほど筋が太く、見る高さで上下に動く
  float y = u.y*${YH.toFixed(1)}+(${Y0.toFixed(1)}), yc = 1.02+(vC.w-.5)*.20-.10*a*a+.10*vS, dy = (y-yc)/(y > yc ? .40 : .25), q = vC.y*2.1+vC.w*37., n = .50*nz(q)+.33*nz(q*2.7+11.)+.17*nz(q*6.3+5.);
  float te = n-.30-.62*abs(dy)-.10*fract(vC.w*7.3), tsu = smoothstep(0.,max(fwidth(te)*1.2,.05),te)*(1.-smoothstep(.62,.90,a))*(1.-vC.z)*(.72+.28*nz(q*3.1+vC.w*9.));
  float d = dot(normalize(mix(vG,vN,uTe)),uHi)-1.1*vC.z, w = max(fwidth(d)*.8,.02), h = smoothstep(-w,w,d-.06); gl_FragColor = vec4(mix(mix(c,uT,tsu*.34)*uK*mix(vec3(1.),vec3(.66,.68,.80),vC.z),mix(c,uT,tsu*.62),h),1.); }` })

export const kamiTsukuru = (uHi,uTe,kyu = 1) => { kyuKami(kyu); const B = [...kamiKata(),shitaji()], P = [], G = [], A = [], U = [], C = [], I = [], hx = new T.CanvasTexture(kamiE()); hx.colorSpace = T.NoColorSpace; hx.anisotropy = 8; hx.wrapS = T.RepeatWrapping; let k = 0, men = 0
  for (const b of B) { b.V.forEach((v,i) => { P.push(...v); G.push(...b.N[i].g); A.push(...b.N[i].s); U.push(b.UV[i][0],(b.UV[i][1]-Y0)/YH); C.push(...b.C[i]) }); for (const [p,q,r,s] of b.Q) I.push(p+k,q+k,r+k,p+k,r+k,s+k); men += b.Q.length; k += b.V.length }
  const m = new T.BufferGeometry(); for (const [n,a,z] of [['position',P,3],['normal',G,3],['aN',A,3],['aC',C,4],['uv',U,2]]) m.setAttribute(n,new T.Float32BufferAttribute(a,z)); m.setIndex(I)
  const g = new T.Group(), h = new T.Mesh(m,kamiMat(uHi,uTe,hx)), s = new T.Mesh(m,new T.ShaderMaterial({ side:T.BackSide, uniforms:{ uC:{ value:new T.Color().setStyle(KAMI_IRO.sen,T.LinearSRGBColorSpace) } }, vertexShader:'attribute vec3 aC; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); p.xyz += normalize(normalMatrix*normal)*.0048*(1.-.85*aC.x); p.z -= .004; gl_Position = projectionMatrix*p; }', fragmentShader:'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC,1.); }' })); g.add(h,s)
  return { g, men, kage:B.filter(b => /^(m|y[12])/.test(b.na) && b.katachi).map(b => b.katachi) } }
