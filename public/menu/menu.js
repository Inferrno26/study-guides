// The ☰ menu on every page of the site. To add a page: put it in its own folder and add one line here.
const PAGES = [
  { url: '/', pic: 'walkthrough.webp', name: '3D walkthrough', about: 'Walk through floors 2 and 3' },
  { url: '/room/', pic: 'room.webp', name: 'Sample room', about: 'Try furniture, decor and colours in one lifelike room' },
  { url: '/bathroom/', pic: 'bathroom.webp', name: 'Sample bathroom', about: 'Try tiles, sinks, taps and colours' }
];
const here = location.pathname.replace(/index\.html$/, ''), box = document.createElement('div'); box.id = 'menu';
box.innerHTML = `<button id="menuB" aria-label="Menu" aria-expanded="false" aria-controls="menuL"><i></i><i></i><i></i></button><nav id="menuL" aria-label="Pages" hidden><b>What do you want to see?</b>${PAGES.map(p => `<a href="${p.url}"${p.url === here ? ' aria-current="page"' : ''}><img src="/menu/${p.pic}" width="96" height="64" alt=""><span><strong>${p.name}</strong><small>${p.url === here ? 'You are here' : p.about}</small></span></a>`).join('')}</nav>`;
document.body.append(box);
const b = document.getElementById('menuB'), l = document.getElementById('menuL');
const show = v => { l.hidden = !v; b.setAttribute('aria-expanded', v); b.setAttribute('aria-label', v ? 'Close menu' : 'Menu'); };
b.onclick = () => show(l.hidden);
l.onclick = e => { const a = e.target.closest('a'); if (a?.hasAttribute('aria-current')) { e.preventDefault(); show(false); } };
addEventListener('pointerdown', e => { if (!l.hidden && !box.contains(e.target)) show(false); }, true);
addEventListener('keydown', e => { if (l.hidden) return; e.stopPropagation(); if (e.key === 'Escape') { show(false); b.focus(); } }, true);
addEventListener('pageshow', () => show(false));
