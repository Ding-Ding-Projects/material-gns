// Home lab: a lab machine that runs the Asuswrt-Merlin firmware, the networks around it and a
// "Brother's computer" behind it. Only the hosted build with compose.home-lab.yaml turns this on.
// Everything here acts on lab devices inside GNS3, never on a real router.
import net from 'node:net';
import http from 'node:http';
import dns from 'node:dns';

const enabled = process.env.GNS3_HOME_LAB === '1';
const controller = new URL(process.env.GNS3_CONTROLLER || 'http://controller:3080');
const lan = process.env.LAB_LAN || '198.18.50.0/24';
const routerAddress = process.env.LAB_ROUTER || '198.18.50.1';
const uuid = /^[0-9a-fA-F-]{36}$/;
const publicKey = /^(?:ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp(?:256|384|521)) [A-Za-z0-9+/]{40,1400}={0,2}(?: [A-Za-z0-9_@.+-]{1,64})?$/;
const MERLIN = 'Asus Merlin RT-BE88U (firmware)', BROTHER = "Brother's computer";

const fail = (message, status = 400) => Object.assign(Error(message), {status});
async function api(path, method = 'GET', body) {
  const response = await fetch(controller.origin + '/v2' + path, {method, body: body ? JSON.stringify(body) : undefined,
    headers: {'Content-Type': 'application/json'}, redirect: 'error', signal: AbortSignal.timeout(60000)});
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw fail(data?.message || 'The GNS3 server refused the request.', 502);
  return data;
}

const number = address => address.split('.').reduce((sum, part) => sum * 256 + Number(part), 0);
function inside(address, range) {
  const [start, bits] = range.split('/');
  const size = 2 ** (32 - Number(bits));
  return Math.floor(number(address) / size) === Math.floor(number(start) / size);
}

const templates = [
  {name: MERLIN, template_type: 'qemu', compute_id: 'local', category: 'router', symbol: ':/symbols/router.svg',
    default_name_format: 'Merlin-router-{0}', qemu_path: '/usr/bin/qemu-system-aarch64', platform: 'aarch64', ram: 512, cpus: 2,
    hda_disk_image: 'merlin-rt-be88u.qcow2', hda_disk_interface: 'virtio', kernel_image: 'merlin-vmlinuz', initrd: 'merlin-initrd.img',
    kernel_command_line: 'root=/dev/vda rw init=/sbin/lab-init console=ttyAMA0 panic=5 net.ifnames=0 lab.lan=' + routerAddress,
    options: '-machine virt,accel=kvm -cpu host', adapters: 4, adapter_type: 'virtio-net-pci', console_type: 'telnet', linked_clone: true,
    // With automatic WAN detection off, this model's first port is WAN and the others are LAN.
    custom_adapters: [{adapter_number: 0, port_name: 'WAN'}, {adapter_number: 1, port_name: 'LAN 1'}, {adapter_number: 2, port_name: 'LAN 2'}, {adapter_number: 3, port_name: 'LAN 3'}]},
  {name: BROTHER, template_type: 'vpcs', compute_id: 'local', category: 'guest', symbol: ':/symbols/vpcs_guest.svg', default_name_format: 'Brothers-computer-{0}'},
];

export async function ensureTemplates() {
  if (!enabled) return;
  const existing = await api('/templates');
  for (const template of templates) {
    const old = existing.find(entry => entry.name === template.name);
    // An older installation may still hold a template with other port names.
    if (!old) await api('/templates', 'POST', template);
    else if (JSON.stringify(old.custom_adapters || []) !== JSON.stringify(template.custom_adapters || [])) await api('/templates/' + old.template_id, 'PUT', template);
  }
}

export function labState() {
  return {enabled, router: routerAddress, manager: process.env.LAB_MANAGER_URL || '', routerWeb: process.env.LAB_ROUTER_WEB_URL || '', managerAddress: lan.replace(/\d+\/\d+$/, '10')};
}

const merlinNode = node => node.node_type === 'qemu' && node.properties?.kernel_image === 'merlin-vmlinuz';

// Builds the whole lab in one project:  Internet - Merlin router - switch - Brother's computer, with the router manager on the switch.
export async function buildHomeLab(projectId) {
  if (!enabled) throw fail('The home lab is not part of this installation.', 404);
  if (!uuid.test(projectId || '')) throw fail('Open a project first.');
  await ensureTemplates();
  const [all, nodes, cards] = await Promise.all([api('/templates'), api(`/projects/${projectId}/nodes`), api('/compute/network/interfaces')]);
  if (nodes.some(merlinNode)) throw fail('This project already has a Merlin router.');
  const card = wanted => cards.find(entry => entry.ip_address && entry.name !== 'lo' && inside(entry.ip_address, lan) === wanted)?.name;
  const internet = card(false), home = card(true);
  if (!internet || !home) throw fail('The GNS3 server is missing a lab network. Deploy with compose.home-lab.yaml.', 502);
  const template = (name, type) => all.find(entry => name ? entry.name === name : entry.builtin && entry.template_type === type);
  const left = Math.min(0, ...nodes.map(entry => entry.x)), top = nodes.length ? Math.max(...nodes.map(entry => entry.y)) + 140 : 60;
  const at = (column, row) => ({x: left + 60 + column * 170, y: top + row * 110});
  const made = [];
  const keep = async pending => { const node = await pending; made.push(node.node_id); return node; };
  const create = (name, type, place, properties) => keep(api(`/projects/${projectId}/nodes`, 'POST', {name, node_type: type, compute_id: 'local', ...place, properties}));
  const cloud = (name, port, place) => create(name, 'cloud', place, {ports_mapping: [{interface: port, name: port, port_number: 0, type: 'ethernet'}]});
  const from = (entry, place) => keep(api(`/projects/${projectId}/templates/${entry.template_id}`, 'POST', {...place, compute_id: 'local'}));
  const rename = (node, name) => api(`/projects/${projectId}/nodes/${node.node_id}`, 'PUT', {name});
  const link = (a, b) => api(`/projects/${projectId}/links`, 'POST', {nodes: [a, b].map(([node, adapter, port]) => ({node_id: node.node_id, adapter_number: adapter, port_number: port}))});
  try {
    const outside = await cloud('Internet', internet, at(0, 1));
    const router = await rename(await from(template(MERLIN), at(1, 1)), 'Merlin-router');
    const lanSwitch = await rename(await from(template('', 'ethernet_switch'), at(2, 1)), 'Home-switch');
    // The computer asks for an address again and again, because the router needs about two minutes to start.
    const brother = await create('Brothers-computer', 'vpcs', at(3, 0), {startup_script: 'set pcname Brother-PC\n' + 'ip dhcp\n'.repeat(14)});
    const manager = await cloud('Router-manager', home, at(3, 2));
    await link([outside, 0, 0], [router, 0, 0]);
    await link([router, 1, 0], [lanSwitch, 0, 0]);
    await link([brother, 0, 0], [lanSwitch, 0, 1]);
    await link([manager, 0, 0], [lanSwitch, 0, 2]);
    return {router: router.node_id, brother: brother.node_id};
  } catch (error) {
    // Leave nothing half built behind.
    for (const id of made) await api(`/projects/${projectId}/nodes/${id}`, 'DELETE').catch(() => {});
    throw error;
  }
}

// Types a line on a lab machine's console and waits for its end mark.
function consoleRun(port, line, mark) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, controller.hostname);
    let seen = '';
    const timer = setTimeout(() => { socket.destroy(); reject(fail('The router console did not answer. Start the router and wait until it has finished starting.', 504)); }, 20000);
    socket.on('connect', () => { socket.write('\r'); setTimeout(() => socket.write(line + '\r'), 600); });
    socket.on('data', chunk => {
      seen = (seen + chunk.toString('latin1')).slice(-4000);
      if (seen.includes(mark)) { clearTimeout(timer); socket.end(); resolve(); }
    });
    socket.on('error', () => { clearTimeout(timer); reject(fail('Could not open the router console.', 502)); });
  });
}

// Lets one SSH public key sign in to a lab Merlin router, for example the key of the router manager.
export async function authorizeKey(projectId, nodeId, key) {
  if (!enabled) throw fail('The home lab is not part of this installation.', 404);
  key = String(key || '').trim().replace(/\s+/g, ' ');
  if (!uuid.test(projectId || '') || !uuid.test(nodeId || '')) throw fail('Select the Merlin router first.');
  if (!publicKey.test(key)) throw fail('Paste one SSH public key: the line that starts with ssh-ed25519 or ssh-rsa.');
  const node = await api(`/projects/${projectId}/nodes/${nodeId}`);
  if (!merlinNode(node)) throw fail('That device is not a lab Merlin router.');
  if (node.status !== 'started' || !node.console) throw fail('Start the router first.');
  const line = `k='${key}'; o="$(nvram get sshd_authkeys)"; case "$o" in *"$k"*) ;; *) nvram set sshd_authkeys="$(printf '%s\\n%s' "$o" "$k" | sed '/^$/d')" ;; esac; `
    + `nvram set sshd_enable=2; nvram commit; service restart_sshd; echo LAB-KEY-''SAVED`;
  await consoleRun(node.console, line, 'LAB-KEY-SAVED');
  return {saved: true, address: routerAddress};
}
// ---------- The firmware's own web page
// The firmware only answers a browser that addresses it by its own address, and that protection is left
// alone. This pass-through presents the router's address for a browser that comes in through the tunnel.
export function startRouterWeb(port = Number(process.env.LAB_ROUTER_WEB_PORT) || 8081) {
  if (!enabled) return null;
  const server = http.createServer((req, res) => {
    const local = req.headers.host || '';
    if (!/^127\.0\.0\.1:\d{1,5}$/.test(local)) { res.writeHead(403).end(); return; }
    const headers = {...req.headers, host: routerAddress};
    for (const name of ['referer', 'origin']) if (headers[name]) headers[name] = headers[name].replace('http://' + local, 'http://' + routerAddress);
    const upstream = http.request({host: routerAddress, port: 80, method: req.method, path: req.url, headers}, answer => {
      const out = {...answer.headers};
      if (out.location) out.location = out.location.replace('http://' + routerAddress, 'http://' + local);
      res.writeHead(answer.statusCode, out);
      answer.pipe(res);
    });
    upstream.setTimeout(20000, () => upstream.destroy());
    upstream.on('error', () => {
      if (!res.headersSent) res.writeHead(502, {'Content-Type': 'text/plain; charset=utf-8'});
      res.end('The lab router is not answering. Start it and wait until it has finished starting.');
    });
    req.pipe(upstream);
  });
  server.listen(port, '0.0.0.0');
  return server;
}

// ---------- Brother madness meter
// A live reading of how Brother's computer is being treated: is it on, is its path to the router whole,
// does the router answer, and do name lookups get through the router to the internet. Trouble makes the
// score climb for as long as it lasts; it comes down slowly once things work again.
const LEVELS = [[95, 'nuclear', 'Nuclear'], [75, 'furious', 'Furious'], [50, 'mad', 'Mad'], [25, 'annoyed', 'Annoyed'], [0, 'calm', 'Calm']];
const moods = new Map();
let lastProbe = {at: 0, value: null};

async function probe() {
  if (Date.now() - lastProbe.at < 1500 && lastProbe.value) return lastProbe.value;
  const web = await new Promise(resolve => {
    const began = Date.now(), socket = net.connect(80, routerAddress);
    socket.setTimeout(1200);
    socket.on('connect', () => { socket.destroy(); resolve(Date.now() - began); });
    socket.on('timeout', () => { socket.destroy(); resolve(null); });
    socket.on('error', () => resolve(null));
  });
  let lookup = null, captured = false;
  if (web !== null) {
    const resolver = new dns.promises.Resolver({timeout: 1200, tries: 1});
    resolver.setServers([routerAddress]);
    const began = Date.now();
    // A name that cannot exist: the internet says "no such name"; a router with no internet answers with itself.
    try { await resolver.resolve4(`lab-${began}.example.com`); captured = true; }
    catch (error) { if (error.code === 'ENOTFOUND' || error.code === 'ENODATA') lookup = Date.now() - began; }
  }
  lastProbe = {at: Date.now(), value: {web, lookup, captured}};
  return lastProbe.value;
}

// What the lab says right now: a target score from 0 to 100 and the plain reasons for it.
export function moodTarget(nodes, links, reading) {
  const brother = nodes.find(node => /^brothers?-computer/i.test(node.name));
  if (!brother) return {present: false};
  if (brother.status !== 'started') return {present: true, nodeId: brother.node_id, asleep: true, target: 0, reasons: ["Brother's computer is off."]};
  const router = nodes.find(merlinNode);
  const mine = links.filter(link => link.nodes.some(end => end.node_id === brother.node_id));
  const wan = router && links.find(link => link.nodes.some(end => end.node_id === router.node_id && end.adapter_number === 0));
  const cut = !mine.length ? "Brother's computer is not plugged in."
    : mine.some(link => link.suspend) ? "Brother's link is paused."
    : !router ? 'There is no router.'
    : router.status !== 'started' ? 'The router is off.'
    : !wan || wan.suspend ? "The router's internet cable is out." : '';
  if (cut) return {present: true, nodeId: brother.node_id, target: 100, reasons: [cut, 'No internet for him.']};
  const reasons = [];
  let target;
  if (reading.web === null) { target = 90; reasons.push('The router is not answering.'); }
  else if (reading.lookup === null) { target = 80; reasons.push(`The router answers in ${reading.web} ms.`, reading.captured ? 'The router has no internet: it answers every name with itself.' : 'Name lookups through the router fail.'); }
  else {
    target = reading.lookup > 400 ? 45 : 5 + Math.min(20, Math.round(reading.lookup / 10));
    reasons.push(`The router answers in ${reading.web} ms.`, `Name lookups through the router take ${reading.lookup} ms.`);
  }
  // Delay and loss that someone set on his link count too.
  for (const link of mine) {
    const delay = Number(link.filters?.delay?.[0]) || 0, loss = Number(link.filters?.packet_loss?.[0]) || 0;
    if (delay) { target += delay / 5; reasons.push(`His link is slowed by ${delay} ms.`); }
    if (loss) { target += loss * 2; reasons.push(`His link drops ${loss}% of packets.`); }
  }
  return {present: true, nodeId: brother.node_id, target: Math.min(100, Math.round(target)), reasons};
}

// Moves the score toward the target: fast up, slow down.
export function moodStep(score, target, seconds) {
  return target > score ? Math.min(target, score + 6 * seconds) : Math.max(target, score - 2 * seconds);
}

export async function madness(projectId) {
  if (!enabled) throw fail('The home lab is not part of this installation.', 404);
  if (!uuid.test(projectId || '')) throw fail('Open a project first.');
  const [nodes, links] = await Promise.all([api(`/projects/${projectId}/nodes`), api(`/projects/${projectId}/links`)]);
  const state = moodTarget(nodes, links, nodes.some(merlinNode) ? await probe() : {web: null, lookup: null});
  if (!state.present) { moods.delete(projectId); return state; }
  const now = Date.now(), before = moods.get(projectId) || {score: state.target, at: now};
  const score = state.asleep ? 0 : moodStep(before.score, state.target, Math.min(10, (now - before.at) / 1000));
  moods.set(projectId, {score, at: now});
  const [, level, label] = state.asleep ? [0, 'asleep', 'Asleep'] : LEVELS.find(([floor]) => score >= floor);
  if (score >= 50) state.reasons.push('His expectations are sky high: even an atom growing wrong will start a war.');
  return {present: true, nodeId: state.nodeId, score: Math.round(score), target: state.target, level, label, reasons: state.reasons};
}
