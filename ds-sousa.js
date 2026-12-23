// 操作で歩く: 立つ・歩き出す・曲がる・止まる。着いた足は床に固定し、体のほうが進む
import * as T from 'three'
import { hyo } from './ds-aruki.js'
const V = (x,y,z) => new T.Vector3(x,y,z), clamp = (x,a,b) => Math.min(b,Math.max(a,x)), mix = (a,b,t) => a+(b-a)*t, ss = (a,b,x) => { const t = clamp((x-a)/(b-a),0,1); return t*t*(3-2*t) }, X = V(1,0,0), Y = V(0,1,0)
const maru = d => d-Math.round(d/(2*Math.PI))*2*Math.PI, ama = x => x-Math.floor(x)
export class Aruku {
  constructor(kotsu) { this.k = kotsu; kotsu.hS = undefined; this.P = .6; this.t = 0; this.x = 0; this.z = 0; this.th = 0; this.om = 0; this.sp = 0; this.kf = 0; this.ugoku = false; this.kasoku = V(0,0,0); this.ato = V(0,0,0); this.ashi = {}; for (const [s,K] of [[1,'L'],[-1,'R']]) this.ashi[K] = { s, x:s*kotsu.o.haba/2, z:0, yaw:0, tobu:false, ph:.1 } }
  get V0() { return 2*this.k.o.hohaba/this.k.o.shuki }
  get hayasa() { return mix(1.2,1,this.sp)/this.k.o.shuki }
  // ずっとまっすぐ歩いている様子から始める (写真用)
  teijou(P) { const o = this.k.o, v = 2*o.hohaba; Object.assign(this,{ P, x:0, z:0, th:0, om:0, sp:1, kf:1, ugoku:true, ks:1 }); this.ato.set(0,0,this.V0); this.k.hS = undefined; for (const K of ['L','R']) { const f = this.ashi[K], ph = ama(P+(f.s > 0 ? 0 : .5)); Object.assign(f,{ x:f.s*o.haba/2, z:(o.mannaka-ph)*v, yaw:0, tobu:ph >= o.tsuku, ph }) } }
  kaku(u) { const a = hyo(u,2); return (a < 0 ? a*.75 : a*.86)*this.kf }
  rel(u) { const a = this.kaku(u), piv = a < 0 ? this.k.KAKATO : this.k.BO; return piv.clone().sub(piv.clone().applyAxisAngle(X,a*Math.PI/180)) } // 足裏ぺったりの時の足首からのずれ
  saki(f) { const o = this.k.o, nokori = (1-f.ph)/this.hayasa, th = this.th+clamp(this.om*nokori*.8,-.9,.9), v = this.sp*this.V0, l = o.mannaka*v/this.hayasa, tm = (this.th+th)/2, x = f.s*o.haba/2; return { x:this.x+Math.sin(tm)*v*nokori+Math.cos(th)*x+Math.sin(th)*l, z:this.z+Math.cos(tm)*v*nokori-Math.sin(th)*x+Math.cos(th)*l, yaw:th } } // 次に着く場所
  // muki = 行きたい向き (世界の x,z)。長さ 0 なら止まる
  step(dt,mx,mz) { const o = this.k.o, iku = Math.hypot(mx,mz) > .01, d = iku ? maru(Math.atan2(mx,mz)-this.th) : 0; this.t += dt
    this.om += (clamp(d*6.5,-4,4)-this.om)*(1-Math.exp(-9*dt)); this.th += this.om*dt; const goal = iku ? mix(.3,1,Math.max(0,Math.cos(d))) : 0; this.sp += (goal-this.sp)*(1-Math.exp(-(goal > this.sp ? 4.2 : 5)*dt)); if (!iku && this.sp < .01) this.sp = 0
    const v = this.sp*this.V0, vx = Math.sin(this.th)*v, vz = Math.cos(this.th)*v; this.x += vx*dt; this.z += vz*dt; this.kasoku.set((vx-this.ato.x)/dt,0,(vz-this.ato.z)/dt).clampLength(0,6); this.ato.set(vx,0,vz)
    if (iku && !this.ugoku) { this.ugoku = true; const hidari = d >= 0; this.P = hidari ? o.tsuku-1e-6 : o.tsuku-.5-1e-6; for (const K of ['L','R']) { const f = this.ashi[K]; f.ph = ama(this.P+(f.s > 0 ? 0 : .5)); f.tobu = false } }
    this.kf += ((this.ugoku ? clamp(this.sp*1.1+.4,0,1) : 0)-this.kf)*(1-Math.exp(-11*dt)); this.ks = (this.ks ?? 0)+(this.sp-(this.ks ?? 0))*(1-Math.exp(-9*dt))
    if (this.ugoku) { this.P += dt*this.hayasa; let ryo = true; for (const K of ['L','R']) { const f = this.ashi[K], ph = ama(this.P+(f.s > 0 ? 0 : .5)); if (ph < f.ph) { f.ph = 1+ph; Object.assign(f,this.saki(f)); f.tobu = false } else if (ph >= o.tsuku && !f.tobu) f.tobu = true; f.ph = ph; ryo &&= !f.tobu }
      if (!iku && this.sp < .05 && ryo && ['L','R'].every(K => { const f = this.ashi[K], c = Math.cos(this.th), s = Math.sin(this.th), x = f.s*o.haba/2; return Math.hypot(f.x-this.x-c*x,f.z-this.z+s*x) < .022 && Math.abs(maru(f.yaw-this.th)) < .12 })) this.ugoku = false }
    const F = {}; for (const K of ['L','R']) F[K] = this.ashiNo(this.ashi[K]); this.k.shisei(this.P,this.t,{ k:this.ks, F, magari:clamp(this.om,-3,3)*(.35+.65*this.ks) }); this.k.mawasu(this.th); this.k.yurasu(dt,false,this.kasoku,this.sp) }
  ashiNo(f) { const o = this.k.o, oku = (q,r) => V(q.x+Math.cos(q.yaw)*r.x+Math.sin(q.yaw)*r.z,r.y+.075,q.z-Math.sin(q.yaw)*r.x+Math.cos(q.yaw)*r.z), a = this.kaku(f.ph); let w, yaw = f.yaw, u = 0, saki = Math.min(a,0)
    if (!f.tobu) w = oku(f,this.rel(f.ph)); else { const L = 1-o.tsuku, e = .002, g = this.saki(f), r0 = this.rel(o.tsuku), r1 = this.rel(0), d0 = (r0.z-this.rel(o.tsuku-e).z)*L/e, d1 = (this.rel(e).z-r1.z)*L/e; u = (f.ph-o.tsuku)/L; const u2 = u*u, u3 = u2*u, A = oku(f,r0), B = oku(g,r1), h0 = u3-2*u2+u, h1 = u3-u2, k = 3*u2-2*u3
      g.yaw = f.yaw+maru(g.yaw-f.yaw); yaw = mix(f.yaw,g.yaw,ss(0,.9,u)); saki = a*.3*ss(0,.25,u)*ss(1,.7,u)+Math.min(a,0)*ss(.7,1,u); const q = a*Math.PI/180, lo = [this.k.KAKATO,this.k.BO].map(c => c.clone().applyAxisAngle(X,q).y); lo.push(lo[1]+this.k.SAKI.clone().applyAxisAngle(X,saki*Math.PI/180).y)
      w = V(mix(A.x,B.x,k)+Math.sin(f.yaw)*d0*h0+Math.sin(g.yaw)*d1*h1,-Math.min(...lo)+o.fumi*mix(.5,1,this.kf)*6.75*u*(1-u)*(1-u),mix(A.z,B.z,k)+Math.cos(f.yaw)*d0*h0+Math.cos(g.yaw)*d1*h1); const y = f.s*.007*Math.sin(Math.PI*u); w.x += Math.cos(yaw)*y; w.z -= Math.sin(yaw)*y }
    const dx = w.x-this.x, dz = w.z-this.z, c = Math.cos(this.th), s = Math.sin(this.th); return { w:V(c*dx-s*dz,w.y,s*dx+c*dz), a, saki, u, yaw:maru(yaw-this.th) } }
}
