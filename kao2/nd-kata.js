// DEEPSEEKちゃん 2 代目の顔。四角形の並びと形を ここだけで決める (目からあごまで = 1、原点 = 両目の間、+z = 正面)
const clamp = (x,a = 0,b = 1) => Math.min(b,Math.max(a,x)), mix = (a,b,t) => a+(b-a)*t, smooth = (a,b,x) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t) }
export const curve = list => { // 点をなめらかにつなぐ (行きすぎない)
  const L = [...list].sort((a,b) => a[0]-b[0]), x = L.map(p => p[0]), y = L.map(p => p[1]), n = x.length, d = x.slice(1).map((v,i) => (y[i+1]-y[i])/(v-x[i])), m = x.map((_,i) => i === 0 ? d[0] : i === n-1 ? d[n-2] : d[i-1]*d[i] <= 0 ? 0 : 2*d[i-1]*d[i]/(d[i-1]+d[i]))
  return v => { if (v <= x[0]) return y[0]; if (v >= x[n-1]) return y[n-1]; let i = 0; while (v > x[i+1]) i++; const h = x[i+1]-x[i], t = (v-x[i])/h, a = t*t, b = a*t; return (2*b-3*a+1)*y[i]+(b-2*a+t)*h*m[i]+(3*a-2*b)*y[i+1]+(b-a)*h*m[i+1] }
}

// ---- 形の数字 ----
export const KATA = {
  yoko:[[1.05,.70],[.8,.80],[.5,.862],[.25,.872],[0,.862],[-.2,.84],[-.35,.80],[-.5,.735],[-.65,.635],[-.75,.54],[-.85,.415],[-.92,.29],[-.975,.13],[-1,0]], // 正面の輪郭 (高さ → 半分の幅)
  yokoZ:[[1.05,.56],[.6,.50],[.25,.56],[0,.62],[-.2,.635],[-.4,.665],[-.6,.73],[-.75,.81],[-.88,.862],[-.96,.893],[-1,.900]], // その輪郭の奥行き
  mannaka:[[1.05,1.03],[.8,1.17],[.6,1.232],[.4,1.245],[.2,1.233],[0,1.222],[-.2,1.214],[-.35,1.209],[-.5,1.203],[-.62,1.190],[-.74,1.158],[-.82,1.140],[-.89,1.100],[-.94,1.045],[-.98,.970],[-1,.900]], // 横顔の線 (鼻と唇を除く)
  marumi:[[1,2.2],[.5,2.5],[.20,4.2],[.0,6.0],[-.16,4.6],[-.42,2.45],[-.62,1.76],[-.85,1.80],[-1,2]], // 顔の前の丸さ (大きいほど平ら)
  marumi1:[[1,2.2],[.5,2.25],[.20,2.15],[0,2.10],[-.16,2.05],[-.42,2.0],[-.62,1.76],[-.85,1.80],[-1,2]], // 丸い顔 (marumen = 1)。目の高さも平らにしない (平らだと ドッスンに見える)
  hanaT:[[.02,0],[-.08,.0048],[-.16,.0192],[-.23,.048],[-.29,.088],[-.325,.1056],[-.355,.0864],[-.4,.0224],[-.44,0]], hanaW:[[0,.075],[-.2,.060],[-.32,.049],[-.42,.072]], // 鼻の高さと幅
  // 横顔の彫り (hori: 0 = 平ら・1 = 三面図の輪郭どおり)。nebu = 鼻の付け根をへこませる量、hanaT1 = 鼻の高さ、agoB = 口から下を奥へ引く量
  nebu:[[.50,0],[.36,.018],[.22,.060],[.08,.092],[0,.096],[-.10,.088],[-.15,.074],[-.20,.048],[-.25,.014],[-.29,0]], hanaT1:[[-.13,0],[-.17,.012],[-.20,.030],[-.235,.060],[-.27,.094],[-.305,.122],[-.33,.124],[-.355,.110],[-.395,.082],[-.437,.046],[-.479,.017],[-.53,0]], agoB:[[-.56,0],[-.66,.012],[-.75,.030],[-.83,.034],[-.90,.014],[-.95,0]],
  kubomi:{ oku:.118, gashira:.042, gx:.225, gw:.105, tate:.31, x0:.05, x1:.24, katamuki:.12, kado:.112, kado1:0, k0:.52, k1:.86 }, // 目のくぼみ (全体の深さ・目頭の追加・上まぶたを前へ傾ける量・目じりの手前から後ろへ回す量)
  kuchibiru:{ dodai:[.012,0,.16,-.600,.14], ue:[.028,0,.082,-.572,.040], shita:[.021,0,.070,-.674,.034], kubomi:[-.010,0,.10,-.748,.030], kado:[-.054,.140,.080,-.608,.095,.24] }, // [前へ出す量, 横の中心, 横の幅, 高さ, たての幅, 外がわの幅]
  me:{ x:.50, y:0 }, kuchiY:-.625, kuchiW:.142,
  ago:[[.81,.0,.02],[.785,-.22,.0],[.705,-.43,.03],[.585,-.605,.18],[.430,-.755,.40],[.268,-.868,.625],[.120,-.945,.745],[0,-.980,.770]], // あごの線 (耳の下 → あごの下)。正面の輪郭より内がわ
}
const MARU = curve([[0,0],[-.15,.002],[-.30,.010],[-.45,.026],[-.65,.062],[-.8,.095],[-.88,.098],[-.94,.085],[-.985,.04],[-1,0]]); let maruMi = 0
let horiNow = 0, marumenNow = 0; const smax = (a,b,k) => { const h = Math.max(0,k-Math.abs(a-b))/k; return Math.max(a,b)+h*h*k*.25 }
const zu = {}, C = (k,y) => (zu[k] ??= curve(KATA[k]))(y)+(k === 'yoko' ? MARU(y)*maruMi : 0)
export const haba = y => C('yoko',y) // 正面の輪郭の半分の幅
export const saisho = () => { for (const k in zu) delete zu[k] }

// ---- 頭の丸み ----
// kyu: 0 = はじめの頭 (低くて後ろへ長い)、1 = 球に近い頭 (標準)。目から下の顔は変えない
export const ATAMA = [{ cy:.42, cz:-.22, e:2.25, rx:.945, ry:1.14, mae:1.462, ushiro:.98, sube:.30 },{ cy:.54, cz:-.02, e:2.06, rx:1.03, ry:1.17, mae:1.265, ushiro:1.09, sube:0 }]
const MOTO = { yoko:KATA.yoko, mannaka:KATA.mannaka }, KYU = { yoko:{ 1.05:.80, .8:.895, .5:.915 }, mannaka:{ 1.05:1.135, .8:1.222, .6:1.247 } } // 額から上だけ置きかえる
const HC = [0,.42,-.22]; let H = ATAMA[0], HE = H.e, kyuNow = 0
export const kyuIma = () => kyuNow
export const kyuSet = k0 => { const k = clamp(k0); kyuNow = k; saisho(); H = Object.fromEntries(Object.keys(ATAMA[0]).map(n => [n,mix(ATAMA[0][n],ATAMA[1][n],k)])); HE = H.e; HC[1] = H.cy; HC[2] = H.cz; for (const n in KYU) KATA[n] = MOTO[n].map(([y,v]) => [y,KYU[n][y] === undefined ? v : mix(v,KYU[n][y],k)]) }
const HR = z => [H.rx,H.ry,z > 0 ? H.mae : H.ushiro]
const atamaZ = (x,y) => { const r = HR(1), k = 1-Math.pow(Math.abs(x)/r[0],HE)-Math.pow(Math.abs(y-HC[1])/r[1],HE); return HC[2]+r[2]*Math.pow(Math.max(0,k),1/HE) }
const maru = p => { const d = p.map((v,i) => v-HC[i]), r = HR(d[2]), k = Math.pow(d.reduce((s,v,i) => s+Math.pow(Math.abs(v)/r[i],HE),0),-1/HE); return d.map((v,i) => v*k+HC[i]) }

const wa = (a,y) => { const s = Math.sin(a), c = Math.cos(a), r = HR(s), k = Math.max(0,1-Math.pow(Math.abs(y-HC[1])/r[1],HE)), d = Math.pow(Math.abs(c)/r[0],HE)+Math.pow(Math.abs(s)/r[2],HE), t = Math.pow(k/d,1/HE); return [c*t,y,HC[2]+s*t] } // 高さ y の輪の、向き a の点

// ---- 顔の前面: (x,y) → 奥行き ----
export const men = (x,y) => { x = Math.abs(x)
  const w = Math.max(.02,C('yoko',y)), zw = C('yokoZ',y), zc = C('mannaka',y), p = mix(C('marumi',y),C('marumi1',y),marumenNow), u = clamp(x/w,0,.9995)
  let z = zw+(zc-zw)*Math.sqrt(Math.max(0,1-Math.pow(u,p)))-(y < -.56 && y > -.95 ? horiNow*C('agoB',y)*smooth(1,.35,u) : 0)
  const up = smooth(.30,.95,y); if (up > 0) z = mix(z,atamaZ(x,y),up)
  z += mix(C('hanaT',y),C('hanaT1',y),horiNow)*Math.exp(-((x/C('hanaW',y))**2)) // 鼻
  { const k = KATA.kuchibiru, g = ([a,x0,w,y0,h,so = w]) => a*Math.exp(-(((x-x0)/(x > x0 ? so : w))**2)-((y-y0)/h)**2); for (const n in k) z += g(k[n]) } // 口: 上唇・下唇・その下のくぼみ・口角
  z -= .004*Math.exp(-((x/.16)**2)-((y+.01)/.15)**2) // 鼻の付け根 (まん中だけ)
  z += .014*Math.exp(-(((x-.56)/.26)**2)-((y+.36)/.24)**2) // ほほ
  z += .014*Math.exp(-((x/.13)**2)-((y+.87)/.07)**2) // あご先
  { const m = KATA.kubomi, b = y-KATA.me.y, w = Math.exp(-((b/m.tate)**4))*smooth(m.x0,m.x1,x); const k = w*(m.katamuki*b-m.oku-.030*horiNow-mix(m.kado,m.kado1,marumenNow)*smooth(m.k0,m.k1,x)-m.gashira*Math.exp(-(((x-m.gx)/m.gw)**2))), a = y > -.29 && y < .5 ? horiNow*C('nebu',y)*Math.exp(-((x/.30)**4)) : 0; z += a > 1e-5 ? -smax(-k,a,a*.8) : k } // 目は鼻の付け根より奥へ。目頭をいちばん深く、まん中は丸く前へ (眼球を包む)
  return z }

// 髪を顔に沿わせるための奥行き。鼻や目のくぼみを半分だけ拾う。顔のふちより外は こめかみに沿って後ろへ回りこむ。あごの細りは追わない (g = 顔からのすきま)
export const hadaZ = (x,y0,g) => { x = Math.abs(x); const y = clamp(y0,-.56,.95), w = C('yoko',y), zw = C('yokoZ',y), zc = C('mannaka',y), f = u => zw+(zc-zw)*Math.sqrt(Math.max(0,1-Math.pow(u,mix(C('marumi',y),C('marumi1',y),marumenNow)))); if (x < w) return mix(f(x/w),men(x,y),.42*smooth(1,.9,x/w)*smooth(.06,.34,x))+g; const e = x-w; return e < g ? zw+Math.sqrt(g*g-e*e) : zw-.24*(1-Math.exp(-5*(e-g))) }

// ---- 並べる道具 ----
const P2 = (a,b,t) => a.map((v,i) => mix(v,b[i],t))
const coons = (c0,c1,d0,d1) => { const n = c0.length-1, m = d0.length-1 // 4 辺から中をうめる (c0: j=0 の列、c1: j=m、d0: i=0、d1: i=n)
  return Array.from({ length:m+1 },(_,j) => Array.from({ length:n+1 },(_,i) => { const u = i/n, v = j/m; return c0[0].map((_,k) => mix(c0[i][k],c1[i][k],v)+mix(d0[j][k],d1[j][k],u)-mix(mix(c0[0][k],c0[n][k],u),mix(c1[0][k],c1[n][k],u),v)) })) }
const narasu = (g,n = 8,f = .5) => { for (let s=0; s<n; s++) { const h = g.map(r => r.map(p => [...p])); for (let j=1; j<g.length-1; j++) for (let i=1; i<g[0].length-1; i++) g[j][i] = g[j][i].map((v,k) => mix(v,(h[j-1][i][k]+h[j+1][i][k]+h[j][i-1][k]+h[j][i+1][k])/4,f)) } return g }
const yW = y => [C('yoko',y),y]
const V3 = ([x,y],dz = 0) => [x,y,men(x,y)+dz]

export const MABUTA = { // 目のふち (目の中心からの位置): 0 = 目頭の上、5 = 目じりの上、6 = 目じり、7 = 目じりの下、12 = 目頭の下、13 = 目頭
  e0:[[-.200,.074],[-.130,.130],[-.040,.156],[.058,.154],[.154,.124],[.230,.074],[.278,.010],[.236,-.078],[.156,-.135],[.060,-.162],[-.035,-.165],[-.125,-.143],[-.200,-.094],[-.236,-.018]],
  e2:[[-.300,.205],[-.185,.268],[-.050,.300],[.085,.292],[.200,.245],[.290,.156],[.330,.012],[.288,-.165],[.200,-.240],[.080,-.278],[-.050,-.283],[-.180,-.262],[-.300,-.212],[-.322,-.010]] }

const E0 = MABUTA.e0.map(p => [...p])
export const tsukuru = (o = {}) => { kyuSet(o.kyu ?? 1); saisho(); horiNow = o.hori ?? 1; marumenNow = clamp(o.marumen ?? 1); const ot = o.otona ?? .5; maruMi = o.maru ?? .75*(1-ot) // otona: 0 = お手本寄りの丸い顔、1 = 三面図寄りの大人っぽい顔 (頬から下が細く、目が横長)
  MABUTA.e0 = E0.map(([x,y]) => [x*(1+.03*ot),y*(1-(y > 0 ? .20 : .10)*ot)])
  const V = [], Q = [], B = [], key = new Map(), tag = [] // 半分だけ作る
  const id = (p,t) => { if (Math.abs(p[0]) < 1e-6) p = [0,p[1],p[2]]; const k = p.map(v => Math.round(v*2e4)).join(); if (!key.has(k)) { key.set(k,V.length); V.push(p); tag.push(new Set()) } const i = key.get(k); if (t) tag[i].add(t); return i }
  const men4 = (g,t,flip) => { for (let j=0; j<g.length-1; j++) for (let i=0; i<g[0].length-1; i++) { const q = [g[j][i],g[j+1][i],g[j+1][i+1],g[j][i+1]].map(p => id(p,t)); if (new Set(q).size === 4) (Q.push(flip ? q.reverse() : q),B.push(t)); else throw Error('つぶれた面 '+t+' '+j+','+i) } }
  const ue = g => g.map(r => r.map(p => V3(p))), K = KATA
  // 目のまわり
  const E = k => MABUTA[k].map(([x,y]) => [x+K.me.x,y+K.me.y]), e0 = E('e0'), e2 = E('e2'), e1 = e0.map((p,i) => P2(p,e2[i],.36)), ei = e0.map(p => [mix(p[0],K.me.x,.05),mix(p[1],K.me.y,.05)])
  const meR = [e2.map(p => V3(p)),e1.map((p,i) => V3(p,i <= 5 ? .004 : -.004)),e0.map((p,i) => V3(p,i <= 5 ? -.004 : -.016)),ei.map((p,i) => V3(p,-.075))].map(r => [...r,r[0]]); men4(meR,'me')
  // まん中の柱 (目の間)
  const row = [[[0,.215],[.10,.212],e2[0]],[[0,-.005],[.088,-.005],e2[13]],[[0,-.207],[.095,-.210],e2[12]]]; men4(ue(row),'hashira')
  // 輪郭の点
  const yk = [1.02,.82,.62,.42,.19,.01,-.185,-.400,-.595,-.765,-.905], W = yk.map(yW); W.push([0,-1])
  // 額
  const shita = [row[0][0],row[0][1],...e2.slice(0,6),W[4]], uk = mix(1,W[0][0]/.7185,kyuNow), ueX = [0,.095,.20,.31,.42,.52,.61,.68].map(x => x*uk).concat(W[0][0]), ueE = ueX.map((x,i) => i === 8 ? W[0] : [x,1.02+.05*(1-(x/(.70*uk))**2)])
  const hitai = narasu(coons(ueE,shita,[0,1,2,3,4].map(j => [0,mix(ueE[0][1],.215,j/4)]),W.slice(0,5)),6); men4(ue(hitai),'hitai')
  men4(ue([[e2[5],W[4]],[e2[6],W[5]],[e2[7],W[6]]]),'soto')
  // 鼻
  const hs = [e2[12],[.150,-.285],[.118,-.350],[.108,-.415]], hana = [row[2],[[0,-.275],[.062,-.280],hs[1]],[[0,-.340],[.052,-.345],hs[2]],[[0,-.412],[.054,-.413],hs[3]]]; men4(ue(hana),'hana')
  // ほほ〜あご: 口を囲む輪
  const soto = [e2[12],e2[11],e2[10],e2[9],e2[8],e2[7],...W.slice(6)], ky = K.kuchiY, kw = K.kuchiW
  const wa3 = [hs[3],...[[.175,-.438],[.232,-.468],[.274,-.508],[.298,-.556],[.304,-.608],[.290,-.660],[.256,-.707],[.203,-.745],[.138,-.772],[.070,-.785]],[0,-.788]]
  const hoho = narasu(coons(soto,wa3,hs,[[0,-1],[0,-.925],[0,-.855],[0,-.788]]),30); men4(ue(hoho),'hoho')
  // 口
  const m2 = [hana[3][0],hana[3][1],...wa3], ang = i => i/13*Math.PI, kuchi = (rx,ry,dy = 0) => Array.from({ length:14 },(_,i) => { const s = Math.sin(ang(i)), c = Math.cos(ang(i)), x = rx*Math.pow(s,.8); return [i%13 ? x : 0,ky+dy+ry*c+.020*(x/kw)**2*Math.min(1,kw/rx)] })
  const m1 = kuchi(kw+.045,.052), m0 = kuchi(kw,.0012), mi = kuchi(kw*.94,.0010)
  const mR = [m2.map(p => V3(p)),m2.map((p,i) => V3(P2(p,m1[i],.55))),m1.map(p => V3(p,.004)),m0.map(p => V3(p,-.002)),mi.map(p => V3(p,-.07))]; men4(mR,'kuchi')
  // 横がわ: 輪郭 → あごの線・耳の前
  const Wz = W.map((p,i) => i < 11 ? [p[0],p[1],men(p[0],p[1])] : [0,-1,men(0,-1)]), A = K.ago
  const J = [[.93,1.00,-.10],[.94,.80,-.12],[.935,.60,-.12],[.915,.40,-.10],[.875,.20,-.05],[.84,.02,-.01],A[1],A[2],A[3],A[4],A[5],A[7]]
  J[0] = maru([.80,1.02,-.12]); J[1] = maru([.9,.82,-.14]); J[2] = maru([.93,.62,-.14]); [[3,1.018],[4,.985],[5,.935]].forEach(([j,x]) => J[j] = [mix(J[j][0],x,kyuNow),J[j][1],J[j][2]]); J[6] = [mix(J[6][0],.848,kyuNow),J[6][1],mix(J[6][2],-.05,kyuNow)]
  const yokoG = Wz.map((w,j) => [0,1,2,3].map(i => { const t = i/3, p = P2(w,J[j],t), b = Math.sin(Math.PI*t)*(j === 11 ? 0 : j < 3 ? .05 : j < 7 ? .030 : .016); return [p[0]+b,p[1]-(j > 6 && j < 11 ? b*.7 : j === 11 ? .008*Math.sin(Math.PI*t) : 0),p[2]] })); men4(yokoG,'yoko')
  // うしろ頭
  const bw = J.slice(0,7).map((p,j) => { const r = [p]; for (let i=1; i<=11; i++) { const a = mix(Math.atan2(p[2]-HC[2],p[0]),-Math.PI/2,i/11), y = p[1]; let q = wa(a,y); if (y < .3) { const k = smooth(.3,-.35,y), s = 1-H.sube*k*smooth(0,.6,i/11); q = [q[0]*s,mix(q[1],y,1),mix(q[2],HC[2]+(q[2]-HC[2])*s,1)] } q[1] = y; if (i === 11) q[0] = 0; r.push(P2([p[0]*Math.cos(a)/Math.max(.01,Math.cos(Math.atan2(p[2]-HC[2],p[0]))),y,q[2]],q,smooth(0,.35,i/11))) ; if (i === 11) r[11][0] = 0 } return r }); men4(bw,'ushiro')
  // てっぺん
  const kaku = p => { const d = p.map((v,i) => v-HC[i]); return [Math.atan2(d[1],d[2]),Math.asin(d[0]/Math.hypot(...d))] }, modoru = ([t,f]) => { const p = maru([HC[0]+Math.sin(f),HC[1]+Math.cos(f)*Math.sin(t),HC[2]+Math.cos(f)*Math.cos(t)]); if (Math.abs(f) < 1e-9) p[0] = 0; return p } // 頭の中心から見た角度
  const yT = [...yokoG[0],...bw[0].slice(1,4)], ub = bw[0].slice(3).reverse(), uf = ue([ueE])[0], cl = Array.from({ length:7 },(_,j) => { const a = mix(kaku(uf[0])[0],kaku(ub[0])[0],j/6); return j === 0 ? uf[0] : j === 6 ? ub[0] : modoru([a,0]) })
  const cap = coons(uf.map(kaku),ub.map(kaku),cl.map(kaku),yT.map(kaku)).map((r,j) => r.map((t,i) => j === 0 ? uf[i] : j === 6 ? ub[i] : i === 0 ? cl[j] : i === 8 ? yT[j] : modoru(t))); men4(cap,'teppen',true)
  // あごの下〜首
  const top = [J[11],J[10],J[9],J[8],J[7],...bw[6]], n = top.length-1, kubi = (y,rx,rf,rb,cz,dy) => top.map((_,i) => { const a = Math.PI/2-Math.PI*i/n; return [i%n ? rx*Math.cos(a) : 0,y+dy*Math.sin(a),cz+(Math.sin(a) > 0 ? rf : rb)*Math.sin(a)] })
  const k1 = kubi(-.88,.405,.50,.49,.02,-.07), k2 = kubi(-1.12,.315,.365,.35,.01,-.05), k3 = kubi(-1.38,.295,.305,.30,-.05,-.02), k4 = kubi(-1.70,.310,.30,.31,-.11,-.02)
  const k0 = top.map((p,i) => { const q = P2(p,k1[i],.5), eri = kyuNow*.26*smooth(5,13,i); q[0] = mix(q[0],k1[i][0],eri); q[2] = mix(q[2],k1[i][2],eri); q[1] += .02*(i < 6 ? 1 : 0); q[1] -= .022*Math.sin(Math.PI*Math.min(1,i/5)); return q }); men4([top,k0,k1,k2,k3,k4],'kubi')
  return { V, Q, B } }

// 目の玉の面: まん中はほぼ正面向き、外がわだけ強く回りこむ (真横でもひとみが見え、見上げ・見下ろしで傾かない)。まぶたの裏に すき間 suki で収まる奥行きを自動で決める
export const TAMA = { yoko:-.13, yoko1:-.26, soto1:3.9, uchi:1.2, soto:4.4, tate:.55, katamuki:.10, suki:.040 }
export const meTama = () => { const t = { ...TAMA, yoko:mix(TAMA.yoko,TAMA.yoko1,marumenNow), soto:mix(TAMA.soto,TAMA.soto1,marumenNow) }, f = (a,b) => t.yoko*a-(a > 0 ? t.soto : t.uchi)*a*a-t.tate*b*b+t.katamuki*b; let zc = 9; for (let i=-24; i<=26; i++) for (let j=-16; j<=16; j++) { const a = i*.01, b = j*.01; if ((a/.27)**2+(b/.17)**2 < 1) zc = Math.min(zc,men(a+KATA.me.x,b+KATA.me.y)-f(a,b)) } zc -= t.suki; const z = (a,b) => zc+f(a,b); return { zc, z, shiro:(a,b) => { const h = men(a+KATA.me.x,b+KATA.me.y)-mix(.030,.023,marumenNow*smooth(.05,.20,a)), e = z(a,b)-.012; return Math.min(h,e+(h-e)*smooth(.168,.223,Math.abs(a+.01))*(a < 0 ? mix(1,.45,marumenNow) : 1)) } } } // shiro = 白目。目頭・目じりでは皮ふのすぐ裏へ寄せる (すきまから頭の中が見えない)

// ---- 半分 → 左右 ----
export const awaseru = ({ V,Q,B }) => { const n = V.length, R = V.map(p => p[0]), v = V.map(p => [...p]), m = Array(n); V.forEach((p,i) => { if (p[0] === 0) m[i] = i; else { m[i] = v.length; v.push([-p[0],p[1],p[2]]) } }); return { V:v, Q:[...Q,...Q.map(q => q.map(i => m[i]).reverse())], B:[...B,...B] } }

// ---- なめらかに 1 段細かく (四角形のまま) ----
const MAE = new Set(['hitai','hashira','soto','hana','hoho','me','kuchi'])
export const modosu = m => { const ok = m.V.map(() => true), wa = m.V.map(() => true); m.Q.forEach((q,f) => { const b = m.B[f]; for (const i of q) { if (!MAE.has(b)) ok[i] = false; if (b !== 'me' && b !== 'kuchi') wa[i] = false } }) // wa = 目と口の輪だけの点 (ふちの厚みは残す)
 ; m.V.forEach((p,i) => { if (!ok[i]) return; const u = Math.abs(p[0])/Math.max(.02,C('yoko',p[1])), z = men(p[0],p[1]), w = smooth(1,.95,u)*smooth(-.985,-.90,p[1])*(wa[i] ? smooth(.030,.012,Math.abs(p[2]-z)) : 1); if (w > 0) p[2] = mix(p[2],z,w) }); return m }
// 細かくしても もとの点を通るように、先に外へふくらませる (目と口のふちは さわらない)
export const fukuramasu = (m,n = 4) => { const no = m.V.map(() => true), tsu = m.V.map(p => .8*smooth(-.78,-.50,p[1])*smooth(-1.05,-.35,p[1])); m.Q.forEach((q,f) => { if (m.B[f] !== 'me' && m.B[f] !== 'kuchi') for (const i of q) no[i] = false }); const V = m.V.map(p => [...p]); for (let s=0; s<n; s++) { const o = komakaku({ ...m,V }).V; V.forEach((p,i) => { if (!no[i]) for (let c=0; c<3; c++) p[c] += (m.V[i][c]-o[i][c])*tsu[i] }) } return { ...m,V } }
export const komakaku = ({ V,Q,B }) => { const n = V.length, F = Q.map(q => [0,1,2].map(k => (V[q[0]][k]+V[q[1]][k]+V[q[2]][k]+V[q[3]][k])/4)), E = new Map(), ek = (a,b) => a < b ? a*1e6+b : b*1e6+a
  Q.forEach((q,f) => q.forEach((a,i) => { const b = q[(i+1)%4], k = ek(a,b); E.has(k) ? E.get(k).f.push(f) : E.set(k,{ a,b,f:[f] }) }))
  const S = V.map(() => ({ f:[0,0,0], nf:0, e:[0,0,0], ne:0, b:[0,0,0], nb:0 })), add = (s,p) => { s[0] += p[0]; s[1] += p[1]; s[2] += p[2] }, out = [], ei = new Map()
  Q.forEach((q,f) => q.forEach(a => { add(S[a].f,F[f]); S[a].nf++ }))
  for (const e of E.values()) { const m = [0,1,2].map(k => (V[e.a][k]+V[e.b][k])/2); for (const a of [e.a,e.b]) { add(S[a].e,m); S[a].ne++; if (e.f.length === 1) { add(S[a].b,m); S[a].nb++ } } }
  V.forEach((p,i) => { const s = S[i], N = s.nf; out.push(s.nb ? p.map((v,k) => v*.5+s.b[k]/s.nb*.5) : p.map((v,k) => (s.f[k]/N+2*s.e[k]/s.ne+(N-3)*v)/N)) })
  const fi = out.length; F.forEach(p => out.push(p)); for (const [k,e] of E) { ei.set(k,out.length); out.push([0,1,2].map(c => e.f.length === 1 ? (V[e.a][c]+V[e.b][c])/2 : (V[e.a][c]+V[e.b][c]+F[e.f[0]][c]+F[e.f[1]][c])/4)) }
  const q2 = []; Q.forEach((q,f) => q.forEach((a,i) => q2.push([a,ei.get(ek(a,q[(i+1)%4])),fi+f,ei.get(ek(a,q[(i+3)%4]))]))); return { V:out, Q:q2, B:B.flatMap(b => [b,b,b,b]) } }

export const muki = ({ V,Q }) => { const N = V.map(() => [0,0,0]); for (const q of Q) { const [a,b,c,d] = q.map(i => V[i]), u = [c[0]-a[0],c[1]-a[1],c[2]-a[2]], w = [d[0]-b[0],d[1]-b[1],d[2]-b[2]], n = [u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]; for (const i of q) { N[i][0] += n[0]; N[i][1] += n[1]; N[i][2] += n[2] } } return N.map(n => { const l = Math.hypot(...n)||1; return n.map(v => v/l) }) }
