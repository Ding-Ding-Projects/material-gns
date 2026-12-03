// Shared by the live screens: design tokens, icons, small DOM helpers and requests.
const ICONS = {
  grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', layers:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  plus:'M5 12h14M12 5v14', play:'M8 5v14l11-7z', stop:'M6 6h12v12H6z', pause:'M8 5v14M16 5v14', cam:'M4 8h3l2-3h6l2 3h3v11H4zM12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  cloud:'M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z', router:'M3 14h18v6H3zM7 14V9M17 14V9M7 9a5 5 0 0 1 10 0M7 17h.01M11 17h.01',
  switch:'M3 8h18v8H3zM7 12h.01M11 12h.01M15 12h.01M19 12h.01', pc:'M4 5h16v11H4zM9 20h6M12 16v4', fw:'M3 5h18v14H3zM3 12h18M9 5v7M15 12v7',
  link:'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', regex:'M5 17h.01M12 4v10M7.5 6.5l9 5M16.5 6.5l-9 5M17 17h2',
  cursor:'M5 4l14 7-6 2-2 6z', text:'M5 6h14M12 6v13M9 19h6', image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01', trash:'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  refresh:'M20 12a8 8 0 1 1-3-6M20 4v5h-5', folder:'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', globe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  key:'M14 10a4 4 0 1 1-4-4 4 4 0 0 1 4 4zM13 12l8 8M17 16l-2 2M20 19l-2 2', lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', copy:'M8 8h12v12H8zM4 4h12v3M4 4v12h3',
  bolt:'M13 3L5 14h6l-1 7 8-11h-6z', shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', check:'M5 12l5 5 9-10', wifi:'M3 9a14 14 0 0 1 18 0M6 12.5a9 9 0 0 1 12 0M9 16a4 4 0 0 1 6 0M12 19.5h.01',
  warn:'M12 4l9 16H3zM12 10v4M12 17h.01', drop:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', term:'M4 5h16v14H4zM8 10l3 2-3 2M13 15h4', x:'M6 6l12 12M18 6L6 18',
};
function icon(name, size = 20) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [key, value] of Object.entries({width:size, height:size, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', 'stroke-width':1.8, 'stroke-linecap':'round', 'stroke-linejoin':'round', 'aria-hidden':'true'})) svg.setAttribute(key, value);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICONS[name] || ICONS.grid);
  svg.append(path);
  return svg;
}
// h('button.btn.fill', {onclick}, icon('plus'), 'Add') builds an element; text is never parsed as markup.
function h(spec, attrs = {}, ...children) {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag || 'div');
  if (classes.length) node.className = classes.join(' ');
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node[key] = value; else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
  return node;
}
const $ = id => document.getElementById(id);
for (const slot of document.querySelectorAll('[data-icon]')) slot.prepend(icon(slot.dataset.icon, Number(slot.dataset.size) || 18));

// Same palette maths as the boards: an accent colour and dark or light.
function applyTheme() {
  const dark = localStorage.getItem('dark') !== 'false', ac = localStorage.getItem('accent') || '#6D8BFF';
  const mix = (a, b, t) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join(''); };
  const bg = dark ? '#0B0E14' : mix('#FFFFFF', ac, .04);
  const T = dark ? {bg, s1:mix(bg,ac,.07), s2:mix(bg,ac,.11), s3:mix(bg,ac,.17), on:'#E6EAF4', on2:'#AAB3C9', line:mix(bg,ac,.26), pri:mix(ac,'#ffffff',.42), onpri:'#0B0E14', pc:mix(ac,bg,.62), onpc:mix(ac,'#ffffff',.86), ter:'#2DD4BF', onter:'#06201C', tc:'#0F3A35', ok:'#6EE7A0', okc:'#12361F', warn:'#FBBF24', warnc:'#3D2E06', err:'#FF8A8A', errc:'#451A1A', dot:'#3A4358', glowc:mix(bg,ac,.28)+'88', glow2:'#2DD4BF22'}
    : {bg, s1:mix('#FFFFFF',ac,.07), s2:mix('#FFFFFF',ac,.11), s3:mix('#FFFFFF',ac,.17), on:'#14172A', on2:'#464C66', line:mix('#FFFFFF',ac,.32), pri:mix(ac,'#000000',.25), onpri:'#FFFFFF', pc:mix(ac,'#FFFFFF',.78), onpc:mix(ac,'#000000',.62), ter:'#0F766E', onter:'#FFFFFF', tc:'#CCF3EE', ok:'#15803D', okc:'#D8F5E2', warn:'#8A5A00', warnc:'#FCEBC2', err:'#B3261E', errc:'#FBDAD7', dot:'#B7BFD3', glowc:mix('#FFFFFF',ac,.3)+'99', glow2:'#2DD4BF22'};
  for (const [key, value] of Object.entries(T)) document.documentElement.style.setProperty('--' + key, value);
  document.documentElement.classList.toggle('light', !dark);
  const toggle = $('theme');
  if (toggle) { toggle.setAttribute('aria-pressed', String(dark)); toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); }
}
applyTheme();
if ($('theme')) $('theme').onclick = () => { localStorage.setItem('dark', String(localStorage.getItem('dark') === 'false')); applyTheme(); };

async function request(path, method = 'GET', data) {
  const response = await fetch(path, method === 'GET' ? {} : {method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(data ?? {})});
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* a non-JSON error page */ }
  if (!response.ok) throw Error(body?.message || 'Request failed (' + response.status + ').');
  return body;
}
let snackTimer;
function snack(message, failed = false) {
  document.querySelector('.snack')?.remove();
  clearTimeout(snackTimer);
  const note = h('div.snack' + (failed ? '.err' : ''), {role: failed ? 'alert' : 'status'}, message);
  document.body.append(note);
  snackTimer = setTimeout(() => note.remove(), failed ? 7000 : 3000);
}
// Tab groups: buttons with data-tab switch panels with data-panel inside the same card.
for (const group of document.querySelectorAll('.tabs')) {
  const card = group.parentElement;
  const show = name => {
    for (const tab of group.querySelectorAll('.tab')) tab.setAttribute('aria-selected', String(tab.dataset.tab === name));
    for (const panel of card.querySelectorAll(':scope > [data-panel]')) panel.hidden = panel.dataset.panel !== name;
    card.dispatchEvent(new CustomEvent('tab', {detail: name}));
  };
  for (const tab of group.querySelectorAll('.tab')) tab.onclick = () => show(tab.dataset.tab);
  show(group.querySelector('.tab').dataset.tab);
}
function duration(seconds) {
  const d = Math.floor(seconds / 86400), hr = Math.floor(seconds % 86400 / 3600), min = Math.floor(seconds % 3600 / 60);
  return d ? d + ' d ' + hr + ' h' : hr ? hr + ' h ' + min + ' min' : min + ' min';
}
