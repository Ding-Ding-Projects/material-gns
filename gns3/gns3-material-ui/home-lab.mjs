// Home lab: a lab machine that runs the Asuswrt-Merlin firmware, the networks around it and a
// "Brother's computer" behind it. Only the hosted build with compose.home-lab.yaml turns this on.
// Everything here acts on lab devices inside GNS3, never on a real router.
import net from 'node:net';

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
    custom_adapters: [{adapter_number: 0, port_name: 'LAN 1'}, {adapter_number: 1, port_name: 'WAN'}, {adapter_number: 2, port_name: 'LAN 2'}, {adapter_number: 3, port_name: 'LAN 3'}]},
  {name: BROTHER, template_type: 'vpcs', compute_id: 'local', category: 'guest', symbol: ':/symbols/vpcs_guest.svg', default_name_format: 'Brothers-computer-{0}'},
];

export async function ensureTemplates() {
  if (!enabled) return;
  const existing = await api('/templates');
  for (const template of templates) if (!existing.some(entry => entry.name === template.name)) await api('/templates', 'POST', template);
}

export function labState() {
  return {enabled, router: routerAddress, manager: process.env.LAB_MANAGER_URL || '', managerAddress: lan.replace(/\d+\/\d+$/, '10')};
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
    await link([outside, 0, 0], [router, 1, 0]);
    await link([router, 0, 0], [lanSwitch, 0, 0]);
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
