// ボタンの足し: 顔の丸さ A・B・C と 光
const q = new URLSearchParams(location.search), ima = ['0','.5','1'].find(v => +v === +(q.get('otona') ?? .5)) ?? '.5', b = document.getElementById('b'), g = document.createElement('div'), { cam, ctl } = window.nd
b.querySelector('[data-k=moto]').remove()
const h = document.createElement('button'); h.textContent = '光'; h.setAttribute('aria-pressed',false); h.onclick = () => h.setAttribute('aria-pressed',document.body.classList.toggle('hikari')); b.append(h)
g.id = 'maru'; g.innerHTML = '<span>顔の丸さ</span>'; for (const [t,v] of [['A 丸い','0'],['B','.5'],['C 大人','1']]) { const e = document.createElement('button'); e.textContent = t; e.setAttribute('aria-pressed',v === ima); e.onclick = () => { if (v === ima) return; try { sessionStorage.setItem('kao2',JSON.stringify([...cam.position.toArray(),...ctl.target.toArray()])) } catch {} document.querySelector('#y span').textContent = '顔を作っています…'; document.getElementById('y').hidden = false; q.set('otona',v); setTimeout(() => location.replace('?'+q),60) }; g.append(e) }
b.prepend(g)
const kg = b.querySelector('[data-k=kage]'), awase = () => { h.disabled = kg.getAttribute('aria-pressed') !== 'true'; if (h.disabled) { document.body.classList.remove('hikari'); h.setAttribute('aria-pressed',false) } }; kg.addEventListener('click',awase); awase() // 影なしの時は光も使えない
try { const k = JSON.parse(sessionStorage.getItem('kao2')); sessionStorage.removeItem('kao2'); if (k?.length === 6 && k.every(Number.isFinite)) { cam.position.set(...k.slice(0,3)); ctl.target.set(...k.slice(3)); ctl.update() } } catch {}
document.getElementById('y').hidden = true; window.miseta = true
