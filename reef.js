/* การ์ดและเมนูบนหน้าแรก พาไปหน้าอควาเรียมขนฟู (reef/) ถ้าไฟล์นี้พัง หน้าเว็บส่วนอื่นยังใช้ได้ตามปกติ */
(() => {
  const HOME = document.currentScript.src.replace(/reef\.js.*$/, '');   // โฟลเดอร์เดียวกับไฟล์นี้ ไม่พึ่ง BASE ใน data.js
  const T = {
    th: { nav: 'เล่นกับปลา', h: 'อควาเรียมขนฟู', p: 'ปลาทุกตัวที่เคยเล่าในคลิปอยู่ในสมุดปลา เลือกปล่อยลงตู้ ลูบเล่น ให้อาหาร แตะดูว่าตัวไหนมาจากตอนไหน แล้วถ่ายรูปเก็บไว้ได้เลย', go: 'เข้าไปเล่น', s: '', g: 'เล่นเกมผู้พิทักษ์แนวขนฟู' },
    en: { nav: 'Play', h: 'Fluffy Aquarium', p: 'Every fish from our clips lives in the fish book. Let them into the tank, stroke them, feed them, tap one to find its episode, and take a photo to keep.', go: 'Play', s: '', g: 'Play Fluffy Reef Keeper' },
    ja: { nav: '遊ぶ', h: 'ふわふわ水族館', p: '動画に出た魚はみんな「おさかな図鑑」に。水槽に入れて、なでて、エサをあげて、タップすればどの回の魚かわかります。写真も撮れます。', go: '遊んでみる', s: '', g: 'ふわふわリーフの番人で遊ぶ' },
  };
  const url = HOME + 'reef/', css = `
.reef{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1.35fr) 1fr;align-items:center;background:var(--sea);border-radius:20px;overflow:hidden;scroll-margin-top:24px}
.reef .pic{display:block;align-self:stretch}.reef img{display:block;width:100%;height:100%;aspect-ratio:16/9;object-fit:cover}
.reef .tx{padding:26px 36px 28px}
.reef h3{font-weight:700;font-size:clamp(1.6rem,3vw,2.3rem);line-height:1.4}
.reef p{margin-top:6px;font-size:1.125rem;text-wrap:pretty}
.reef .in{display:inline-flex;align-items:center;min-height:52px;margin-top:18px;padding:8px 26px;background:var(--sand);color:var(--ink);border-radius:14px;font-weight:700;font-size:1.0625rem;text-decoration:none}
.reef .btns{display:flex;flex-wrap:wrap;gap:0 10px}.reef .alt{background:none;color:#fff;box-shadow:inset 0 0 0 2px #fff}.reef .in:hover{background:#fff}.reef .alt:hover{color:var(--ink)}.reef small{display:block;margin-top:10px;font-size:.9375rem;color:#DCE9FA}.reef small:empty{display:none}
.top{flex-wrap:wrap}
@media(max-width:700px){.reef{grid-template-columns:1fr}.reef .tx{padding:18px 20px 22px}.reef .in{width:100%;justify-content:center}.top{gap:0 2px}.top a{padding-inline:10px}}
@media(max-width:430px){.top a{padding-inline:7px;font-size:.9375rem}}`;
  const start = () => {
    const first = document.querySelector('#eps .ep'), nav = document.getElementById('nav');
    if (!first || document.getElementById('reef')) return;
    document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
    const box = Object.assign(document.createElement('section'), { className: 'reef', id: 'reef' });
    box.innerHTML = `<a class="pic" href="${url}" tabindex="-1" aria-hidden="true"><img src="${HOME}img/reef.jpg" alt="" width="1280" height="720" loading="lazy"></a><div class="tx"><h3 id="reef-h"></h3><p></p><div class="btns"><a class="in" href="${url}"></a><a class="in alt" href="${url}keeper/"></a></div><small></small></div>`;
    box.setAttribute('aria-labelledby', 'reef-h'); first.after(box);
    const link = Object.assign(document.createElement('a'), { href: '#reef' }); nav?.insertBefore(link, nav.children[1] ?? null);
    const say = () => { const t = T[document.documentElement.lang] ?? T.th; link.textContent = t.nav; box.querySelector('h3').textContent = t.h; box.querySelector('p').textContent = t.p; box.querySelector('.in').textContent = t.go; box.querySelector('.alt').textContent = t.g; box.querySelector('small').textContent = t.s; };
    say(); new MutationObserver(say).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    /* สถิติ: ใช้ gtag ของโค้ดใน Netlify และส่งเฉพาะคนที่ยินยอมแล้ว คำตอบส่งต่อไปหน้าเล่น จะได้ไม่ถามซ้ำ */
    const answer = () => { try { return localStorage.getItem('subsakana-cookie'); } catch { return null; } };
    const send = (name, data) => { if (answer() === 'yes') window.gtag?.('event', name, data); };
    box.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; const ck = answer(); const game = a.classList.contains('alt'); a.href = `${url}${game ? 'keeper/' : ''}#lang=${document.documentElement.lang}${ck ? '&ck=' + ck : ''}`; send(game ? 'open_keeper' : 'open_reef', { button: a.className === 'pic' ? 'cover' : 'link' }); });
    if ('IntersectionObserver' in window) { let timer; const io = new IntersectionObserver(([x]) => { clearTimeout(timer); if (x.isIntersecting) timer = setTimeout(() => { if (answer() === 'yes') { io.disconnect(); send('view_reef_card', {}); } }, 1000); }, { threshold: .5 }); io.observe(box); }
    if (location.hash === '#reef') box.scrollIntoView();
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
})();
