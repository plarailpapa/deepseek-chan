// 影のための面の向き (光用)。形どおりの向きは使わず、区分けごとに手で決める。形は変えない
// 決まり: ①全部を正面へ ②左右の半分ずつ横へ ③側面をもう少し横へ ④境目をなだらかに ⑤鼻の横・鼻の下だけ小さく足す
import { curve, haba, muki, komakaku, kyuIma } from './nd-kata.js?v=20261224b'
const RAD = Math.PI/180, g = (v,c,w) => Math.exp(-(((v-c)/w)**2)), MAE = new Set(['hitai','hashira','soto','hana','hoho','me','kuchi'])
export const KAGE = {
  yoko:[[0,0],[.05,9],[.14,12],[.35,18],[.55,26],[.72,37],[.86,51],[1,67]], // 中心 0 〜 輪郭 1 → 横向きの角度 (度)
  tate:[[1.0,34],[.6,18],[.25,6],[0,0],[-.45,0],[-.70,-4],[-.85,-12],[-1,-34]], // 高さ → 上下の角度
  me:[0,.02,.17], hoho:[5,-.24,.17], kuchi:[5,-.62,.15], // 影の境目を 目の高さで内へ、ほほで外へ、口の横で内へ (度, 高さ, 幅)
  hana:{ do:34, x:.060, wx:.036, y0:-.18, y1:-.41 }, hanaShita:{ do:-74, y:-.372, wy:.030, wx:.046 },
}
const yo = curve(KAGE.yoko), ta = curve(KAGE.tate)
const maeMuki = ([x,y]) => { const s = Math.abs(x) < 1e-6 ? 0 : Math.sign(x), a = Math.abs(x), u = Math.min(1,a/Math.max(.02,haba(y))), naka = Math.sin(Math.PI*Math.min(1,u)), k = KAGE, h = k.hana
  let yaw = yo(u)+naka*(k.me[0]*g(y,k.me[1],k.me[2])+k.hoho[0]*g(y,k.hoho[1],k.hoho[2])+k.kuchi[0]*g(y,k.kuchi[1],k.kuchi[2])), pit = ta(y)
  const t = (h.y0-y)/(h.y0-h.y1); if (t > 0 && t < 1.15) yaw += h.do*g(a,h.x,h.wx)*Math.sin(Math.PI*Math.min(1,t/1.15))**.7*Math.min(1,.25+t) // 鼻の横
  pit += k.hanaShita.do*g(y,k.hanaShita.y,k.hanaShita.wy)*g(a,0,k.hanaShita.wx) // 鼻の下
  const Y = yaw*RAD, P = pit*RAD; return [s*Math.sin(Y)*Math.cos(P),Math.sin(P),Math.cos(Y)*Math.cos(P)] }
const naga = n => { const l = Math.hypot(...n)||1; return n.map(v => v/l) }
export const kageMuki = (m,kai = 14) => { const ge = muki(m), mae = m.V.map(() => false), ue = m.V.map(() => false), nb = m.V.map(() => new Set())
  m.Q.forEach((q,f) => q.forEach((v,i) => { if (MAE.has(m.B[f])) mae[v] = true; if (m.B[f] === 'kubi') ue[v] = true; nb[v].add(q[(i+1)%4]); nb[v].add(q[(i+3)%4]) }))
  const moto = m.V.map((p,i) => { if (!mae[i]) return ge[i]; const a = maeMuki(p), t = Math.min(1,Math.max(0,(p[1]-.42)/.45)), k = kyuIma()*t*t*(3-2*t); return naga(a.map((v,c) => v+(ge[i][c]-v)*k)) }); const hana = m.V.map(p => Math.abs(p[0]) < .13 && p[1] < -.15 && p[1] > -.45) // 鼻の小さな影は ぼかしすぎない
  let N = moto.map(n => [...n])
  for (let s=0; s<kai; s++) N = N.map((n,i) => { const a = [0,0,0]; for (const j of nb[i]) for (let c=0; c<3; c++) a[c] += N[j][c]; const l = naga(a), k = hana[i] && mae[i] ? .04 : mae[i] ? .14 : .55; return naga(n.map((v,c) => (v+(l[c]-v)*k)*(1-.12)+moto[i][c]*.12)) })
  // K = いつも影になりやすい所 (0 = ふつう、1 = 影)。あごの下〜首の上
  let K = m.V.map((p,i) => ue[i] && !mae[i] ? Math.min(1,Math.max(0,(p[1]+1.42)/.30))*Math.min(1,Math.max(0,(p[2]+.45)/.35))*Math.min(1,Math.max(0,(-.45-p[1])/.35)) : 0)
  for (let s=0; s<4; s++) K = K.map((v,i) => mae[i] ? v : v*.5+[...nb[i]].reduce((t,j) => t+K[j],0)/nb[i].size*.5) // 境目をならす
  return { N, K } }
// 細かい版へ: 向きも四角形と同じ式でなめらかに
export const kageKomaka = (m,{ N,K }) => ({ N:komakaku({ ...m,V:N }).V.map(naga), K:komakaku({ ...m,V:K.map(k => [k,0,0]) }).V.map(v => v[0]) })
