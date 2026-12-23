// 表情: 1 つの表 (目・眉・口・ほお・首・耳) で決めて、なめらかに移る
// 口 = wd 幅・up 上の線のふくらみ・dn 下の深さ・kd 下の線の丸さ (小さいほど丸い)・ha 歯・sm 口角の上がり。笑う口は 三面図B の右上の顔を測った寸法 (目と目の間 = 1)
export const FUTSU = { oL:1, oR:1, hL:0, hR:0, low:0, iris:1, bY:0, bT:0, bC:0, wd:1, up:0, dn:0, kd:.8, ha:0, sm:1, hoho:0, hi:1, kira:0, uru:0, kie:0, gx:0, gy:0, yaw:0, pitch:0, roll:0, ear:0, sf:1, ss:1, sa:0 } // sf しっぽをふる大きさ・ss 速さ・sa 持ち上げ
export const HYO = {
  // 目の光: hi 大きさ・kira 十字の光と粒・uru うるうる・kie 光が消える
  kira:{ oL:1.08, oR:1.08, iris:1.05, low:.12, bY:.045, bC:.016, hi:1.35, kira:1, wd:.92, up:.012, dn:.135, kd:.70, ha:.7, sm:.7, hoho:.6, pitch:-.03, ear:.35, sf:2.3, ss:2.6, sa:.55 },
  uru:{ oL:1.0, oR:1.0, iris:1.04, low:.20, bY:.030, bT:-.20, bC:.010, hi:1.25, uru:1, wd:.46, sm:-.9, hoho:.7, pitch:.05, roll:.04, ear:-.32, sf:.45, ss:.7, sa:-.25 },
  sun:{ oL:.74, oR:.74, iris:.97, bY:-.012, bT:.03, bC:-.012, hi:.6, kie:1, wd:.62, sm:.12, pitch:.015, ear:-.12, sf:.12, ss:.5, sa:-.15 },
  egao:{ oL:0, oR:0, hL:1, hR:1, bY:.03, bC:.012, wd:1.20, up:.036, dn:.215, kd:.58, ha:1, sm:.35, hoho:.6, roll:.09, pitch:.03, ear:.16, sf:1.9, ss:2.0, sa:.35 },
  warau:{ oL:.86, oR:.86, low:.45, bY:.035, bC:.012, wd:.78, up:.012, dn:.085, kd:.70, ha:.6, sm:.85, hoho:.95, hi:1.15, roll:.10, pitch:.03, ear:.2, sf:1.6, ss:1.7, sa:.25 },
  bikkuri:{ oL:1.13, oR:1.13, iris:.84, hi:.72, bY:.062, bC:.022, wd:.40, up:.060, dn:.074, kd:.52, sm:0, pitch:-.06, ear:.5, sf:.25, ss:1.6, sa:1.15 },
  wink:{ oL:0, hL:1, low:.25, bY:.018, bT:.04, wd:1.04, sm:1.55, hoho:.5, roll:-.11, ear:.1, sf:1.4, ss:1.5, sa:.2 },
  tere:{ oL:.74, oR:.74, low:.55, bY:.022, bT:-.13, wd:.62, sm:.9, hoho:1, gx:.03, gy:-.022, yaw:.13, pitch:.08, roll:.05, ear:-.22, sf:.8, ss:1.7, sa:-.1 },
  mu:{ oL:.80, oR:.80, low:.35, hi:.7, bY:-.030, bT:.20, wd:.56, sm:-1.7, hoho:.35, pitch:.03, ear:-.3, sf:1.5, ss:1.1, sa:.15 },
}
// 気づく順番: 耳 → 目線 → 顔 → 口もと。少しずつ おくらせる (秒)
const OKURE = { ear:0, gx:.07, gy:.07, oL:.09, oR:.09, hL:.09, hR:.09, iris:.07, low:.10, bY:.07, bT:.07, bC:.07, yaw:.15, pitch:.15, roll:.17, wd:.13, up:.13, dn:.13, kd:.13, ha:.13, sm:.13, hoho:.2, hi:.10, kira:.16, uru:.12, kie:.26, sf:.1, ss:.1, sa:.05 }
// ふり向く: よそ見 → 耳がぴくっ → 目線 → 顔 → 笑顔
const YOSOMI = { yaw:.46, pitch:-.05, roll:.03, gx:.034, gy:.02 }, KIZUKU = 1.5, JUN = { ear:.12, gx:.25, gy:.25, yaw:.62, pitch:.62, roll:.75, egao:1.75 }
const BOIN = { a:{ wd:.98, up:.014, dn:.165, kd:.70, ha:.8, sm:.5 }, i:{ wd:1.02, up:0, dn:.046, kd:.80, ha:1, sm:1 }, u:{ wd:.40, up:.034, dn:.036, kd:.52, sm:0 }, e:{ wd:.98, up:.006, dn:.088, kd:.80, ha:1, sm:.7 }, o:{ wd:.54, up:.064, dn:.082, kd:.52, sm:0 }, n:{ wd:.95, sm:1.1 } }
const KANA = { a:'あかさたなはまやらわがざだばぱゃ', i:'いきしちにひみりぎじぢびぴ', u:'うくすつぬふむゆるぐずづぶぷゅ', e:'えけせてねへめれげぜでべぺ', o:'おこそとのほもよろをごぞどぼぽょ' }
const kuchi = c => Object.keys(KANA).find(k => KANA[k].includes(c)) ?? 'n'
export const SERIFU = 'おかえりなさいませ！　きょうは、どこを あるきましょうか？', MORA = .135
const oto = [...SERIFU].reduce((l,c) => { const s = l.at(-1), nagai = 'ゃゅょ'.includes(c); if (nagai && s) { s.k = kuchi(c); return l } const t = s ? s.t+s.d : .1; l.push({ c, t, k:kuchi(c), d:/[、？！]/.test(c) ? .24 : /[　 ]/.test(c) ? .03 : MORA }); return l },[])
const OWARI = oto.at(-1).t+oto.at(-1).d
export const hyojo = () => {
  const K = { ...FUTSU }, V = Object.fromEntries(Object.keys(FUTSU).map(k => [k,0])); let na = null, t0 = 0, zutto = false
  const mokuhyo = (n,t) => { // t = 始めてからの秒
    if (n === 'furimuku') { const u = t-KIZUKU, m = { ...FUTSU, sm:.8 }; for (const k in YOSOMI) if (u < JUN[k]) m[k] = YOSOMI[k]; if (u > JUN.ear && u < JUN.ear+.20) m.ear = .75; if (u > JUN.gx && u < JUN.egao) Object.assign(m,{ oL:1.05, oR:1.05, bY:.03 }); if (u > JUN.yaw && u < JUN.yaw+.16) m.oL = m.oR = .05; if (u > JUN.egao) Object.assign(m,HYO.egao); return m }
    if (n !== 'hanasu') return { ...FUTSU, ...HYO[n] }
    const i = oto.findIndex(o => t < o.t+o.d), o = oto[i]; if (t >= OWARI) return { ...FUTSU, ...HYO.egao, oL:.88, oR:.88, hL:0, hR:0, low:.6, wd:1, up:0, dn:0, ha:0, sm:1.4, roll:.05 }
    const b = !o || t < o.t ? BOIN.n : BOIN[o.k], yure = o ? .86+.14*Math.sin(i*2.7) : 1
    return { ...FUTSU, ...b, dn:(b.dn ?? 0)*yure, oL:.93, oR:.93, low:.42, bC:.008, bY:.020+.012*Math.sin(t*2.2), hoho:.25, pitch:.02+.025*Math.sin(t*3.1), roll:.035*Math.sin(t*1.5), ear:.08*Math.sin(t*4) } }
  return { K, get na() { return na }, get moji() { return na === 'hanasu' ? SERIFU : '' },
    suru(n,t,z = false) { na = n; t0 = t; zutto = z },
    step(t,dt) { if (na && !zutto && t-t0 > (na === 'hanasu' ? OWARI+1.1 : na === 'furimuku' ? 5.4 : 3.4)) na = null; const m = mokuhyo(na,t-t0), h = Math.min(dt,.05), n = Math.max(1,Math.ceil(h*120)), zure = na in HYO
      for (const k in K) { if (zure && t-t0 < OKURE[k]) m[k] = K[k]; const [w,z] = /^(wd|up|dn|kd|ha|sm)$/.test(k) ? [na === 'hanasu' ? 34 : 20,1] : /^(yaw|pitch|roll|ear)$/.test(k) ? [9,.62] : [19,.8]; for (let i=0; i<n; i++) { V[k] += ((m[k]-K[k])*w*w-2*z*w*V[k])*h/n; K[k] += V[k]*h/n } } K.dn = Math.max(0,K.dn); K.up = Math.max(0,K.up); return K },
    naru(n,t = 9,k = 1) { const m = mokuhyo(n,t); for (const j in K) { K[j] = FUTSU[j]+(m[j]-FUTSU[j])*k; V[j] = 0 } return K },
    boin(n) { Object.assign(K,FUTSU,BOIN[n]); return K } }
}
