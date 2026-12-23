// DEEPSEEKちゃん: 直した模型 + 描いた目・眉・口。単位 = 目からあごまでが 1、原点 = 両目の間
import * as T from 'three'
import { OrbitControls } from './OrbitControls.js'
import { hyojo } from './ds-hyojo.js'

const clamp = (x,a = 0,b = 1) => Math.min(b,Math.max(a,x)), mix = (a,b,t) => a+(b-a)*t, smooth = (a,b,x) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t) }
const curve = list => { // 点をなめらかにつなぐ (行きすぎない)
  const x = list.map(p => p[0]), y = list.map(p => p[1]), n = x.length, d = x.slice(1).map((v,i) => (y[i+1]-y[i])/(v-x[i])), m = x.map((_,i) => i === 0 ? d[0] : i === n-1 ? d[n-2] : d[i-1]*d[i] <= 0 ? 0 : 2*d[i-1]*d[i]/(d[i-1]+d[i]))
  return v => { if (v <= x[0]) return y[0]; if (v >= x[n-1]) return y[n-1]; let i = 0; while (v > x[i+1]) i++; const h = x[i+1]-x[i], t = (v-x[i])/h, a = t*t, b = a*t; return (2*b-3*a+1)*y[i]+(b-2*a+t)*h*m[i]+(3*a-2*b)*y[i+1]+(b-a)*h*m[i+1] }
}
const ZEN = document.documentElement.hasAttribute('data-zen') // 全身のページ
const ARUKU = document.documentElement.hasAttribute('data-aruku') // 骨を通して歩かせるページ
const q = new URLSearchParams(location.search), canvas = document.getElementById('c')
const r = new T.WebGLRenderer({ canvas, antialias:true, alpha:true, stencil:true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(20,1,.5,ZEN ? 160 : 60)
r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap
const U = { uTime:{value:0}, uPx:{value:new T.Vector2()}, uCam:{value:new T.Vector3()}, uKey:{value:new T.Vector3(-.32,.62,1).normalize()}, uHead:{value:new T.Matrix3()}, uLag:{value:new T.Matrix3()}, uEar:{value:new T.Vector2()}, uKaze:{value:1}, uHire:{ value:new T.Vector2(0,1) }, uFutosa:{value:.8}, uOku:{value:new T.Vector3()}, uKami:{value:null}, uAgo:{value:0}, uAkari:{value:new T.Vector3(1,1,1)}, uKura:{value:new T.Vector3(1,1,1)}, uFuchi:{value:new T.Vector3()}, uTaiyo:{value:new T.Vector3(0,0,1)}, uAmi:{value:new T.Vector4(0,0,.3,0)} }, atama = new T.Group(), kQ = new T.Quaternion(), kE = new T.Quaternion(); scene.add(atama)
const KARUI = ARUKU && true // 歩くページは軽い模型で (?omoi=1 で細かい方)
const KUBI = new T.Vector3(0,-1.15,.2) // 首をかしげる中心
const YR = `#ifndef YR\n#define YR\nfloat yura(float a, float b, float x) { float t = clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }\nfloat ni(float x) { return x*x; }\n#endif\n` // 上下が逆でも どの機械でも同じ答えになる smoothstep
const AGO = YR+`uniform float uAgo; /* 口を開けた分だけ あごを下げ、口の所を へこませる */
vec3 ago(vec3 p) { float w = yura(-.56,-.86,p.y)*yura(-1.34,-1.04,p.y)*yura(.15,.55,p.z)*yura(.72,.34,abs(p.x)); vec2 k = (p.xy-vec2(.01,-.69))/vec2(.15,.11); p.z -= uAgo*(.050*exp(-dot(k,k))*step(.5,p.z)+.014*w); p.y -= uAgo*.080*w; return p; }\n`
const SRGB = YR+'#define S(r,g,b) pow(vec3(r,g,b),vec3(2.2))\n'

const HIKARI = ['uniform vec3 uAkari,uKura,uFuchi,uTaiyo; uniform vec4 uAmi;\n',` { /* 背景の光: 日なたと日かげの色・日のほうの ふち光 / メッシュを見る時は 粘土の色 */
  outgoingLight *= mix(uKura,uAkari,lit); float ushi = yura(-.1,.8,-uTaiyo.z); outgoingLight += uFuchi*mix(albedo,vec3(1.),.45)*yura(.42,.80,1.-nv)*yura(-.02,.50,dot(normal,uTaiyo)+.42*ushi);
  if (uAmi.x > .5 && gl_FragCoord.x > uAmi.y) outgoingLight = mix(S(.62,.71,.88),S(.94,.96,1.),lit); }\n`] // yura・S は SRGB の中

// ---- 読み込み ----
const big = r.capabilities.maxTextureSize >= 8192 && !/iPhone|iPad|Android/.test(navigator.userAgent) && !matchMedia('(pointer:coarse)').matches && q.get('e') !== '4'
const file = async n => { if (KARUI && n.endsWith('.bin') && window.DecompressionStream) { const g = await fetch(n+'.gz').catch(() => null); if (g?.ok) try { return new Response(await new Response(g.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) } catch {} } const f = await fetch(n); if (!f.ok) throw Error(n+' が読めません'); return f }
const [kata,men,F,map] = await Promise.all([file(KARUI ? './ds-katachik.bin' : ZEN ? './ds-katachiz.bin' : './ds-katachi.bin').then(f => f.arrayBuffer()),file('./ds-kao.json').then(f => f.json()),file('./ds-kao.bin').then(async f => new Float32Array(await f.arrayBuffer())),new T.TextureLoader().loadAsync(big ? './ds-iro8k.jpg' : './ds-iro4k.jpg')])
map.colorSpace = T.SRGBColorSpace; map.anisotropy = r.capabilities.getMaxAnisotropy()
const faceZ = (x,y) => { const u = clamp((x-men.x0)/men.step,0,men.nx-1.001), v = clamp((y-men.y0)/men.step,0,men.nz-1.001), i = u|0, j = v|0, a = u-i, b = v-j, g = (i,j) => F[j*men.nx+i]; return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b }

// ---- 体 ----
const nV = new Uint32Array(kata,0,2)[0], nI = new Uint32Array(kata,0,2)[1], geo = new T.BufferGeometry()
const ib = new T.InterleavedBuffer(new Float32Array(kata,8,nV*6),6), i8 = new T.InterleavedBuffer(new Int8Array(kata,8,nV*24),24), u16 = new T.InterleavedBuffer(new Uint16Array(kata,8,nV*12),12)
geo.setAttribute('position',new T.InterleavedBufferAttribute(ib,3,0)); geo.setAttribute('normal',new T.InterleavedBufferAttribute(i8,3,12,true)); geo.setAttribute('aKao',new T.InterleavedBufferAttribute(i8,1,15,true)); geo.setAttribute('uv',new T.InterleavedBufferAttribute(u16,2,8,true)); geo.setAttribute('aW',new T.InterleavedBufferAttribute(i8,4,20,true))
{ // 顔の面と、それ以外 (前髪ごしに目を透かすため) に分ける
  const I = new Uint32Array(kata,8+nV*24,nI), K = new Int8Array(kata,8,nV*24), a = [], b = []
  for (let i=0; i<nI; i+=3) (K[I[i]*24+15] && K[I[i+1]*24+15] && K[I[i+2]*24+15] ? a : b).push(I[i],I[i+1],I[i+2])
  const J = new Uint32Array(nI); J.set(b); J.set(a,b.length); geo.setIndex(new T.BufferAttribute(J,1)); geo.addGroup(0,b.length,0); geo.addGroup(b.length,a.length,1)
}
const MOVE = (ARUKU ? '#define KAMI\nuniform highp sampler2D uKami; attribute vec4 aKi, aKw;\n' : '')+AGO+'uniform vec3 uOku; uniform float uTime,uKaze; uniform mat3 uHead,uLag; uniform vec2 uEar; attribute float aKao; attribute vec4 aW; varying float vKao; varying vec3 vP;\n'
const MOVED = `vec3 transformed = aW.x < .02 ? ago(position) : position; vP = position; vKao = aKao;
{
#ifndef KAMI
  float w = max(yura(1.98,2.12,position.y),yura(-1.1,-1.2,position.x)*yura(1.35,1.45,position.y))*clamp((.25-position.x)/1.7,0.,1.); /* 頭の上の毛 */
  transformed.y += w*(.05*sin(uTime*1.7)+.02*sin(uTime*3.9+position.x*2.)); transformed.x += w*.025*sin(uTime*1.3+1.);
#endif
  /* 耳: 付け根を中心に、ひれのようにあおぐ */
  float side = position.x < 0. ? -1. : 1., an = (side < 0. ? uEar.x : uEar.y)*aW.y; vec3 e = transformed-vec3(side*.95,.09,-.2); float c = cos(an*side), s = sin(an*side); e.xy = mat2(c,s,-s,c)*e.xy; float yz = an*.5; e.yz += vec2(0.,-1.)*length(e.xy)*yz*.35; transformed += (e+vec3(side*.95,.09,-.2)-transformed)*step(.004,aW.y);
  /* 首のかしげ。髪の先は、おくれてついてくる */
  vec3 k = vec3(0.,-1.15,.2), h = uHead*(transformed-k)+k, l = uLag*(transformed-k)+k; transformed = mix(transformed,mix(h,l,min(1.,aW.x*1.6)),max(aW.z,aW.x*.55));
#ifdef KAMI
  { float n = dot(aKw,vec4(1.)); if (n > .003) { vec4 e4 = vec4(position,1.); vec3 s3 = vec3(0.); for (int i=0; i<4; i++) if (aKw[i] > 0.) { int b = int(aKi[i]+.5)*3; s3 += aKw[i]*vec3(dot(texelFetch(uKami,ivec2(b,0),0),e4),dot(texelFetch(uKami,ivec2(b+1,0),0),e4),dot(texelFetch(uKami,ivec2(b+2,0),0),e4)); } transformed = s3+h*max(0.,1.-n); } }
#endif
  /* 風: 頭のまわりの角度で少しずつずらし、束ごとに揺らす */
  float ph = atan(position.x,position.z)*3.+position.y*1.35, g = .6+.4*sin(uTime*.31); vec3 o = normalize(vec3(position.x,0.,position.z)+1e-4), t = vec3(o.z,0.,-o.x);
  vec3 dv = aW.x*uKaze*(t*(.105*sin(uTime*1.25+ph)+.035*sin(uTime*2.7+ph*1.9))+o*(.05+.05*sin(uTime*.95+ph*.7)))*g+aW.x*uOku; dv -= o*min(0.,dot(dv,o))*.85*max(yura(-.9,-1.4,position.y),yura(.3,.6,position.z)); /* 胸や背中へ めり込む向きには ほとんど動かさない */ transformed += dv; }\n`
const ramp = new T.DataTexture(Uint8Array.from({ length:256*4 },(_,i) => i%4 === 3 ? 255 : 255*smooth(.47,.55,(i>>2)/255)),256,1); ramp.minFilter = ramp.magFilter = T.LinearFilter; ramp.needsUpdate = true
const bodyMat = extra => { const m = new T.MeshToonMaterial({ map, gradientMap:ramp, side:T.DoubleSide, ...extra })
  m.onBeforeCompile = s => { Object.assign(s.uniforms,U)
    s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\n'+MOVE).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
  if (aKao > .5) objectNormal = normalize(mix(objectNormal,normalize(vec3(position.x*.95,(position.y-.1)*.45,position.z-.35)),.88)); /* 顔の影をきれいに落とす */`).replace('#include <begin_vertex>',MOVED)
    s.fragmentShader = s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uKey; varying float vKao; varying vec3 vP;\n'+HIKARI[0]+SRGB)
      .replace('#include <lights_toon_fragment>','vec3 albedo = diffuseColor.rgb; ToonMaterial material; material.diffuseColor = vec3(1.);')
      .replace(/vec3 outgoingLight = [^;]*;/,`float lit = min(1.,reflectedLight.directDiffuse.r); vec3 V = normalize(vViewPosition); float nv = clamp(dot(normal,V),0.,1.);
  float skin = yura(.0,.06,albedo.r-albedo.b), white = (1.-skin)*yura(.45,.6,min(albedo.r,albedo.g)), hair = (1.-skin)*(1.-white)*step(albedo.r,.5);
  float ribbon = hair*yura(.17,.24,albedo.g)*yura(.75,.95,vP.x)*step(-.1,vP.y);
  /* 長い髪: 色の場所から 束の番号・横 (-1〜1)・根もとからの道のりを読む */
  vec2 px = vMapUv*8192.; float oban = floor((px.x-2400.)/21.), oo = step(0.,oban)*step(oban,17.)*step(4992.,px.y)*step(px.y,5248.), ami = step(17.5,oban)*step(oban,18.5)*step(4992.,px.y)*step(px.y,5248.), rib2 = step(18.5,oban)*step(oban,19.5)*step(4992.,px.y)*step(px.y,5248.), shita = step(3310.,px.x)*step(px.x,3440.)*step(4528.,px.y)*step(px.y,4784.);
  float yo = clamp((fract((px.x-2400.)/21.)*21.-10.5)/7.5,-1.,1.), michi = clamp((px.y-4998.)/243.,0.,1.); ribbon = max(ribbon,rib2); float kami = hair*(1.-ribbon);
  albedo = mix(albedo,albedo*vec3(1.16,1.18,.84)+vec3(.006,.012,.002),kami*(1.-oo)*(1.-ami)*(1.-shita)); /* 三面図の 少し灰みのある青へ */
  { float erik = step(vP.y,-1.45)*step(.55,vP.z)*step(abs(vP.x),1.)*step(albedo.b,.24)*(1.-skin); albedo *= mix(vec3(1.),vec3(.95,.86,.80),erik); hair *= 1.-erik; } /* えりのリボンは 服と同じ紺 */
  albedo *= 1.-.30*shita;   albedo = mix(albedo,mix(albedo*S(1.03,1.02,1.),S(1.,.945,.925),.35),skin);
  vec3 sh = mix(S(.74,.72,.93),S(.99,.845,.84),skin); sh = mix(sh,S(.80,.83,.965),white);
  vec3 outgoingLight = albedo*mix(sh,vec3(1.),lit);
  outgoingLight += skin*S(1.,.5,.42)*yura(.58,.9,1.-nv)*.10;
  /* 髪のツヤ: 光の輪 */
  vec3 up = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), tn = normalize(up-normal*dot(up,normal)+1e-4), H = normalize(uKey*vec3(.35,1.,1.)+V*1.2);
  float th = dot(tn,H), str = dot(texture2D(map,vMapUv,-1.).rgb,vec3(.4,.5,.1)); th += (str-.09)*.28;
  float band = yura(.10,.03,abs(th-.02)), fine = yura(.035,.01,abs(th-.17));
  outgoingLight = mix(outgoingLight,albedo*2.1+S(.18,.26,.5),hair*(1.-ribbon)*yura(-1.7,-.9,vP.y)*(band*.30+fine*.12)*yura(.2,.65,nv)*mix(.25,1.,lit));
  outgoingLight += hair*S(.35,.5,1.)*pow(1.-nv,3.)*mix(.25,.6,lit);
  { /* 束ごとの光と影: 流れの向きを面の傾きから読み、波の山に光を乗せる */
    float tH = dot(tn,H)-.05, suji = sin(yo*9.+oban*2.3)*.5+sin(yo*17.+oban*5.1)*.3;
    float hikari = yura(.20,.06,abs(tH+suji*.05))*yura(.35,.75,nv)*yura(.95,.55,abs(yo)), fuchi = yura(.45,1.,abs(yo))*.30+yura(.25,.75,suji)*.10;
    outgoingLight *= 1.-oo*fuchi*(1.-.4*michi); outgoingLight = mix(outgoingLight,albedo*1.55+S(.30,.40,.62)*.55,oo*hikari*mix(.22,.62,lit)); outgoingLight *= 1.-ami*yura(.8,.2,nv)*.55; }
  float gem = yura(.24,.2,length(vP.xy-vec2(.02,-1.75)))*step(.5,vP.z)*(1.-skin); outgoingLight += gem*vec3(1.)*pow(max(0.,dot(normal,normalize(uKey+V))),60.)*.9;`+HIKARI[1]) }
  m.customProgramCacheKey = () => 'body'; return m }
const body = new T.Mesh(geo,[bodyMat({ stencilWrite:true, stencilRef:1, stencilZPass:T.ReplaceStencilOp }),bodyMat({ stencilWrite:true, stencilRef:0, stencilZPass:T.ReplaceStencilOp })]); body.castShadow = body.receiveShadow = true;
body.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking:T.RGBADepthPacking, side:T.DoubleSide }); body.customDepthMaterial.onBeforeCompile = m => { Object.assign(m.uniforms,U); m.vertexShader = m.vertexShader.replace('#include <common>','#include <common>\n'+MOVE).replace('#include <begin_vertex>',MOVED) }; body.frustumCulled = false; atama.add(body)
const ink = new T.ShaderMaterial({ side:T.BackSide, uniforms:{ ...U, map:{value:map} }, vertexShader:MOVE+`uniform vec2 uPx; uniform float uFutosa; varying vec2 vUv; void main() { ${MOVED} vUv = uv; vec4 c = projectionMatrix*modelViewMatrix*vec4(transformed,1.); vec2 e = (projectionMatrix*vec4(normalMatrix*normal,0.)).xy; c.xy += e/(length(e)+1e-5)*uPx*uFutosa*c.w; c.z += .0004*c.w; gl_Position = c; }`,
  fragmentShader:`uniform sampler2D map; varying vec2 vUv; varying float vKao; varying vec3 vP;\n${SRGB}void main() { vec3 c = texture2D(map,vUv).rgb; float s = step(c.b,c.r); gl_FragColor = vec4(mix(c*c*S(.55,.55,.8)+S(.03,.03,.12),c*S(.80,.52,.52),s),1.);\n#include <colorspace_fragment>\n}` })
if (q.get('sen') !== '0') { const m = new T.Mesh(geo,[ink,ink]); m.frustumCulled = false; atama.add(m) }

let amiH = null; const amiAtama = v => { if (v && !amiH) { const m = new T.ShaderMaterial({ wireframe:true, transparent:true, uniforms:U, vertexShader:MOVE+`void main() { ${MOVED} gl_Position = projectionMatrix*modelViewMatrix*vec4(transformed,1.); gl_Position.z -= .0004*gl_Position.w; }`, fragmentShader:`uniform vec4 uAmi;\nvoid main() { if (gl_FragCoord.x < uAmi.y) discard; gl_FragColor = vec4(.02,.06,.30,uAmi.z*.8);\n#include <colorspace_fragment>\n}` }); amiH = new T.Mesh(geo,[m,m]); amiH.frustumCulled = false; amiH.renderOrder = 3; atama.add(amiH) } if (amiH) amiH.visible = v }

// ---- 首から下 ----
let ugo = null, hai = null
if (ZEN) {
  const { WARI, taiSozai, shippo, yomuKarada } = await import('./ds-karada.js'), [buf,tm] = await Promise.all([file(KARUI ? './ds-karadak.bin' : './ds-karada.bin').then(f => f.arrayBuffer()),new T.TextureLoader().loadAsync('./ds-karada4k.jpg')]); tm.colorSpace = T.SRGBColorSpace; tm.anisotropy = r.capabilities.getMaxAnisotropy()
  const tai = new T.Group(); tai.scale.setScalar(1/WARI); tai.position.set(0,-.81,.304); scene.add(tai); const M = taiSozai({ U, ramp, SRGB, HIKARI })
  if (ARUKU) { const [{ ugoku },data,honeBuf,kamiD,kamiB] = await Promise.all([import('./ds-ugoki.js'),file('./ds-hone.json').then(f => f.json()),file(KARUI ? './ds-karadahonek.bin' : './ds-karadahone.bin').then(f => f.arrayBuffer()),file('./ds-kamihone.json').then(f => f.json()),file(KARUI ? './ds-kamihonek.bin' : './ds-kamihonez.bin').then(f => f.arrayBuffer())]); { const i = new T.InterleavedBuffer(new Uint8Array(kamiB),8); geo.setAttribute('aKi',new T.InterleavedBufferAttribute(i,4,0)); geo.setAttribute('aKw',new T.InterleavedBufferAttribute(i,4,4,true)) } ugo = ugoku({ data, honeBuf, taiG:yomuKarada(buf), oG:shippo(), tai, M, tm, atama, U, kQ, kE, kamiD, sen:q.get('sen') !== '0' }) } else
  for (const [g,m,s] of [[yomuKarada(buf),tm,false],[shippo(),null,true]]) { const a = new T.Mesh(g,M.toon(m,s)); a.castShadow = a.receiveShadow = true; a.customDepthMaterial = M.kage(s); a.frustumCulled = false; tai.add(a); if (q.get('sen') !== '0') { const b = new T.Mesh(g,M.sen(m,s)); b.frustumCulled = false; tai.add(b) } }
}

// ---- 目 (横 X = -1 目がしら … 1 目じり)。左右は同じ絵を反転 ----
const EX = .5015, HW = .2375
const UP = curve([[-1.3,-.02],[-1,.022],[-.88,.066],[-.55,.112],[-.1,.134],[.3,.13],[.65,.1],[.88,.052],[1,.012],[1.3,-.02]]), LOW = curve([[-1.3,.02],[-1,.012],[-.86,-.052],[-.5,-.108],[0,-.126],[.4,-.12],[.75,-.08],[1,.004],[1.3,.01]])
const SHUT = curve([[-1.3,-.03],[-1,-.035],[-.6,-.082],[0,-.108],[.5,-.096],[1,-.03],[1.3,0]]), HAPPY = curve([[-1.3,-.09],[-1,-.06],[-.5,.028],[0,.06],[.5,.034],[1,-.05],[1.3,-.09]])
const lid = (() => { const n = 256, a = new Float32Array(n*4); for (let i=0; i<n; i++) { const X = Math.min(1.3,-1.3+3*i/(n-1)); a.set([UP(X),LOW(X),SHUT(X),HAPPY(X)],i*4) } const h = Uint16Array.from(a,T.DataUtils.toHalfFloat), t = new T.DataTexture(h,n,1,T.RGBAFormat,T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t })()
// 横から見た目: 奥行き d (前のはし = 0) で形を決め、カメラが横へ回るほど、こちらへ変える
const YW = .30, YUP = curve([[-.05,-.03],[0,.085],[.06,.115],[.2,.137],[.4,.135],[.6,.112],[.8,.07],[.93,.03],[1,.005],[1.2,-.04]]), YLOW = curve([[-.05,.03],[0,-.07],[.06,-.10],[.2,-.128],[.4,-.130],[.6,-.108],[.8,-.066],[.93,-.022],[1,.005],[1.2,.04]])
const YOKO = Object.fromEntries([-1,1].map(side => { const n = 256, z0 = faceZ(side*(EX-HW),0), a = new Float32Array(n*4), dep = X => z0-faceZ(side*(EX+X*HW),0); let end = 1.6; for (let i=0; i<n; i++) { const X = -1.3+3*i/(n-1), d = dep(X), q = clamp(X < -1 ? (X+1)*2 : d/YW,-.05,1.2); a.set([YUP(q),YLOW(q),d,0],i*4); if (X > 0 && d >= YW && end === 1.6) end = X }
  const t = new T.DataTexture(Uint16Array.from(a,T.DataUtils.toHalfFloat),n,1,T.RGBAFormat,T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; const get = k => X => { const f = clamp((X+1.3)/3,0,1)*(n-1), i = Math.min(n-2,f|0); return mix(a[i*4+k],a[i*4+4+k],f-i) }; return [side,{ t, up:get(0), low:get(1), end }] }))
const top = (X,o) => mix(mix(SHUT(Math.min(X,1.3)),HAPPY(Math.min(X,1.3)),o.happy),mix(UP(Math.min(X,1.3)),YOKO[o.side].up(X),o.yoko),o.open)
const grid = (nu,nv,fn) => { const p = [], e = [], I = []; for (let j=0; j<=nv; j++) for (let i=0; i<=nu; i++) { const [x,y,l,a,b,ox = 0] = fn(i/nu,j/nv); p.push(x+ox,y,faceZ(x,y)+l); e.push(a,b) } for (let j=0; j<nv; j++) for (let i=0; i<nu; i++) { const a = j*(nu+1)+i; I.push(a,a+1,a+nu+2,a,a+nu+2,a+nu+1) } const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('aE',new T.Float32BufferAttribute(e,2)); g.setIndex(I); return g }
const YU = new T.Vector3(), yv = new T.Vector3(), ym = { yaw:0, pitch:0, gx:0, gy:0, bl:1 } // 目の光のゆれ (横・縦・大きさ)
const yureru = (dt,o) => { const n = Math.max(1,Math.ceil(dt*120)), h = dt/n; yv.x -= (o.yaw-ym.yaw)*.42+(o.gx-ym.gx)*5; yv.y += (o.pitch-ym.pitch)*.42-(o.gy-ym.gy)*5+(o.bl-ym.bl)*.16; yv.z += (o.bl-ym.bl)*1.9; Object.assign(ym,o); for (let i=0; i<n; i++) for (const [k,w,z] of [['x',14,.22],['y',15,.22],['z',17,.20]]) { yv[k] += (-YU[k]*w*w-2*z*w*yv[k])*h; YU[k] += yv[k]*h } YU.x = clamp(YU.x,-.022,.022); YU.y = clamp(YU.y,-.022,.022); YU.z = clamp(YU.z,-.35,.35) }
const EYE = { vertexShader:'attribute vec2 aE; varying vec2 vE; varying vec3 vH; void main() { vE = aE; vH = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`uniform sampler2D uLid,uLid2; uniform float uYoko,uOpen,uHappy,uSide,uTime,uAlpha,uLow,uIris; uniform vec4 uHi; uniform vec3 uYure; uniform vec2 uGaze; uniform vec3 uCam; varying vec2 vE; varying vec3 vH;\n${SRGB}
float rnd(float n) { return fract(sin(n*91.7)*43758.5453); }
float wave1(float x) { float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(rnd(i),rnd(i+1.),f); }
float spot(vec2 p, vec2 r, float aa) { float k = aa/min(r.x,r.y); return 1.-yura(1.-k,1.+k,length(p/r)); }
float hoshi(vec2 p, float r) { p = abs(p)/r; return 1.-yura(.86,1.14,sqrt(p.x)+sqrt(p.y)); } /* 十字の光 */
float tubu(vec2 p, float ooi, float t) { vec2 i = floor(p), f = fract(p)-.5; float n = i.x*17.3+i.y*41.7, r = rnd(n); vec2 o = (vec2(rnd(n+3.1),rnd(n+7.7))-.5)*.5; float k = (.10+.20*rnd(n+1.9))*(.62+.38*sin(t*(1.6+3.*rnd(n+5.3))+r*40.)); return step(r,ooi)*(1.-yura(.72,1.12,length(f-o)/k)); }
void main() {
  float lx = (vE.x/${HW}+1.3)/3.; vec4 L = texture2D(uLid,vec2(lx,.5)), Y = texture2D(uLid2,vec2(lx,.5)); L.xy = mix(L.xy,Y.xy,uYoko); float t = mix(mix(L.z,L.w,uHappy),L.x,uOpen), y = vE.y;
  float eX = vE.x/${HW}, low = mix(t,min(L.y+uLow*.055*max(0.,1.-.6*eX*eX),t),yura(0.,.2,uOpen)), mk = min(min(t-y,y-low),min(vE.x+${HW},mix(${HW},.36,uYoko)-vE.x)), am = max(fwidth(vE.y),min(fwidth(mk),.02))*.8, mask = yura(-am,am,mk);
  vec3 V = normalize(uCam-vH), n = normalize(vec3(uSide*.3,0.,1.)), tx = normalize(vec3(n.z,0.,-n.x)); vec2 push = -vec2(dot(V,tx),V.y)/max(.35,dot(V,n))*(1.-uYoko);
  /* 絵は左右反転 (vE)。光だけは画面から見て同じ側 */
  vec2 w = vec2(mix(vE.x,(Y.z-.082)*(.148/.088),uYoko)*uSide,vE.y), c0 = vec2(-.037*uSide*(1.-uYoko),.012*(1.-uYoko)), g0 = uGaze+c0+push*.03, q = (w-g0)/(vec2(.148,.162)*uIris), k = w-c0-uGaze*.7;
  float aa = max(min(fwidth(w.x),.02),fwidth(w.y))*.8; if (mask < .01) discard;
  float rr = length(q), a = atan(q.y,q.x*uSide), h = q.y, ai = aa/.148;
  vec3 c = mix(S(.70,.75,.92),S(.985,.99,1.),yura(.0,.085,t-y)); c = mix(c,S(.93,.80,.86),yura(.185,.2375,abs(vE.x))*.45*(1.-uYoko)); c = mix(c,S(.74,.38,.42),yura(.20,.30,Y.z)*.75*uYoko);
  /* 虹彩: 上は深い藍、下は明るい水色 */
  vec3 i1 = mix(S(.66,.88,1.),S(.35,.58,.97),yura(-1.,-.45,h)); i1 = mix(i1,S(.21,.34,.83),yura(-.55,.05,h)); i1 = mix(i1,S(.12,.15,.55),yura(-.02,.75,h));
  float ray = wave1(a*12.+7.)*.6+wave1(a*29.)*.4;
  i1 *= 1.+(ray-.5)*.6*yura(.34,.55,rr)*(1.-yura(.8,.96,rr)); i1 += S(.5,.72,1.)*.34*yura(.62,.95,ray)*yura(.4,.6,rr)*(1.-yura(.74,.92,rr))*yura(.45,-.5,h);
  vec2 g = (q-vec2(0.,-.70)-push*.10)/vec2(.60,.34); i1 += S(.72,.93,1.)*.62*exp(-dot(g,g)*1.5);
  vec2 qi = q-push*.09; float ri = length(qi); i1 = mix(i1,i1*.62,(1.-yura(.012,.012+ai*1.3,abs(ri-.60)))*yura(.5,-.1,abs(h+.05))*.6);
  i1 = mix(i1,S(.09,.10,.36),yura(.84,.99,rr)*.9);
  vec2 pq = (q-vec2(0.,.03)-push*.06)/vec2(.235,.27); float pu = 1.-yura(1.-ai*4.,1.+ai*4.,length(pq)); i1 = mix(i1,mix(S(.17,.22,.62),S(.055,.06,.25),yura(-.8,.3,pq.y)),pu);
  i1 *= mix(.45,1.,yura(.008,.085,t-y)); { float g_ = yura(-.95,.45,h); vec3 n1 = mix(S(.40,.50,.74),S(.15,.18,.42),g_); n1 = mix(n1,S(.10,.11,.28),(1.-yura(.90,1.10,length(pq)*1.18))*.75); n1 = mix(n1,S(.09,.10,.28),yura(.84,.99,rr)*.8)*mix(.6,1.,yura(.0,.10,t-y)); i1 = mix(i1,n1,uHi.w); c *= 1.-.05*uHi.w; } /* 光のない目: のっぺりした濃淡だけ */
  c = mix(c,i1,1.-yura(1.-ai*1.4,1.+ai*1.4,rr));
  float kira = uHi.y, uru = uHi.z, kie = uHi.w, up = yura(.25,.6,uOpen)*(1.-kie), hw = uHi.x*(1.+uYure.z);
  /* ふだんより光が増える・消える。ゆれは 大きい光と小さい光で 向きと量を変える */
  vec2 y1 = uYure.xy+uru*.0035*vec2(sin(uTime*17.),sin(uTime*21.+1.)), y2 = -uYure.xy*.7+uru*.0050*vec2(sin(uTime*19.+2.),sin(uTime*15.));
  c = mix(c,vec3(1.3),spot(k-y1-vec2(-.012,.074-.010*(hw-1.)),vec2(.025,.029)*hw,aa)*up); c = mix(c,vec3(1.2),spot(k-y1-vec2(.006+.012*(hw-1.),.031-.016*(hw-1.)),vec2(.0085,.0095)*mix(1.,hw,.6),aa)*up);
  c = mix(c,S(.86,.96,1.)*1.1,spot(k-y2-vec2(.075,-.052),vec2(.0135,.0165)*(hw+uru*.5),aa)*up*.9); c = mix(c,S(.75,.92,1.),spot(k-y2-vec2(-.066,-.066),vec2(.019,.010)*(1.+uru*.6),aa*2.)*up*.55);
  if (uru > .01) { c = mix(c,S(.90,.97,1.)*1.1,spot(k-y2*1.4-vec2(-.030,-.085),vec2(.034,.017),aa*2.)*up*uru*.8); float nam = .034+.006*sin(vE.x*38.+uTime*2.2), nk = yura(1.02,.70,abs(eX))*uru*up; c = mix(c,S(.80,.93,1.)*1.08,nk*(1.-yura(nam-am,nam+am,y-low))*.62); c = mix(c,vec3(1.25),nk*yura(.0075+am,.0035,abs(y-low-nam))*.95); } /* 下まぶたに たまる涙 */
  if (kira > .01) { float naka = 1.-yura(.84,.93,rr), chika = yura(.55,-.35,h)*.75+.25; i1 = c; c = mix(c,c*1.18+S(.35,.62,.98)*.22*yura(.4,-.8,h),naka*kira);
    c = mix(c,S(.72,.94,1.)*1.12,tubu(q*4.6+vec2(3.3,1.7),.62,uTime)*naka*chika*kira*up); c = mix(c,S(1.,.86,.97)*1.12,tubu(q*7.5+vec2(9.1,4.2),.42,uTime+3.)*naka*chika*kira*up);
    float ka = a/6.2832*15., ki = floor(ka), kr = rnd(ki+23.), br = length(vec2((fract(ka)-.5)*.419*rr,rr-.93))/(.030+.055*kr); c = mix(c,vec3(1.2),step(kr,.72)*yura(1.12,.80,br)*kira*up*yura(.75,.35,h)); /* ふちの玉の光 */
    float ch = .82+.18*sin(uTime*4.2); c = mix(c,vec3(1.35),hoshi(k-y1*.5-vec2(.030,-.006),.062*ch*kira+.001)*up); c = mix(c,vec3(1.3),hoshi(k-y2-vec2(-.058,-.030),.030*(1.7-ch)*kira+.001)*up*.95); }
  gl_FragColor = vec4(c,mask*uAlpha);
  #include <colorspace_fragment>
}` }
const DARK = [.022,.012,.035], WARM = [.13,.028,.04], THIN = [.62,.27,.27]
class Lash {
  constructor(side) { this.side = side; this.g = new T.BufferGeometry(); this.build({ open:1, happy:0, yoko:0 },true) }
  put([ex,ey,l,c]) { const x = this.side*(EX+ex); this.p.push(x+this.side*l*.9*this.yoko,ey,faceZ(x,ey)+l); this.c.push(...c); return this.p.length/3-1 }
  band(n,fn) { let z; for (let i=0; i<=n; i++) { const [a,b] = fn(i/n), v = [this.put(a),this.put(b)]; if (z) this.i.push(z[0],v[0],v[1],z[0],v[1],z[1]); z = v } }
  hair(ex,ey,deg,len,wide,l,c) { const a = deg*Math.PI/180, dx = Math.cos(a), dy = Math.sin(a); this.band(6,t => { const b = t*t*len*.24, cx = ex+dx*len*t-dy*b, cy = ey+dy*len*t+dx*b, w = wide*(1-t)**.85/2; return [[cx+dy*w,cy-dx*w,l+t*.02,c],[cx-dy*w,cy+dx*w,l+t*.02,c]] }) }
  build(o,first) {
    this.p = []; this.c = []; this.i = []; this.yoko = o.yoko; const Yo = YOKO[this.side], w_ = o.yoko*o.open, oo = { ...o, side:this.side }, W = X => mix(X,-1+Math.max(0,X+1)*(Yo.end+1)/2,w_)*HW, k = mix(.72,1,o.open)*(1+.22*w_), tp = X => top(W(X)/HW,oo), low = X => mix(LOW(X),Yo.low(W(X)/HW),w_)+(o.low ?? 0)*.055*Math.max(0,1-.6*X*X), TH = curve([[-1.06,.003],[-.85,.016],[-.4,.034],[.1,.044],[.55,.048],[.88,.042],[1.05,.024],[1.1,.016]])
    this.band(52,t => { const X = -1.06+2.14*t, y = tp(X), m = smooth(.62,1.02,Math.abs(X-.04)), c = DARK.map((d,i) => mix(d,WARM[i],m)); return [[W(X),y-.005,.007,c],[W(X),y+TH(X)*k,.016+.006*smooth(.2,1,X),c]] })
    const drop = (1-o.open)*(1-o.happy)*38, e = X => [W(X),tp(X)+TH(X)*.5*k]
    for (const [X,d,l,w] of [[1.02,mix(10,20,w_),mix(.092,.06,w_),mix(.034,.036,w_)],[.9,mix(25,34,w_),mix(.066,.06,w_),.036],[.74,mix(40,48,w_),mix(.044,.05,w_),.03]]) this.hair(...e(X),d-drop,l,w,.018,DARK); for (const [X,d,l] of [[-.8,150,.05],[-.55,112,.045]]) this.hair(...e(X),d-drop,l*w_+1e-4,.022*w_,.02,DARK)
    const gap = X => tp(X)+TH(X)*k+.034+.008*X
    if (o.open > .3) this.band(28,t => { const X = -.72+1.62*t, w = .0042*Math.sin(Math.PI*clamp(t*.96+.02))**.6*smooth(.3,.7,o.open); return [[W(X),gap(X)-w,.005,THIN],[W(X),gap(X)+w,.005,THIN]] }); else this.band(28,() => [[0,0,-.3,THIN],[0,0,-.3,THIN]])
    const lw = X => mix(tp(X),Math.min(low(X),tp(X)),smooth(0,.2,o.open))
    this.band(30,t => { const X = -.5+1.52*t, w = .0062*Math.sin(Math.PI*clamp(t*.86+.1))**.7*mix(.7,1.5,t*t); return [[W(X),lw(X)-w,.006,WARM],[W(X),lw(X)+w*.4,.006,WARM]] })
    for (const [X,d,l] of [[.86,-34,.032],[.62,-56,.03],[.34,-72,.02]]) this.hair(W(X),lw(X)-.002,d,l,.009,.006,WARM)
    if (first) { this.g.setAttribute('position',new T.Float32BufferAttribute(this.p,3).setUsage(T.DynamicDrawUsage)); this.g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); this.g.setIndex(this.i) } else { this.g.attributes.position.array.set(this.p); this.g.attributes.position.needsUpdate = true }
  }
}
const face = new T.Group(), ghosts = [], over = { transparent:true, depthTest:false, depthWrite:false, stencilWrite:true, stencilRef:1, stencilFunc:T.EqualStencilFunc }; atama.add(face)
const add = (g,m,o) => { const x = new T.Mesh(g,m); x.renderOrder = o; x.frustumCulled = false; face.add(x); return x }
const eyes = [-1,1].map(side => {
  const g = grid(60,28,(u,v) => { const ex = mix(-.26,.37,u), ey = mix(-.17,.19,v); return [side*(EX+ex),ey,.004,ex,ey,side*.005*smooth(.08,.26,ex)] }), lash = new Lash(side), u = { uLid:{value:lid}, uLid2:{value:YOKO[side].t}, uYoko:{value:0}, uOpen:{value:1}, uHappy:{value:0}, uLow:{value:0}, uIris:{value:1}, uHi:{value:new T.Vector4(1,0,0,0)}, uYure:{value:YU}, uSide:{value:side}, uGaze:{value:new T.Vector2()}, uTime:U.uTime, uCam:U.uCam }
  const make = (a,x) => new T.ShaderMaterial({ ...EYE, uniforms:{ ...u, uAlpha:{value:a} }, transparent:true, side:T.DoubleSide, depthWrite:false, ...x })
  const by = curve([[.25,.405],[.36,.432],[.52,.446],[.68,.41],[.80,.335]]), mayu = (bY,bT,bC) => { const p = brow.attributes.position; for (let j=0; j<2; j++) for (let i=0; i<=28; i++) { const t = i/28, x = mix(.25,.80,t), y = by(x)+bY+bT*(x-.50)+bC*Math.sin(Math.PI*t)+(j-.5)*2*.0165*(1-t**2.2*.8)*smooth(-.05,.16,t); p.setXYZ(j*29+i,side*x,y,faceZ(side*x,y)+.024) } p.needsUpdate = true }, brow = grid(28,1,(t,v) => { const x = mix(.25,.80,t), w = .0165*(1-t**2.2*.8)*smooth(-.05,.16,t); return [side*x,by(x)+(v-.5)*2*w,.024,0,0] })
  const lm = new T.MeshBasicMaterial({ vertexColors:true, side:T.DoubleSide }), bm = new T.MeshBasicMaterial({ color:0x2c3a96, side:T.DoubleSide })
  add(g,make(1),1); add(lash.g,lm,2); add(brow,bm,2)
  const g1 = make(.3,over), g2 = new T.MeshBasicMaterial({ vertexColors:true, side:T.DoubleSide, ...over }), g3 = new T.MeshBasicMaterial({ color:0x18215f, side:T.DoubleSide, ...over })
  add(g,g1,6); add(lash.g,g2,7); add(brow,g3,7); ghosts.push([k => g1.uniforms.uAlpha.value = k,.26],[k => g2.opacity = k,.34],[k => g3.opacity = k,.62])
  return { side, u, lash, mayu, open:1, happy:0, yoko:0, low:0, bs:0 }
})
const mouthU = { uSmile:{value:1}, uKuchi:{value:new T.Vector4(1,0,0,.8)}, uHa:{value:0}, uAgo:U.uAgo, uCam:U.uCam } // uKuchi = 幅・上のふくらみ・下の深さ・下の丸さ
add(grid(56,40,(u,v) => { const x = mix(-.33,.33,u)+.01, y = mix(-.92,-.48,v); return [x,y,.004,x-.01,y+.606] }),new T.ShaderMaterial({ uniforms:mouthU, transparent:true, depthWrite:false, vertexShader:AGO+'attribute vec2 aE; varying vec2 vE; varying vec3 vH; void main() { vec3 p = ago(position); vE = vec2(aE.x,aE.y+p.y-position.y); vH = p; p.z += .006*uAgo; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }',
  fragmentShader:`uniform float uSmile,uHa,uAgo; uniform vec4 uKuchi; uniform vec3 uCam; varying vec2 vE; varying vec3 vH;\n${SRGB}
float kyu(float x) { return max(0.,1.-x*x); }
float naka(float x) { return uSmile*(.036*x*x-.010)+.022*uAgo; }
float ue(float x) { return naka(x)+uKuchi.y*pow(kyu(x),mix(.52,.75,yura(.09,.15,.178*uKuchi.x))); }
float shita(float x) { return naka(x)-uKuchi.z*pow(kyu(x),uKuchi.w); }
void main() { float W = .178*uKuchi.x, x = vE.x/W, ax = abs(x), xc = clamp(x,-1.,1.), aa = fwidth(vE.y)+fwidth(vE.x)*.5, y = vE.y, hh = max(.001,uKuchi.y+uKuchi.z), hs = yura(.008,.035,hh), hiro = yura(.09,.15,W);
  float yu = ue(xc), yl = shita(xc), d = .02, su = (ue(min(1.,xc+d))-ue(max(-1.,xc-d)))/(2.*d*W), sl = (shita(min(1.,xc+d))-shita(max(-1.,xc-d)))/(2.*d*W); float du = (yu-y)/sqrt(1.+su*su), dl = (y-yl)/sqrt(1.+sl*sl), haji = yura(1.03,.96,ax);
  /* 線: 口角が濃く、上は細く、下の真ん中は消える */
  float w = mix(.0050+.0030*yura(.5,.98,ax)-.0015*exp(-x*x*9.),.0036+.0042*yura(.55,1.,ax),hs), w2 = .0026+.0040*yura(.35,.95,ax)*hiro; w = mix(w,.0040,(1.-hiro)*hs);
  float line = (1.-yura(w-aa*.6,w+aa*.6,abs(du-.004*exp(-x*x*26.)*(1.-hs))))*haji, line2 = (1.-yura(w2-aa*.6,w2+aa*.6,abs(dl)))*haji*hs*mix(.18,1.,yura(.12,.70,ax)); line = max(line,line2);
  float lip = exp(-ni((y-yl+.030)/.017))*(1.-yura(.1,.62,ax))*mix(.34,.20,hs), shine = exp(-ni((y-yl+.026)/.006)-ni((x+.05)/.13))*.55;
  vec3 c = mix(S(.95,.60,.62),vec3(1.),shine/(shine+lip+.01)); float al = max(lip,shine);
  /* 口の中: 口角の奥だけ暗く、大半は舌。上の歯は 1 枚の白い帯 + 片側に小さな八重歯。見る向きで 少しずれる */
  float inn = yura(-aa*.6,aa*.6,min(du,dl))*step(ax,1.)*hs; vec3 V = normalize(uCam-vH); vec2 p = vec2(vE.x,y)+vec2(V.x,V.y)*.035/max(.45,V.z);
  vec3 m = mix(S(.84,.47,.47),S(.60,.25,.27),yura(-.55,.15,(p.y-ue(0.))/hh)); m = mix(m,S(.44,.15,.18),yura(.62,.98,ax)*.9*hiro);
  vec2 bero = (p-vec2(.0,shita(0.)+hh*.16))/vec2(W*.82,hh*.50); float br = length(bero); m = mix(m,mix(S(.965,.64,.62),S(.925,.56,.55),yura(.45,1.,br)),(1.-yura(.97-aa*6.,.97+aa*6.,br))*yura(.04,.08,hh));
  float th = (.012+.115*hh)*pow(max(0.,1.-pow(ax,5.)),.6)+.016*yura(.10,.25,hh)*max(0.,1.-abs(x-.68)/.075), hy = yu-(y+V.y*.012)-th;
  float ha = uHa*(1.-yura(-aa*.6,aa*.6,hy))*yura(.98,.90,ax); m = mix(m*(1.-.16*uHa*exp(-max(hy,0.)/.010)),mix(S(1.,.985,.98),S(.93,.90,.93),yura(.6,1.,ax)),ha);
  c = mix(c,m,inn); al = max(al,inn); c = mix(c,mix(S(.60,.22,.27),S(.42,.14,.17),hs),line); al = max(al,line); if (al < .01) discard; gl_FragColor = vec4(c,al);\n#include <colorspace_fragment>\n}` }),1)
const hohoU = { uHoho:{value:0} }; for (const side of [-1,1]) add(grid(12,8,(u,v) => { const x = mix(-.24,.24,u), y = mix(-.13,.13,v); return [side*(.53+x),-.325+y,.003,side*x,y] }),new T.ShaderMaterial({ uniforms:hohoU, transparent:true, depthWrite:false, side:T.DoubleSide, vertexShader:'attribute vec2 aE; varying vec2 vE; void main() { vE = aE; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`uniform float uHoho; varying vec2 vE;\n${SRGB}void main() { float f = exp(-ni(vE.x/.125)-ni(vE.y/.062))*.42*uHoho, X = vE.x+vE.y*-.42, i = floor(X/.038+.5), s = (1.-yura(.0030,.0062,abs(X-i*.038)))*step(abs(i),1.5)*yura(.040,.026,abs(vE.y))*.55*yura(.45,1.,uHoho); if (max(f,s) < .01) discard; gl_FragColor = vec4(mix(S(1.,.47,.50),S(.90,.32,.38),s),max(f,s));\n#include <colorspace_fragment>\n}` }),1)
add(grid(8,8,(u,v) => { const x = mix(-.05,.05,u)+.012, y = mix(-.41,-.29,v); return [x,y,.004,x-.012,y+.352] }),new T.ShaderMaterial({ transparent:true, depthWrite:false, vertexShader:'attribute vec2 aE; varying vec2 vE; void main() { vE = aE; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`varying vec2 vE;\n${SRGB}void main() { float d = exp(-ni((vE.x-.004)/.0045)-ni(vE.y/.016))*.75, h = exp(-ni((vE.x+.014)/.007)-ni((vE.y-.020)/.011))*.7; if (max(d,h) < .01) discard; gl_FragColor = vec4(d > h ? S(.80,.45,.45) : vec3(1.),max(d,h));\n#include <colorspace_fragment>\n}` }),1)

// ---- 光・カメラ ----
const key = new T.DirectionalLight(0xffffff,Math.PI); key.castShadow = true; key.shadow.mapSize.setScalar(+(q.get('kage') || (ARUKU ? 2048 : 4096))); key.shadow.normalBias = .012; key.shadow.bias = -.0006; key.shadow.radius = 2; Object.assign(key.shadow.camera,{ left:-2.7, right:2.7, top:2.9, bottom:-2.9, near:1, far:16 }); scene.add(key,key.target)
const ctl = new OrbitControls(cam,canvas); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 3.2; ctl.maxDistance = 22; ctl.minPolarAngle = .7; ctl.maxPolarAngle = 2.1; if (ZEN) { ctl.maxDistance = 90; ctl.enablePan = true }
const VIEW = { kao:[0,2,0,-.05,2.5], naname:[38,3,0,-.05,2.7], yoko:[90,1,0,-.05,3.1], ushiro:[180,5,0,.1,5.3], zentai:ZEN ? [-22,3,0,-8.6,25] : [-18,4,0,.08,5.5], ue:[-22,3,0,-2.6,9.5], mae:[0,3,0,-8.6,25], waki:[90,3,0,-8.6,25], usiro:[180,3,0,-8.6,25], ashi:[60,6,0,-16.4,10] }
const place = ([a,p,x,y,size]) => { const wide = innerWidth/innerHeight, d = Math.max(size,size/wide*(size < 4 ? .8 : .5))/2/Math.tan(cam.fov*Math.PI/360), A = a*Math.PI/180, P = p*Math.PI/180, z = size < 4 ? .55 : 0; return { t:new T.Vector3(x,y,z), p:new T.Vector3(x+Math.sin(A)*Math.cos(P)*d,y+Math.sin(P)*d,z+Math.cos(A)*Math.cos(P)*d) } }
let go = null
const jump = v => { const o = place(v); ctl.target.copy(o.t); cam.position.copy(o.p); cam.lookAt(o.t) }
let karui = false /* 重い機械では細かさを下げる */, dan = 0, danT = 3
const fit = () => { r.setPixelRatio(Math.min(devicePixelRatio,karui ? 1 : 2)); r.setSize(innerWidth,innerHeight,false); cam.aspect = innerWidth/innerHeight; cam.updateProjectionMatrix(); U.uPx.value.set(2/innerWidth,2/innerHeight) }
addEventListener('resize',fit); fit(); jump(VIEW.zentai)
const YUKA = -.81-.893/.047188; if (ugo && false) { /* 海辺はムービー専用。触るページでは読みこまない */ const { haikei } = await import('./ds-haikei.js'); hai = haikei({ scene, r, cam, U, yuka:YUKA, WARI:.047188 }) } const haiNi = n => { if (!hai) return; hai.set(n); ugo.umi = hai.mode !== 'nashi'; for (const b of document.querySelectorAll('[data-k]')) b.ariaPressed = b.dataset.k === hai.mode }
const eyeCam = new T.Vector3(), KAO = hyojo(), pose = (K,bl = 1,gx = 0,gy = 0) => { face.updateMatrixWorld(); cam.updateMatrixWorld(); face.worldToLocal(eyeCam.copy(cam.position)); eyes.forEach((e,i) => { const yoko = +(q.get('yoko') ?? .6)*smooth(24,80,Math.atan2(eyeCam.x*e.side-EX,eyeCam.z-.9)*180/Math.PI); e.u.uYoko.value = yoko; const open = Math.max(.001,(i ? K.oR : K.oL)*bl), happy = clamp(i ? K.hR : K.hL), low = clamp(K.low,0,1), bs = K.bY*3+K.bT+K.bC*7; e.u.uOpen.value = open; e.u.uHappy.value = happy; e.u.uLow.value = low; e.u.uIris.value = K.iris; e.u.uHi.value.set(Math.max(.2,K.hi),clamp(K.kira),clamp(K.uru),clamp(K.kie)); e.u.uGaze.value.set(gx+K.gx,gy+K.gy); if (Math.abs(e.open-open) > .002 || Math.abs(e.happy-happy) > .002 || Math.abs(e.yoko-yoko) > .004 || Math.abs(e.low-low) > .004) { e.lash.build({ open, happy, yoko, low }); Object.assign(e,{ open, happy, yoko, low }) } if (Math.abs(bs-e.bs) > .0004) { e.mayu(K.bY,K.bT,K.bC); e.bs = bs } }); mouthU.uSmile.value = K.sm; U.uAgo.value = clamp(K.dn/.27,0,1); mouthU.uHa.value = smooth(.05,.5,K.ha); mouthU.uKuchi.value.set(K.wd*(1+.28*(1-U.uAgo.value)*smooth(45,80,Math.abs(Math.atan2(eyeCam.x,eyeCam.z-.9))*180/Math.PI)),K.up,K.dn,clamp(K.kd,.3,1.2)); hohoU.uHoho.value = clamp(K.hoho,0,1.1) }
const E = new T.Euler(), M4 = new T.Matrix4(), head = { yaw:0, pitch:0, roll:0 }, lag = { yaw:0, pitch:0, roll:0, vy:0, vp:0, vr:0 }, mark = { x:0, y:0, on:false }
const Q1 = new T.Quaternion(), turn = (o,m) => m.setFromMatrix4(M4.makeRotationFromQuaternion(Q1.setFromEuler(E.set(o.pitch,o.yaw,o.roll,'YXZ')).premultiply(kQ)))
const setHead = () => { turn(lag,U.uLag.value); turn(head,U.uHead.value); kE.setFromEuler(E); face.quaternion.copy(Q1); face.position.copy(KUBI).applyQuaternion(face.quaternion).negate().add(KUBI) }
const ease = (a,b,k,dt) => a+(b-a)*(1-Math.exp(-k*dt))
const live = (t,dt) => { // 何もしなくても少し動き、マウスが近くにあればそちらを見る
  let c = Math.atan2(cam.position.x-ctl.target.x,cam.position.z-ctl.target.z)-(ugo ? ugo.th : 0); c -= Math.round(c/(2*Math.PI))*2*Math.PI; const see = mark.on && Math.abs(c) < 1.2 ? 1 : 0
  head.yaw = ease(head.yaw,KAO.K.yaw+see*clamp(mark.x*.26+c*.12,-.3,.3)+.05*Math.sin(t*.43)+.02*Math.sin(t*1.07),3,dt); head.pitch = ease(head.pitch,KAO.K.pitch-see*mark.y*.11+.022*Math.sin(t*.61+1),3,dt); head.roll = ease(head.roll,KAO.K.roll+.045*Math.sin(t*.37+2)-see*mark.x*.04,2.4,dt)
  for (const [k,v] of [['yaw','vy'],['pitch','vp'],['roll','vr']]) { lag[v] += ((head[k]-lag[k])*38-lag[v]*4.2)*dt; lag[k] += lag[v]*dt }
  const yama = v => Math.exp(-v*v), pk = p => yama(((t+p)%7.3-1)/.1)+.8*yama(((t+p)%7.3-1.32)/.1); U.uEar.value.set(KAO.K.ear+.10*Math.sin(t*1.1)+.34*pk(0),KAO.K.ear+.10*Math.sin(t*1.1+.5)+.34*pk(2.9)); setHead(); return [see*clamp(mark.x*.03,-.03,.03),see*clamp(mark.y*.018,-.018,.018)] }
addEventListener('pointermove',e => { mark.x = clamp(e.clientX/innerWidth*2-1,-1,1); mark.y = clamp(1-e.clientY/innerHeight*2,-1,1); mark.on = e.pointerType === 'mouse' && !e.buttons }); document.addEventListener('pointerleave',() => { mark.on = false })
let shi = null // ムービーの仕上げ (ムービーを描く時だけ)
const draw = () => { cam.updateMatrixWorld(); face.updateMatrixWorld(); const c = face.worldToLocal(cam.position.clone()); U.uCam.value.copy(c); const f = smooth(.55,.82,c.z/c.length()); for (const [set,k] of ghosts) set(k*f)
  key.position.copy(U.uKey.value).applyQuaternion(cam.quaternion); key.position.y = Math.max(key.position.y,.35); key.position.normalize().multiplyScalar(ZEN ? 26 : 8)
  if (ZEN) { const d = cam.position.distanceTo(ctl.target), h = clamp(d*.19,2.9,13); U.uFutosa.value = mix(.8,.5,smooth(18,60,d)); key.target.position.copy(ctl.target); key.position.add(ctl.target); key.shadow.normalBias = .0045*h; if (Math.abs(key.shadow.camera.top/h-1) > .06) { Object.assign(key.shadow.camera,{ left:-h, right:h, top:h, bottom:-h, near:1, far:52 }); key.shadow.camera.updateProjectionMatrix() } }
  if (ugo) { const am = /^(ami|hanbun)$/.test(ugo.mode); amiAtama(am); U.uAmi.value.set(+am,ugo.mode === 'hanbun' ? r.domElement.width*(ugo.wari ?? .5) : 0,mix(.55,.16,smooth(4,45,cam.position.distanceTo(ctl.target))),0); hai?.koshin(ugo) }
  if (shi) { r.setRenderTarget(shi.rt); ugo.kaku(r,scene,cam); shi.kaku(cam,hai.hi,shi.o ?? {}); r.setRenderTarget(null) } else ugo ? ugo.kaku(r,scene,cam) : r.render(scene,cam) }
let hyojiT = 0, hajime = performance.now(), next = 2.5, bt = 9; let last = performance.now(), was = last, omoi = 16
const loop = () => { const now = performance.now(), dt = Math.min(.05,(now-last)/1000), t = U.uTime.value += dt; last = now
  if (go) { go.k = Math.min(1,go.k+dt/.9); const e = smooth(0,1,go.k); ctl.target.lerpVectors(go.t0,go.t,e); const a = new T.Spherical().setFromVector3(go.p0.clone().sub(go.t0)), b = new T.Spherical().setFromVector3(go.p.clone().sub(go.t)); let d = b.theta-a.theta; d -= Math.round(d/(2*Math.PI))*2*Math.PI; cam.position.setFromSpherical(new T.Spherical(mix(a.radius,b.radius,e),mix(a.phi,b.phi,e),a.theta+d*e)).add(ctl.target); if (go.k === 1) go = null }
  if (ugo) ugo.step(dt,Math.atan2(cam.position.x-ctl.target.x,cam.position.z-ctl.target.z)); if (ugo?.umi) { ctl.target.y = Math.max(ctl.target.y,YUKA+1); ctl.maxPolarAngle = Math.min(2.1,Math.acos(clamp((YUKA+.9-ctl.target.y)/cam.position.distanceTo(ctl.target),-1,1))) } else ctl.maxPolarAngle = 2.1; ctl.update(); if (t > next) { bt = 0; next = t+2.6+Math.random()*3 } bt += dt
  const blink = bt < .07 ? 1-bt/.07 : smooth(.09,.2,bt), K = KAO.step(t,dt), se = document.getElementById('serifu'); if (se && se.textContent !== KAO.moji) se.textContent = KAO.moji
  const [gx,gy] = live(t,dt); yureru(dt,{ yaw:head.yaw, pitch:head.pitch, gx:gx+K.gx, gy:gy+K.gy, bl:blink }); pose(K,blink,gx+.012*Math.sin(t*.37)+.006*Math.sin(t*1.1),gy+.006*Math.sin(t*.53)); draw(); omoi = omoi*.95+Math.min(ARUKU ? 120 : 1e4,now-was)*.05; was = now; if (ARUKU) { if (q.get('osoi')) { omoi = 99; dan = Math.max(dan,+q.get('osoi')-1) } // 遅い時は 1 段ずつ軽く: 画面の細かさ → 影 → 輪かくの線
    if (now-hyojiT > 500) { hyojiT = now; const el = document.getElementById('nameraka'); if (el) el.textContent = `1 秒に ${Math.round(1000/omoi)} コマ${dan ? `（軽くする ${dan} 段目）` : ''}` }
    if (omoi > 24 && now-hajime > danT*1000 && dan < 3) { dan++; danT = (now-hajime)/1000+3; omoi = 16; if (dan === 1) { karui = true; fit() } else if (dan === 2) { key.shadow.mapSize.set(1024,1024); key.shadow.map?.dispose(); key.shadow.map = null } else ugo.senNashi(atama) } } else if (omoi > 45 && t > 3 && !karui) { karui = true; fit(); key.shadow.mapSize.set(2048,2048); key.shadow.map?.dispose(); key.shadow.map = null } if (!window.tomare) requestAnimationFrame(loop) }
document.getElementById('yomi').remove(); const bar = document.getElementById('bar'); bar.hidden = false
bar.onclick = e => { const { v,f,m,h } = e.target.dataset; if (ugo && (m || h)) { if (m) ugo.mode = m; if (h) ugo.hayasa = +h; for (const b of bar.querySelectorAll(m ? '[data-m]' : '[data-h]')) b.ariaPressed = b === e.target } if (ugo && e.target.dataset.t) { ugo.kotsu.maeG = +e.target.dataset.t; for (const b of bar.querySelectorAll('[data-t]')) b.ariaPressed = b === e.target } if (ugo && e.target.dataset.a) { ugo.jidouni(!ugo.jidou); e.target.ariaPressed = ugo.jidou } if (e.detail) e.target.blur?.(); if (v) { const o = place(ugo ? [VIEW[v][0]+ugo.th*180/Math.PI,...VIEW[v].slice(1)] : VIEW[v]); go = { k:0, t0:ctl.target.clone(), p0:cam.position.clone(), ...o }; if (ugo && VIEW[v][4] < 4) { const d = new T.Vector3(.55*Math.sin(ugo.th),0,.55*Math.cos(ugo.th)-.55); go.t.add(d); go.p.add(d) } } if (f) KAO.suru(f,U.uTime.value) }
canvas.addEventListener('pointerdown',() => { go = null })
if (ugo) { // 背景・まとめボタン・指で歩かせる丸
  haiNi(q.get('hai')); const tab = n => { for (const b of document.querySelectorAll('[data-tab]')) b.ariaPressed = b.dataset.tab === n; for (const g of bar.querySelectorAll('[data-g]')) g.hidden = g.dataset.g !== n }, k = ugo.kazu(), kz = document.getElementById('kazu'); if (kz) kz.textContent = `三角形 ${Math.round((nI/3+k.san)/1000)/10} 万枚 ・ 骨 ${k.hone} 本`
  document.getElementById('tabs').onclick = e => { const n = e.target.dataset.tab; if (n) tab(e.target.ariaPressed === 'true' ? '' : n); if (e.detail) e.target.blur?.() }; tab(innerWidth > 700 ? 'kao' : ''); bar.addEventListener('click',e => { if (e.target.dataset.k) haiNi(e.target.dataset.k) })
  const maru = document.getElementById('maru'), ten = maru.firstElementChild; let id = null; const oku = e => { const b = maru.getBoundingClientRect(), R = b.width/2; let x = (e.clientX-b.left-R)/R, y = (e.clientY-b.top-R)/R; const l = Math.hypot(x,y); if (l > 1) { x /= l; y /= l } ten.style.transform = `translate(${x*R*.6}px,${y*R*.6}px)`; const on = l > .25; ugo.yubi.x = on ? x : 0; ugo.yubi.y = on ? -y : 0 }, hanasu = e => { if (e && e.pointerId !== id) return; id = null; ugo.yubi.x = ugo.yubi.y = 0; ten.style.transform = '' }
  maru.addEventListener('pointerdown',e => { if (id !== null) return; id = e.pointerId; maru.setPointerCapture(id); if (ugo.jidou) ugo.jidouni(false); ugo.osareta?.(); oku(e); e.preventDefault() }); maru.addEventListener('pointermove',e => { if (e.pointerId === id) oku(e) }); for (const n of ['pointerup','pointercancel','lostpointercapture']) maru.addEventListener(n,hanasu); addEventListener('blur',() => hanasu()); document.addEventListener('visibilitychange',() => hanasu())
}
if (ugo) ugo.kotsu.shi = KAO.K
window.ds = { ugo, hai:n => haiNi(n), kishi:h => hai.kishi(ugo,h),
  // ムービー用: 時間を きっちり dt ずつ進める
  saisho() { window.tomare = true; U.uTime.value = 20; YU.set(0,0,0); yv.set(0,0,0); KAO.naru(null,9,1); Object.assign(head,{ yaw:0, pitch:0, roll:0 }); Object.assign(lag,{ yaw:0, pitch:0, roll:0, vy:0, vp:0, vr:0 }); mark.on = false; hai.kesu(); this.hy = null },
  koma(dt,o) { const t = U.uTime.value += dt; if (o.cam) { const [a,p,x,y,size] = o.cam, A = a*Math.PI/180, P = p*Math.PI/180, d = size/2/Math.tan(cam.fov*Math.PI/360), z = size < 5 ? .55 : .3; ctl.target.set(x*Math.cos(A)+z*Math.sin(ugo.th)*(size < 5),y,-x*Math.sin(A)+(size < 5 ? z*Math.cos(ugo.th) : z)); cam.position.set(ctl.target.x+Math.sin(A)*Math.cos(P)*d,y+Math.sin(P)*d,ctl.target.z+Math.cos(A)*Math.cos(P)*d); cam.position.y = Math.max(cam.position.y,YUKA+.7); cam.lookAt(ctl.target); if (o.cam[5]) cam.rotateZ(o.cam[5]*Math.PI/180); cam.updateMatrixWorld() }
    if (o.hyo !== this.hy) { this.hy = o.hyo; KAO.suru(o.hyo ?? null,t,true) } ugo.jidou = o.iku !== null && o.iku !== undefined; if (ugo.jidou) ugo.muki = o.iku*Math.PI/180; ugo.step(dt,0); hai.fumu(ugo); const K = KAO.step(t,dt), bl = o.bl ?? 1, [gx,gy] = live(t,dt); yureru(dt,{ yaw:head.yaw, pitch:head.pitch, gx:gx+K.gx, gy:gy+K.gy, bl }); if (o.egaku) { pose(K,bl,gx+.012*Math.sin(t*.37),gy); draw() } },
  gamen(w,h,k,fov) { cam.fov = fov; r.setPixelRatio(k); r.setSize(w,h,false); cam.aspect = w/h; cam.updateProjectionMatrix(); U.uPx.value.set(2/w,2/h) }, async shiage() { const { shiage } = await import('./ds-shiage.js'); shi = shiage(r); return shi }, kazu:() => ({ san:Math.round((nI/3+ugo.kazu().san)/1000)/10, hone:ugo.kazu().hone }), get dan() { return [dan,Math.round(omoi),+danT.toFixed(1),key.shadow.mapSize.x,atama.children.map(x => +x.visible).join('')].join(' / ') }, shot(a,p,x,y,size,o = {}) { U.uTime.value = o.t ?? 1; YU.set(0,0,0); yv.set(0,0,0); KAO.naru(null,9,1); if (o.hyo) { const k = KAO.naru(o.hyo,o.ht ?? 9,o.k ?? 1); o.head = { yaw:k.yaw, pitch:k.pitch, roll:k.roll, ...o.head } } if (ugo) { Object.assign(head,{ yaw:0, pitch:0, roll:0 },o.head); setHead(); ugo.mode = o.m ?? 'futsu'; ugo.kotsu.maeG = ugo.kotsu.maeW = o.te === 'furu' ? 0 : 1; ugo.naru(o.p ?? 0,o.sousa) } jump([a,p,x,y,size]); if (o.z !== undefined) { cam.position.z += o.z-ctl.target.z; ctl.target.z = o.z } Object.assign(head,{ yaw:0, pitch:0, roll:0 },o.head); Object.assign(lag,head,o.lag); U.uEar.value.set(...(o.ear ?? [0,0])); const K = o.boin ? KAO.boin(o.boin) : KAO.naru(o.hyo ?? null,o.ht ?? 9,o.k ?? 1); if (o.openL !== undefined) { K.oL = o.openL; K.oR = o.openR ?? 1; K.hL = K.hR = o.happy ?? 0 } if (o.hyo) U.uEar.value.set(K.ear,K.ear); setHead(); pose(K,o.bl ?? 1,o.gx ?? 0,o.gy ?? 0); draw() } }
if (ugo) ugo.osareta = () => { document.querySelector('[data-a]').ariaPressed = false; document.getElementById('annai')?.remove() }
window.info = () => ({ men:nI/3, e:map.image.width, gpu:r.getContext().getParameter(r.getContext().RENDERER) })
if (q.get('omomi')) { body.material = [0,1].map(() => new T.ShaderMaterial({ vertexShader:'attribute vec4 aW; varying vec4 v; void main() { v = aW; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader:'varying vec4 v; void main() { gl_FragColor = vec4(v.x,v.y,v.z*.6,1.); }' })); face.visible = false }
if (q.has('shot')) draw(); else loop()
window.ready = true
