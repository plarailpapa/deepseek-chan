// 体としっぽ。単位は体の高さ (足から頭の先まで = 1)、原点 = あごの下。置く時に頭の大きさへ合わせる
import * as T from 'three'
export const WARI = .235*.2008 // 頭 1 (目からあご) = 体の .047

const COMMON = 'uniform float uTime,uKaze; uniform vec2 uHire; attribute vec4 aW; varying vec3 vP;\n#ifdef SHIPPO\nvarying vec3 vHi;\n#endif\n'
// ゆれ: スカートは下ほど大きく。しっぽは根もとから先へ波が伝わる
const YURE = `vec3 transformed = position; vP = position;
#ifdef SHIPPO
  vHi = vec3(uv,aW.y); float s = aW.x*uHire.y; transformed.z -= aW.y*uv.x*uv.x*uHire.x; transformed.x += s*s*(.030*sin(uTime*1.15-s*2.6)+.010*sin(uTime*2.3-s*3.)); transformed.y += s*s*.012*sin(uTime*.9-s*2.+1.);
#else
  float k = (1.-smoothstep(-.66,-.40,position.y))*step(-.70,position.y)*smoothstep(.035,.09,length(position.xz)), a = atan(position.x,position.z);
  transformed.xz += normalize(position.xz+1e-5)*k*uKaze*(.0022*sin(uTime*1.3+a*3.)+.0014*sin(uTime*2.1-a*5.)); transformed.x += k*uKaze*.0025*sin(uTime*.8);
#endif\n`

export const taiSozai = ({ U, ramp, SRGB, HIKARI = ['',''] }) => {
  const toon = (map,shippo) => { const m = new T.MeshToonMaterial({ map, vertexColors:!map, gradientMap:ramp, side:T.DoubleSide }); if (shippo) m.defines = { ...m.defines, SHIPPO:1 }
    m.onBeforeCompile = s => { Object.assign(s.uniforms,U)
      s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\n'+COMMON).replace('#include <begin_vertex>',YURE)
      s.fragmentShader = s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uKey; varying vec3 vP;\n'+HIKARI[0]+'\n#ifdef SHIPPO\nvarying vec3 vHi; float ran(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }\nfloat ten(vec2 p, float ooi) { vec2 i = floor(p), f = fract(p)-.5; float r = ran(i); vec2 o = (vec2(ran(i+3.1),ran(i+7.7))-.5)*.5; return step(r,ooi)*(1.-smoothstep(.8,1.,length((f-o)/vec2(.10+.16*ran(i+1.3),.07+.09*ran(i+5.)))))*1.; }\n#endif\n'+SRGB)
        .replace('#include <lights_toon_fragment>','vec3 albedo = diffuseColor.rgb; ToonMaterial material; material.diffuseColor = vec3(1.);')
        .replace(/vec3 outgoingLight = [^;]*;/,`float lit = min(1.,reflectedLight.directDiffuse.r); 
#ifndef SHIPPO
  if (!gl_FrontFacing && vP.y < -.33 && vP.y > -.69) albedo = S(.17,.18,.40); /* スカートの裏地 */
#endif
#ifdef SHIPPO
  { float u = vHi.x, v = vHi.y, au = abs(u); if (vHi.z > .5) { float giza = .045*sin(u*23.)+.035*sin(u*51.+1.)+.02*sin(u*97.), e = v-(.66-.34*smoothstep(.45,1.,au)+giza); albedo = mix(albedo,mix(S(.42,.63,.93),S(.60,.82,.99),smoothstep(0.,.35,e)),smoothstep(-.012,.012,e)); albedo = mix(albedo,S(.62,.82,.99),max(ten(vec2(u*13.,v*9.),.32),0.)*smoothstep(-.34,-.06,e)*(1.-smoothstep(-.03,0.,e))); }
    else albedo = mix(albedo,S(.72,.86,1.),ten(vec2(v*22.,u*60.),.10)*smoothstep(.25,.4,u)*step(albedo.r,.2)); }
#else
  if (albedo.b > albedo.r+.02 && albedo.g < .30) albedo *= mix(vec3(1.18,1.36,.54),vec3(1.35,1.32,.72),smoothstep(.025,.06,albedo.g)); /* 設定画の 黒に近い紺へ */
#endif
  vec3 V = normalize(vViewPosition); float nv = clamp(dot(normal,V),0.,1.);
  float warm = smoothstep(.0,.06,albedo.r-albedo.b), skin = warm*smoothstep(.5,.6,albedo.g), gold = warm*(1.-skin)*smoothstep(.12,.2,albedo.r), white = (1.-warm)*smoothstep(.45,.6,min(albedo.r,albedo.g)), kon = (1.-warm)*(1.-white);
  albedo = mix(albedo,mix(albedo*S(1.03,1.02,1.),S(1.,.945,.925),.35),skin);
  vec3 sh = S(.70,.70,.88); sh = mix(sh,S(.99,.845,.84),skin); sh = mix(sh,S(.80,.83,.965),white); sh = mix(sh,S(.80,.66,.60),gold);
  vec3 outgoingLight = albedo*mix(sh,vec3(1.),lit), H = normalize(uKey+V); float nh = max(0.,dot(normal,H));
  outgoingLight += skin*S(1.,.5,.42)*smoothstep(.58,.9,1.-nv)*.10;
  outgoingLight += kon*S(.35,.45,.95)*pow(1.-nv,3.)*mix(.18,.42,lit);               /* ふちの青い光 */
  outgoingLight += gold*S(1.,.85,.6)*smoothstep(.93,.97,nh)*.8;
  float kutsu = kon*step(vP.y,-.80); outgoingLight += kutsu*S(.55,.62,1.)*smoothstep(.955,.975,nh)*.55;
#ifdef SHIPPO
  outgoingLight += kon*S(.45,.6,1.)*(smoothstep(.90,.94,nh)*.20+smoothstep(.975,.985,nh)*.25)*lit;
#endif
`+HIKARI[1]) }
    m.customProgramCacheKey = () => shippo ? 'shippo' : 'tai'; return m }
  const kage = shippo => { const m = new T.MeshDepthMaterial({ depthPacking:T.RGBADepthPacking, side:T.DoubleSide }); if (shippo) m.defines = { SHIPPO:1 }; m.onBeforeCompile = s => { Object.assign(s.uniforms,U); s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\n'+COMMON).replace('#include <begin_vertex>',YURE) }; m.customProgramCacheKey = () => 'kage'+!!shippo; return m }
  // メッシュ: 三角形の線だけを描く
  const ami = shippo => { const m = new T.MeshBasicMaterial({ wireframe:true, transparent:true }); if (shippo) m.defines = { SHIPPO:1 }; m.onBeforeCompile = s => { Object.assign(s.uniforms,U); s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\n'+COMMON).replace('#include <begin_vertex>',YURE).replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.z -= .0004*gl_Position.w;'); s.fragmentShader = s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uAmi;').replace('#include <opaque_fragment>','if (gl_FragCoord.x < uAmi.y) discard; gl_FragColor = vec4(.02,.06,.30,uAmi.z);') }; m.customProgramCacheKey = () => 'ami'+!!shippo; return m }
  const sen = (map,shippo) => new T.ShaderMaterial({ side:T.BackSide, defines:{ ...(shippo ? { SHIPPO:1 } : {}) }, uniforms:{ ...U, map:{value:map} }, vertexShader:COMMON+(map ? '' : 'attribute vec3 color; varying vec3 vC;')+`uniform vec2 uPx; uniform float uFutosa; varying vec2 vUv; 
#include <common>
#include <skinning_pars_vertex>
void main() { ${YURE}
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
 vUv = uv; ${map ? '' : 'vC = color;'} vec4 c = projectionMatrix*modelViewMatrix*vec4(transformed,1.); vec2 e = (projectionMatrix*vec4(normalMatrix*objectNormal,0.)).xy; c.xy += e/(length(e)+1e-5)*uPx*uFutosa*c.w; c.z += .0004*c.w; gl_Position = c; }`,
    fragmentShader:`uniform sampler2D map; varying vec2 vUv; ${map ? '' : 'varying vec3 vC;'}\n${SRGB}void main() { vec3 c = ${map ? 'texture2D(map,vUv).rgb' : 'vC'}; float s = step(c.b,c.r)*step(.3,c.g); gl_FragColor = vec4(mix(c*c*S(.55,.55,.8)+S(.03,.03,.12),c*S(.80,.52,.52),s),1.);\n#include <colorspace_fragment>\n}` })
  return { toon, kage, sen, ami }
}

// ---- しっぽ: 通り道 (横, うしろへの距離, 高さ, 太さ)。三面図B のように スカートに沿って下へ S 字に垂れる ----
const MICHI = [[0,0.02,-0.245,0.03],[0.004,0.06,-0.288,0.043],[0.002,0.128,-0.348,0.047],[-0.018,0.168,-0.413,0.044],[-0.046,0.193,-0.478,0.036],[-0.07,0.207,-0.538,0.027],[-0.082,0.213,-0.583,0.0185],[-0.086,0.215,-0.615,0.0135],[-0.087,0.215,-0.638,0.012]]
export const shippo = () => {
  const c = new T.CatmullRomCurve3(MICHI.map(([x,b,h]) => new T.Vector3(x,h,-b)),false,'centripetal'), hc = new T.CatmullRomCurve3(MICHI.map(([,b,h,r]) => new T.Vector3(r,h,-b)),false,'centripetal'), hutosa = t => hc.getPoint(t).x
  const P = [], C = [], W = [], UV = [], I = [], KON = new T.Color().setRGB(.205,.285,.60,T.SRGBColorSpace), SHIRO = new T.Color().setRGB(.66,.83,.98,T.SRGBColorSpace), nl = 200, nr = 64
  const put = (p,k,s,u,v,h) => { P.push(p.x,p.y,p.z); const q = KON.clone().lerp(SHIRO,k); C.push(q.r,q.g,q.b); W.push(s,h,0,0); UV.push(u,v) }, X = new T.Vector3(1,0,0)
  for (let i=0; i<=nl; i++) { const t = i/nl, p = c.getPoint(t), tan = c.getTangent(t), yk = X.clone().addScaledVector(tan,-X.dot(tan)).normalize(), up = new T.Vector3().crossVectors(tan,yk).normalize(); if (up.y < 0 && t < .3) up.negate(); else if (t >= .3 && up.dot(shippo.up) < 0) up.negate(); shippo.up = up
    const r = hutosa(t)*Math.sqrt(Math.max(0,1-Math.max(0,(t-.85)/.15)**2))
    for (let j=0; j<nr; j++) { const a = j/nr*Math.PI*2, sx = Math.sin(a), sy = Math.cos(a), g = .42+.60*T.MathUtils.smoothstep(t,.62,.93), k = T.MathUtils.smoothstep(-sy,g,g+.03); put(p.clone().addScaledVector(yk,sx*r*(1-.25*T.MathUtils.smoothstep(t,.6,.95))).addScaledVector(up,sy*r),k,t*.93,t,j/nr,0) } }
  for (let i=0; i<nl; i++) for (let j=0; j<nr; j++) { const a = i*nr+j, b = i*nr+(j+1)%nr; I.push(a,b,b+nr,a,b+nr,a+nr) }
  // 尾びれ: 左右へ開く。前のふち le と 後ろのふち te の間を、うすいレンズ形に
  const e = c.getPoint(1), dir = c.getTangent(1), yk = X.clone().addScaledVector(dir,-X.dot(dir)).normalize(), ue = shippo.up, na = 90, nb = 40, base = P.length/3, sm = T.MathUtils.smoothstep
  const sen = T_ => u => { let i = 0; while (i < T_.length-2 && u > T_[i+1][0]) i++; const k = j => { const a = T_[Math.max(0,j-1)], b = T_[Math.min(T_.length-1,j+1)]; return (b[1]-a[1])/(b[0]-a[0]) }, [x0,y0] = T_[i], [x1,y1] = T_[i+1], d = x1-x0, q = Math.min(1,Math.max(0,(u-x0)/d)), q2 = q*q, q3 = q2*q; return y0*(2*q3-3*q2+1)+y1*(3*q2-2*q3)+d*(k(i)*(q3-2*q2+q)+k(i+1)*(q3-q2)) } // 点をなめらかにつなぐ
  const le = sen([[0,-.050],[.12,-.030],[.30,-.015],[.50,.005],[.70,.036],[.85,.078],[1,.142]]), te = sen([[0,.018],[.06,.032],[.17,.055],[.42,.072],[.73,.090],[.92,.124],[1,.142]]), tip = u => { const l = le(u); return [l,Math.max(l,te(u))] }
  for (let i=-na; i<=na; i++) for (let j=0; j<nb; j++) { const f = Math.abs(i)/na, u = 1-(1-f)**1.35, a = j/nb*Math.PI*2, [l,h] = tip(u), v = (1-Math.cos(a))/2, th = (.0118*(1-u)**.7+.0012)*Math.sin(a)*(1-.35*v)
    put(e.clone().addScaledVector(yk,Math.sign(i)*.128*u).addScaledVector(dir,l+(h-l)*v).addScaledVector(ue,th+.012*u*u),0,.93+.10*u,Math.sign(i)*u,v,1) }
  const F = []; for (let i=0; i<na*2; i++) for (let j=0; j<nb; j++) { const a = base+i*nb+j, b = base+i*nb+(j+1)%nb; F.push([a,b,b+nb,a,b+nb,a+nb]) }
  // 尾びれの面を外向きにそろえる (左右それぞれ、厚みの向きで決める)
  const at = i => new T.Vector3(P[i*3],P[i*3+1],P[i*3+2]); { const o = base+(na+20)*nb+10, n = at(o+1).sub(at(o)).cross(at(o+nb).sub(at(o))), ura = n.dot(ue) < 0; for (const f of F) I.push(...(ura ? [f[0],f[2],f[1],f[3],f[5],f[4]] : f)) }
  const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('color',new T.Float32BufferAttribute(C,3)); g.setAttribute('aW',new T.Float32BufferAttribute(W,4)); g.setAttribute('uv',new T.Float32BufferAttribute(UV,2)); g.setIndex(I); g.computeVertexNormals()
  // 向きが内がわを向いていたら、うら返す
  const n = g.attributes.normal, p0 = c.getPoint(.5), k = Math.round(nl*.5)*nr; if (new T.Vector3().fromBufferAttribute(n,k).dot(new T.Vector3(P[k*3],P[k*3+1],P[k*3+2]).sub(p0)) < 0) { for (let i=0; i<nl*nr*6; i+=3) [I[i],I[i+1]] = [I[i+1],I[i]]; g.setIndex(I); g.computeVertexNormals() }
  return g
}
export const yomuKarada = buf => { const [nV,nI] = new Uint32Array(buf,0,2), g = new T.BufferGeometry(), ib = new T.InterleavedBuffer(new Float32Array(buf,8,nV*6),6), i8 = new T.InterleavedBuffer(new Int8Array(buf,8,nV*24),24), u16 = new T.InterleavedBuffer(new Uint16Array(buf,8,nV*12),12)
  g.setAttribute('position',new T.InterleavedBufferAttribute(ib,3,0)); g.setAttribute('normal',new T.InterleavedBufferAttribute(i8,3,12,true)); g.setAttribute('uv',new T.InterleavedBufferAttribute(u16,2,8,true)); g.setAttribute('aW',new T.InterleavedBufferAttribute(i8,4,20,true)); g.setIndex(new T.BufferAttribute(new Uint32Array(buf,8+nV*24,nI),1)); return g }
