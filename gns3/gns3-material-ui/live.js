// Live workspace: every value on this screen comes from the GNS3 controller.
const state = {version:'', projects:[], projectId:new URLSearchParams(location.search).get('project') || localStorage.getItem('project') || '', nodes:[], links:[], templates:[],
  selected:'', pickedLink:'', tool:'select', linkFrom:'', offset:{x:0,y:0}, kind:'all', router:{nodes:{}}, lab:{}, mood:{}, online:false, busy:false, dragging:false};
const KIND = {vpcs:'pc', cloud:'cloud', nat:'cloud', ethernet_switch:'switch', ethernet_hub:'switch', frame_relay_switch:'switch', atm_switch:'switch', dynamips:'router', iou:'router', qemu:'pc', docker:'pc', virtualbox:'pc', vmware:'pc'};
const TYPE = {vpcs:'Virtual PC', cloud:'Cloud', nat:'NAT', ethernet_switch:'Ethernet switch', ethernet_hub:'Ethernet hub', frame_relay_switch:'Frame Relay switch', atm_switch:'ATM switch', dynamips:'Dynamips router', iou:'IOU device', qemu:'QEMU machine', docker:'Docker container', virtualbox:'VirtualBox machine', vmware:'VMware machine'};
const STATUS = {started:['Running','var(--ok)'], suspended:['Suspended','var(--warn)'], stopped:['Stopped','var(--dot)']};
const base = () => '/v2/projects/' + state.projectId;
const node = id => state.nodes.find(n => n.node_id === id);
const isRouter = n => state.router.nodes?.[state.projectId] === n.node_id;
// A lab machine that runs the Asuswrt-Merlin firmware.
const isMerlin = n => n.node_type === 'qemu' && n.properties?.kernel_image === 'merlin-vmlinuz';
const kindOf = n => isRouter(n) ? 'real' : isMerlin(n) ? 'router' : KIND[n.node_type] || 'pc';
const iconOf = n => ({real:'router', cloud:n.node_type === 'nat' ? 'globe' : 'cloud'})[kindOf(n)] || kindOf(n);

async function run(action, done) {
  if (state.busy) return;
  state.busy = true;
  try { await action(); if (done) snack(done); }
  catch (error) { snack(error.message, true); }
  finally { state.busy = false; controls(); }
}
function controls() {
  const open = state.online && Boolean(state.projectId);
  for (const button of document.querySelectorAll('[data-all],#snapshot,#fab')) button.disabled = !open;
  $('tool-link').disabled = !open || state.nodes.length < 2;
  $('tool-delete').disabled = !open || !(state.selected || state.pickedLink);
  $('tool-fit').disabled = !state.nodes.length;
  $('pick').disabled = !state.online;
}

// ---------- Topology
const place = n => ({x: n.x + state.offset.x, y: n.y + state.offset.y});
function fit() {
  if (!state.nodes.length) { state.offset = {x:0, y:0}; return; }
  const xs = state.nodes.map(n => n.x), ys = state.nodes.map(n => n.y), box = $('canvas').getBoundingClientRect();
  state.offset = {x: Math.round(box.width / 2 - (Math.min(...xs) + Math.max(...xs)) / 2 - 32), y: Math.round(box.height / 2 - (Math.min(...ys) + Math.max(...ys)) / 2 - 40)};
}
function wires() {
  const svg = $('wires'); svg.replaceChildren();
  for (const link of state.links) {
    const [a, b] = link.nodes.map(end => node(end.node_id));
    if (!a || !b) continue;
    const p = place(a), q = place(b), up = a.status === 'started' && b.status === 'started';
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    for (const [key, value] of Object.entries({x1:p.x + 32, y1:p.y + 32, x2:q.x + 32, y2:q.y + 32, stroke: up ? 'var(--ok)' : 'var(--dot)', 'stroke-dasharray': up ? '7 9' : '2 9'})) line.setAttribute(key, value);
    if (link.link_id === state.pickedLink) line.classList.add('picked');
    line.onclick = () => { state.pickedLink = link.link_id; state.selected = ''; draw(); };
    svg.append(line);
  }
}
function draw() {
  const world = $('world'), term = $('search').value.trim().toLocaleLowerCase();
  const focused = document.activeElement?.dataset?.node;
  for (const old of world.querySelectorAll('.node')) old.remove();
  wires();
  for (const n of state.nodes) {
    const p = place(n), [label, colour] = STATUS[n.status] || STATUS.stopped;
    const dot = h('span.dot'); dot.style.background = colour;
    const button = h('button.node.k-' + kindOf(n) + (n.node_id === state.selected ? '.sel' : '') + (n.node_id === state.linkFrom ? '.sel' : '') + (term && !n.name.toLocaleLowerCase().includes(term) ? '.dim' : ''),
      {'data-node': n.node_id, 'aria-label': n.name + ', ' + (TYPE[n.node_type] || n.node_type) + ', ' + label, 'aria-pressed': String(n.node_id === state.selected)},
      h('span.tile', {}, icon(iconOf(n), 30), dot), h('span.name', {}, n.name));
    button.style.left = (p.x - 6) + 'px'; button.style.top = p.y + 'px';
    grab(button, n);
    world.append(button);
  }
  if (focused) world.querySelector('[data-node="' + focused + '"]')?.focus();
  paintMood();
  const running = state.nodes.filter(n => n.status === 'started').length;
  $('count').textContent = state.projectId ? running + ' of ' + state.nodes.length + (state.nodes.length === 1 ? ' node running' : ' nodes running') : '';
  $('count').hidden = !state.projectId;
  const empty = $('empty'); empty.replaceChildren();
  if (!state.online) empty.append(icon('warn', 34), 'No GNS3 controller is answering on port 3080. Start GNS3, then this screen connects by itself.');
  else if (!state.projectId) empty.append(icon('folder', 34), 'Open or create a project to start.');
  else if (!state.nodes.length) empty.append(icon('plus', 34), 'This project is empty. Pick a device on the left to add it.');
  $('canvas').classList.toggle('linking', state.tool === 'link');
  // Rebuild the side panels only when what they show has changed, so they do not flicker on every poll.
  const shown = JSON.stringify([state.selected, state.pickedLink, state.router.nodes, state.links.map(l => l.nodes.map(e => [e.node_id, e.adapter_number, e.port_number])), state.nodes.map(n => [n.node_id, n.name, n.status, n.console, n.ports?.length])]);
  if (shown !== draw.shown) { draw.shown = shown; inspector(); summary(); }
  attachConsole(); controls();
}
function pick(id) {
  if (state.tool === 'link') {
    if (!state.linkFrom) { state.linkFrom = id; snack('Now choose the device at the other end.'); return draw(); }
    if (state.linkFrom === id) { state.linkFrom = ''; return draw(); }
    const from = state.linkFrom; state.linkFrom = '';
    return run(() => connect(from, id), 'Link added');
  }
  state.selected = id; state.pickedLink = ''; draw();
}
function grab(button, n) {
  let start = null, moved = false;
  button.onpointerdown = event => { if (state.tool !== 'select' || event.button) return; start = {px:event.clientX, py:event.clientY, x:n.x, y:n.y}; moved = false; state.dragging = true; button.setPointerCapture(event.pointerId); };
  button.onpointermove = event => {
    if (!start) return;
    const dx = event.clientX - start.px, dy = event.clientY - start.py;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    n.x = Math.round(start.x + dx); n.y = Math.round(start.y + dy);
    const p = place(n); button.style.left = (p.x - 6) + 'px'; button.style.top = p.y + 'px'; wires();
  };
  button.onpointerup = () => {
    if (!start) return; start = null; state.dragging = false;
    if (moved) request(base() + '/nodes/' + n.node_id, 'PUT', {x:n.x, y:n.y}).catch(error => snack(error.message, true));
  };
  button.onclick = () => { if (moved) { moved = false; return; } pick(n.node_id); };
  button.onkeydown = event => {
    const step = {ArrowLeft:[-10,0], ArrowRight:[10,0], ArrowUp:[0,-10], ArrowDown:[0,10]}[event.key];
    if (event.key === 'Delete') return remove();
    if (!step || state.tool !== 'select') return;
    event.preventDefault(); n.x += step[0]; n.y += step[1]; draw();
    clearTimeout(n.saving); n.saving = setTimeout(() => request(base() + '/nodes/' + n.node_id, 'PUT', {x:n.x, y:n.y}).catch(error => snack(error.message, true)), 400);
  };
}
// Drag the empty background to pan.
{
  const canvas = $('canvas'); let start = null;
  canvas.onpointerdown = event => { if (event.target !== canvas && event.target.id !== 'world') return; start = {px:event.clientX, py:event.clientY, ...state.offset}; canvas.setPointerCapture(event.pointerId); };
  canvas.onpointermove = event => { if (!start) return; state.offset = {x:start.x + event.clientX - start.px, y:start.y + event.clientY - start.py}; state.dragging = true; draw(); };
  canvas.onpointerup = () => { start = null; state.dragging = false; };
}
function freePort(n) {
  const used = new Set(state.links.flatMap(link => link.nodes.filter(end => end.node_id === n.node_id).map(end => end.adapter_number + ':' + end.port_number)));
  const port = (n.ports || []).find(p => !used.has(p.adapter_number + ':' + p.port_number));
  if (!port) throw Error(n.name + ' has no free port.');
  return {node_id:n.node_id, adapter_number:port.adapter_number, port_number:port.port_number};
}
async function connect(a, b) {
  await request(base() + '/links', 'POST', {nodes:[freePort(node(a)), freePort(node(b))]});
  await refreshNodes();
}
function remove() {
  const target = node(state.selected), link = state.links.find(l => l.link_id === state.pickedLink);
  if (!target && !link) return;
  if (!confirm(target ? 'Delete ' + target.name + ' and its links from this project?' : 'Delete this link?')) return;
  run(async () => {
    await request(base() + (target ? '/nodes/' + target.node_id : '/links/' + link.link_id), 'DELETE');
    if (target && isRouter(target)) state.router = await request('/router/node', 'POST', {projectId:state.projectId});
    state.selected = state.pickedLink = ''; await refreshNodes();
  }, target ? 'Device deleted' : 'Link deleted');
}
function spot() {
  const box = $('canvas').getBoundingClientRect(), n = state.nodes.length;
  // Try grid slots around the middle of the view until one is clear of every device.
  for (let i = 0; i < 60; i++) {
    const x = Math.round(box.width / 2 - state.offset.x - 32 + ((i % 5) - 2) * 110), y = Math.round(box.height / 2 - state.offset.y - 40 + (Math.floor(i / 5) - 1) * 100);
    if (!state.nodes.some(other => Math.abs(other.x - x) < 90 && Math.abs(other.y - y) < 90)) return {x, y};
  }
  return {x: Math.round(box.width / 2 - state.offset.x - 32), y: Math.round(box.height / 2 - state.offset.y - 40 + n * 12)};
}

// ---------- Devices and templates
const CATEGORY = [['all','All'], ['router','Routers'], ['switch','Switches'], ['guest','Hosts']];
function library() {
  $('kinds').replaceChildren(...CATEGORY.map(([id, label]) => h('button.chip.hv', {'aria-pressed': String(state.kind === id), onclick: () => { state.kind = id; library(); }}, label)));
  const term = $('search').value.trim().toLocaleLowerCase();
  const shown = state.templates.filter(t => (state.kind === 'all' || t.category === state.kind) && t.name.toLocaleLowerCase().includes(term));
  const row = (t, i) => { const item = h('button.item.hv', {disabled: !state.projectId, title: state.projectId ? 'Add ' + t.name + ' to the project' : 'Open a project first', onclick: () => add(t)},
    h('span.tile', {}, icon(t.template_type === 'nat' ? 'globe' : t.kernel_image === 'merlin-vmlinuz' ? 'router' : KIND[t.template_type] || 'pc', 22)), h('span.two', {}, h('b', {}, t.name), h('small', {}, TYPE[t.template_type] || t.template_type)));
    item.style.animationDelay = (i * .05) + 's'; return item; };
  const real = h('button.item.real.hv', {onclick: addRouter, title: 'A real Asus router on your network, read only'}, h('span.tile', {}, icon('router', 22)),
    h('span.two', {}, h('b', {}, 'Asus Merlin router'), h('small', {}, state.router.configured ? 'Real router at ' + state.router.host : 'Real router, not set up yet')));
  const showReal = (state.kind === 'all' || state.kind === 'router') && 'asus merlin router'.includes(term);
  const home = h('button.item.real.hv', {disabled: !state.projectId, onclick: buildLab, title: state.projectId ? 'Build the whole home lab in this project' : 'Open a project first'}, h('span.tile', {}, icon('layers', 22)),
    h('span.two', {}, h('b', {}, 'Home lab'), h('small', {}, "Merlin router, switch, Brother's computer")));
  const showHome = state.lab.enabled && state.kind === 'all' && 'home lab'.includes(term);
  $('devices').replaceChildren(...(showHome ? [home] : []), ...(showReal ? [real] : []), ...shown.map(row), ...(!shown.length && !showReal ? [h('p.note', {}, 'No device matches.')] : []));
  $('templates').replaceChildren(...state.templates.map(t => h('div.item', {style:'cursor:default'}, h('span.tile', {}, icon('layers', 20)), h('span.two', {}, h('b', {}, t.name), h('small', {}, (t.builtin ? 'Built in' : 'Custom') + ', ' + t.category)))));
}
function add(template) {
  run(async () => {
    const made = await request(base() + '/templates/' + template.template_id, 'POST', {...spot(), compute_id: template.compute_id || 'local'});
    state.selected = made.node_id; await refreshNodes();
  }, template.name + ' added');
}
// ---------- Brother madness meter: a live reading from the server, shown on his computer.
const MOOD_NOTE = {asleep:'Off, so nobody is shouting.', calm:'Everything works. Keep it that way.', annoyed:'Something is slow. He has noticed.', mad:'He is on his way to your room.', furious:'Shouting has started.', nuclear:'Total war. Fix it now.'};
function paintMood() {
  const mood = state.mood, world = $('world');
  for (const old of world.querySelectorAll('.mood-badge,.mood-ring')) old.remove();
  for (const el of world.querySelectorAll('.node')) el.className = el.className.replace(/ ?mood-\w+/g, '');
  $('canvas').classList.toggle('war', mood.level === 'nuclear');
  const el = mood.present && world.querySelector('[data-node="' + mood.nodeId + '"]');
  if (!el) return;
  el.classList.add('mood-' + mood.level);
  el.setAttribute('aria-label', el.getAttribute('aria-label').replace(/, madness .*$/, '') + ', madness ' + mood.score + ' of 100, ' + mood.label);
  const tile = el.querySelector('.tile');
  if (mood.level === 'furious' || mood.level === 'nuclear') tile.append(h('span.mood-ring'), h('span.mood-ring.late'));
  tile.append(h('span.mood-badge', {}, mood.level === 'asleep' ? 'zz' : String(mood.score)));
}
function moodCard() {
  const mood = state.mood, bar = h('span.mood-fill'); bar.style.width = mood.score + '%';
  return [h('div.mood-card.mood-' + mood.level, {role:'status'}, h('div.mood-top', {}, h('span', {}, 'Brother madness'), h('b', {}, mood.label + ' · ' + mood.score)),
    h('div.mood-bar', {role:'meter', 'aria-valuemin':'0', 'aria-valuemax':'100', 'aria-valuenow':String(mood.score), 'aria-label':'Brother madness'}, bar),
    h('div.mood-note', {}, MOOD_NOTE[mood.level]), ...mood.reasons.map(text => h('div.mood-reason', {}, text)))];
}
async function readMood() {
  if (!state.lab.enabled || !state.projectId || document.hidden) return;
  const before = state.mood.level + state.mood.score;
  state.mood = await request('/lab/madness?project=' + state.projectId).catch(() => ({}));
  if (before === state.mood.level + state.mood.score) return;
  paintMood();
  if (state.selected && state.selected === state.mood.nodeId) inspector();
}
setInterval(readMood, 2000);
function buildLab() {
  run(async () => {
    const made = await request('/lab/home', 'POST', {projectId:state.projectId});
    state.selected = made.router; await refreshNodes();
  }, 'Home lab built. Press Start all; the router needs about two minutes.');
}
function addRouter() {
  if (!state.router.configured) { location.assign('router.html'); return; }
  if (!state.projectId) return snack('Open a project first.', true);
  const existing = state.router.nodes?.[state.projectId];
  if (node(existing)) { state.selected = existing; return draw(); }
  run(async () => {
    const facts = await request('/router/facts').catch(() => null);
    let made;
    try { made = await request(base() + '/nodes', 'POST', {name: facts?.model || 'Asus-router', node_type:'cloud', compute_id:'local', ...spot()}); }
    catch (error) { throw Error('The GNS3 server could not make the bridge to your network. It needs uBridge and, on Windows, Npcap. It said: ' + error.message); }
    state.router = await request('/router/node', 'POST', {projectId:state.projectId, nodeId:made.node_id});
    state.selected = made.node_id; await refreshNodes();
  }, 'Router added to the topology');
}

// ---------- Inspector
function field(label, value, name) { return h('label.field', {}, name ? icon(name, 20) : null, h('span.two', {}, h('span', {}, label), value instanceof Node ? value : h('span', {}, value))); }
// What only a lab Merlin router has: its lab address, the manager app and key sign-in.
function merlinTools(n) {
  const key = h('textarea', {rows:3, placeholder:'ssh-ed25519 AAAA...', 'aria-label':'SSH public key', spellcheck:'false'});
  const allow = h('button.btn.small.tonal.hv', {onclick: () => run(async () => {
    await request('/lab/key', 'POST', {projectId:state.projectId, nodeId:n.node_id, key:key.value}); key.value = '';
  }, 'Key saved on the router. It can sign in over SSH now.')}, icon('key', 18), 'Allow this key');
  return [field('Firmware', 'Asuswrt-Merlin for the RT-BE88U, running as a lab machine', 'router'), field('Address in the lab', h('span.mono', {}, state.lab.router), 'globe'),
    state.lab.manager ? h('a.btn.small.tonal.hv', {href:state.lab.manager, target:'_blank', rel:'noopener'}, icon('router', 18), 'Open the router manager') : null,
    state.lab.routerWeb ? h('a.btn.small.out.hv', {href:state.lab.routerWeb, target:'_blank', rel:'noopener'}, icon('globe', 18), "Open the firmware's own web page") : null,
    field('Allow an SSH key to sign in', key, 'key'), h('div.row', {}, allow),
    h('p.note', {style:'padding:0 8px;margin:0'}, 'Paste the public key the router manager shows, with the router running. Sign-in name: admin.')].filter(Boolean);
}
function inspector() {
  const n = node(state.selected), box = $('properties'), ports = $('ports');
  if (!n) {
    box.replaceChildren(h('p.note', {style:'padding:6px 8px'}, state.pickedLink ? 'A link is selected. Use Delete in the toolbar to remove it.' : 'Select a device to see its properties.'));
    ports.replaceChildren(h('p.note', {style:'padding:6px 8px'}, 'Select a device to see its ports.'));
    return;
  }
  const [label] = STATUS[n.status] || STATUS.stopped, real = isRouter(n), running = n.status === 'started';
  const name = h('input', {value:n.name, maxlength:60, 'aria-label':'Name'});
  name.onchange = () => run(async () => { await request(base() + '/nodes/' + n.node_id, 'PUT', {name:name.value.trim() || n.name}); await refreshNodes(); }, 'Renamed');
  const act = (text, verb, style, glyph) => h('button.btn.small.hv.' + style, {onclick: () => run(async () => { await request(base() + '/nodes/' + n.node_id + '/' + verb, 'POST'); await refreshNodes(); })}, icon(glyph, 18), text);
  box.replaceChildren(...[
    h('div.head', {}, h('span.tile' + (real ? '.real' : ''), {}, icon(iconOf(n), 28)), h('span.two', {}, h('b', {}, n.name), h('small', {}, (real ? 'Asus router on your network' : TYPE[n.node_type] || n.node_type) + ', ' + label.toLowerCase()))),
    field('Name', name), field('Type', TYPE[n.node_type] || n.node_type), field('Console', n.console ? n.console_type + ' on port ' + n.console : 'None', 'term'), field('Server', n.compute_id),
    real ? h('a.btn.small.tonal.hv', {href:'router.html'}, icon('router', 18), 'Open the router screen') : null,
    ...(isMerlin(n) && state.lab.enabled ? merlinTools(n) : []),
    ...(state.mood.present && state.mood.nodeId === n.node_id ? moodCard() : []),
    h('div.row', {}, running ? act('Stop', 'stop', 'fill', 'stop') : act('Start', 'start', 'fill', 'play'), act('Suspend', 'suspend', 'out', 'pause'), act('Reload', 'reload', 'out', 'refresh')),
    h('div.row', {}, h('button.btn.small.danger.hv', {onclick: remove}, icon('trash', 18), 'Delete'))].filter(Boolean));
  const peer = port => { for (const link of state.links) { const ends = link.nodes, at = ends.findIndex(e => e.node_id === n.node_id && e.adapter_number === port.adapter_number && e.port_number === port.port_number); if (at >= 0) return node(ends[1 - at].node_id)?.name || 'another device'; } return ''; };
  ports.replaceChildren(...(n.ports || []).map(port => { const to = peer(port); return h('div.item', {style:'cursor:default;min-height:52px'}, h('span.two', {style:'flex:1'}, h('b', {}, port.name), h('small', {}, to ? 'Linked to ' + to : 'Free')), h('span.badge' + (to ? '.ok' : ''), {}, to ? 'In use' : 'Free')); }), ...(!(n.ports || []).length ? [h('p.note', {style:'padding:6px 8px'}, 'This device has no ports.')] : []));
}
function summary() {
  const rows = state.nodes.map(n => { const dot = h('span.dot', {style:'position:static;border:0;width:10px;height:10px;border-radius:50%;flex:none'}); dot.style.background = (STATUS[n.status] || STATUS.stopped)[1];
    const count = state.links.filter(l => l.nodes.some(e => e.node_id === n.node_id)).length; return h('div.rowline', {}, dot, h('b', {style:'font-weight:500'}, n.name), h('span.sub', {}, TYPE[n.node_type] || n.node_type), h('span.grow'), h('span.sub', {}, count + (count === 1 ? ' link' : ' links'))); });
  $('summary').replaceChildren(...(rows.length ? rows : [h('p.note', {style:'padding:6px'}, 'Nothing to summarise yet.')]));
}

// ---------- Console
let socket = null, socketFor = '';
const decoder = new TextDecoder();
function clean(bytes) { // drop telnet negotiation, then terminal colour codes
  const out = [];
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] !== 255) { out.push(bytes[i]); continue; }
    const command = bytes[i + 1];
    if (command === 250) { while (i < bytes.length && !(bytes[i] === 255 && bytes[i + 1] === 240)) i++; i++; }
    else if (command >= 251 && command <= 254) i += 2; else i += 1;
  }
  return decoder.decode(new Uint8Array(out), {stream:true}).replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, '');
}
function attachConsole() {
  const n = node(state.selected), view = $('console'), want = n && n.status === 'started' && n.console ? n.node_id : '';
  $('send').hidden = !want;
  if (want === socketFor) { if (!want) view.textContent = hint(n); return; }
  socket?.close(); socket = null; socketFor = want;
  if (!want) { view.textContent = hint(n); return; }
  view.textContent = 'Connecting to ' + n.name + '…\n';
  const ws = socket = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + base() + '/nodes/' + n.node_id + '/console/ws');
  ws.binaryType = 'arraybuffer';
  ws.onopen = () => { view.textContent = ''; };
  ws.onmessage = event => {
    const text = typeof event.data === 'string' ? event.data : clean(new Uint8Array(event.data));
    let all = view.textContent + text;
    while (all.includes('\b')) all = all.replace(/[^\n]?\x08/, '');
    view.textContent = all.slice(-20000); view.scrollTop = view.scrollHeight;
  };
  ws.onclose = () => { if (socket === ws) { socket = null; socketFor = ''; view.textContent += '\nConsole closed.'; } };
}
function hint(n) {
  if (!n) return 'Select a running device to open its console.';
  if (isRouter(n)) return n.name + ' is your real router. Its read-only console is on the Router screen.';
  if (!n.console) return n.name + ' has no console.';
  return n.name + ' is ' + (STATUS[n.status] || STATUS.stopped)[0].toLowerCase() + '. Start it to open a console.';
}
$('send').onsubmit = event => { event.preventDefault(); if (socket?.readyState === 1) { socket.send(new TextEncoder().encode($('line').value + '\n')); $('line').value = ''; } };

// ---------- Loading
async function refreshNodes() {
  [state.nodes, state.links] = state.projectId ? await Promise.all(['nodes', 'links'].map(kind => request(base() + '/' + kind))) : [[], []];
  if (!node(state.selected)) state.selected = '';
  if (!state.links.some(l => l.link_id === state.pickedLink)) state.pickedLink = '';
  const project = state.projects.find(p => p.project_id === state.projectId);
  $('title').textContent = project?.name || 'Workspace';
  $('status').textContent = (state.projectId ? state.nodes.length + (state.nodes.length === 1 ? ' node, ' : ' nodes, ') + state.links.length + (state.links.length === 1 ? ' link, ' : ' links, ') : '') + 'GNS3 ' + state.version + ' connected';
  draw();
}
async function openProject(id) {
  await request('/v2/projects/' + id + '/open', 'POST');
  state.projectId = id; state.selected = state.pickedLink = ''; localStorage.setItem('project', id);
  await refreshNodes(); fit(); draw(); library();
}
async function load() {
  try {
    state.version = (await request('/v2/version')).version;
    [state.projects, state.templates, state.router, state.lab] = await Promise.all([request('/v2/projects'), request('/v2/templates'), request('/router/state'), request('/lab/state').catch(() => ({}))]);
    state.online = true;
    if (!state.projects.some(p => p.project_id === state.projectId)) state.projectId = '';
    if (state.projectId) await openProject(state.projectId); else await refreshNodes();
    library();
  } catch (error) {
    state.online = false; state.nodes = []; state.links = [];
    $('status').textContent = 'Controller not connected: ' + error.message;
    draw();
  }
}
function projectList() {
  $('project-list').replaceChildren(...state.projects.map(p => h('button.item.hv', {onclick: () => { $('projects').close(); run(() => openProject(p.project_id)); }},
    h('span.tile', {}, icon('folder', 22)), h('span.two', {style:'flex:1'}, h('b', {}, p.name), h('small', {}, p.status === 'opened' ? 'Open' : 'Closed')), p.project_id === state.projectId ? h('span.badge.ok', {}, 'Current') : null)),
    ...(!state.projects.length ? [h('p.note', {style:'padding:6px'}, 'No projects yet. Create the first one below.')] : []));
}
$('pick').onclick = () => { projectList(); $('projects').showModal(); };
$('projects-close').onclick = () => $('projects').close();
$('create').onsubmit = event => { event.preventDefault(); const name = $('project-name').value.trim(); if (!name) return;
  $('projects').close(); run(async () => { const made = await request('/v2/projects', 'POST', {name}); $('project-name').value = ''; state.projects = await request('/v2/projects'); await openProject(made.project_id); }, 'Project created'); };
for (const button of document.querySelectorAll('[data-all]')) button.onclick = () => run(async () => { await request(base() + '/nodes/' + button.dataset.all, 'POST'); await refreshNodes(); });
$('snapshot').onclick = () => run(async () => { await request(base() + '/snapshots', 'POST', {name:'Workspace ' + new Date().toISOString().slice(0, 19).replace(/:/g, '-')}); }, 'Snapshot saved');
function tool(name) { state.tool = name; state.linkFrom = ''; for (const id of ['select', 'link']) { $('tool-' + id).classList.toggle('on', id === name); $('tool-' + id).setAttribute('aria-pressed', String(id === name)); } draw(); if (name === 'link') snack('Choose the first device to link.'); }
$('tool-select').onclick = () => tool('select');
$('tool-link').onclick = () => tool(state.tool === 'link' ? 'select' : 'link');
$('tool-delete').onclick = remove;
$('tool-fit').onclick = () => { fit(); draw(); };
$('fab').onclick = () => { $('library').scrollIntoView({behavior:'smooth', block:'nearest'}); $('devices').querySelector('button')?.focus(); };
$('search').oninput = () => { library(); draw(); };
document.addEventListener('keydown', event => { if (event.key === 'Escape' && state.tool === 'link') tool('select'); });
setInterval(() => { if (document.hidden || state.busy || state.dragging) return; (state.online ? refreshNodes() : load()).catch(() => { state.online = false; load(); }); }, 3000);
load();
