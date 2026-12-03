// Read-only link to a real Asus router (stock firmware or Asuswrt-Merlin) over SSH.
// Nothing in this module writes to the router: every command is fixed text below.
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir, rename} from 'node:fs/promises';
import ssh2 from 'ssh2';

const {Client, utils} = ssh2;
const home = () => process.env.GNS3_MATERIAL_HOME || path.join(os.homedir(), '.gns3-material');
const configFile = () => path.join(home(), 'router.json');
const keyFile = () => path.join(home(), 'router_ed25519');

const privateV4 = /^(?:10\.(?:\d{1,3}\.){2}\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|127\.(?:\d{1,3}\.){2}\d{1,3})$/;
const userName = /^[A-Za-z_][A-Za-z0-9_.-]{0,31}$/;

// The only commands the console can run. Each one only reads.
export const consoleCommands = {
  uptime: ['Uptime and load', 'uptime'],
  addr: ['Addresses', 'ip -o -4 addr show'],
  route: ['Routes', 'ip -4 route show'],
  bridge: ['Bridges', 'brctl show'],
  mem: ['Memory', 'free'],
  disk: ['Storage', 'df -h'],
  arp: ['Neighbours', 'head -n 100000 /proc/net/arp'],
  netdev: ['Traffic counters', 'head -n 100000 /proc/net/dev'],
};

const factScript = [
  'm(){ echo "@@$1"; }',
  'm nvram; for k in productid firmver buildno extendno lan_ipaddr lan_netmask wan0_state_t wan0_proto wan0_ipaddr; do echo "$k=$(nvram get $k 2>/dev/null)"; done',
  'm merlin; test -f /usr/sbin/helper.sh && echo yes || echo no',
  'm uname; uname -srm',
  'm uptime; head -n 100000 /proc/uptime',
  'm load; head -n 100000 /proc/loadavg',
  "m mem; grep -E '^(MemTotal|MemAvailable|MemFree):' /proc/meminfo",
  'm temp; head -n 100000 /sys/class/thermal/thermal_zone0/temp 2>/dev/null',
  'm addr; ip -o -4 addr show 2>/dev/null',
  'm leases; head -n 100000 /var/lib/misc/dnsmasq.leases 2>/dev/null',
  'm arp; head -n 100000 /proc/net/arp 2>/dev/null',
  'm end',
].join('\n');

async function readConfig() {
  try { return JSON.parse(await readFile(configFile(), 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return {}; throw error; }
}
async function writeConfig(config) {
  await mkdir(home(), {recursive: true, mode: 0o700});
  const draft = configFile() + '.new';
  await writeFile(draft, JSON.stringify(config, null, 1), {mode: 0o600});
  await rename(draft, configFile());
}

// ssh2 sometimes writes an ed25519 key its own parser rejects, so read each one back.
async function keyPair() {
  try {
    const privateKey = await readFile(keyFile(), 'utf8');
    return {privateKey, publicKey: await readFile(keyFile() + '.pub', 'utf8')};
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  for (let attempt = 0; attempt < 50; attempt++) {
    const pair = utils.generateKeyPairSync('ed25519', {comment: 'gns3-material'});
    if (utils.parseKey(pair.private) instanceof Error) continue;
    await mkdir(home(), {recursive: true, mode: 0o700});
    await writeFile(keyFile(), pair.private, {mode: 0o600});
    await writeFile(keyFile() + '.pub', pair.public.trim() + '\n', {mode: 0o644});
    return {privateKey: pair.private, publicKey: pair.public.trim() + '\n'};
  }
  throw Error('Could not make an SSH key.');
}

export async function routerState() {
  const config = await readConfig();
  const configured = Boolean(config.host && config.username);
  return {
    configured, host: config.host || '', port: config.port || 22, username: config.username || '',
    hostKey: config.hostKey || '', nodes: config.nodes || {},
    publicKey: configured ? (await keyPair()).publicKey.trim() : '',
    commands: Object.entries(consoleCommands).map(([id, [label]]) => ({id, label})),
  };
}

export async function configureRouter({host, port = 22, username}) {
  host = String(host || '').trim(); username = String(username || '').trim(); port = Number(port);
  if (!privateV4.test(host) || host.split('.').some(part => Number(part) > 255)) throw Error('Enter the router\'s home network address: the one that opens its own web page.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Enter a port from 1 to 65535.');
  if (!userName.test(username)) throw Error('Enter the router sign-in name.');
  const config = await readConfig();
  const moved = config.host !== host || config.port !== port;
  await writeConfig({...config, host, port, username, hostKey: moved ? '' : config.hostKey || ''});
  await keyPair();
  return routerState();
}

export async function forgetHostKey() {
  const config = await readConfig();
  await writeConfig({...config, hostKey: ''});
  return routerState();
}

export async function rememberNode(projectId, nodeId) {
  const config = await readConfig();
  const nodes = {...config.nodes};
  if (nodeId) nodes[projectId] = nodeId; else delete nodes[projectId];
  await writeConfig({...config, nodes});
  return routerState();
}

async function run(command) {
  const config = await readConfig();
  if (!config.host || !config.username) throw Error('Set up the router connection first.');
  const {privateKey} = await keyPair();
  let seen = '';
  const output = await new Promise((resolve, reject) => {
    const client = new Client();
    const timer = setTimeout(() => { client.destroy(); reject(Error('The router did not answer in time.')); }, 15000);
    const fail = error => { clearTimeout(timer); client.end(); reject(error); };
    client.on('ready', () => client.exec(command, (error, stream) => {
      if (error) return fail(error);
      const chunks = []; let size = 0;
      stream.on('data', chunk => { size += chunk.length; if (size <= 262144) chunks.push(chunk); });
      stream.stderr.on('data', chunk => { size += chunk.length; if (size <= 262144) chunks.push(chunk); });
      stream.on('close', () => { clearTimeout(timer); client.end(); resolve(Buffer.concat(chunks).toString('utf8')); });
    }));
    client.on('error', error => {
      if (seen && config.hostKey && seen !== config.hostKey) return fail(Error('The router\'s host key changed. If you reset or replaced the router, choose Trust new host key.'));
      if (error.level === 'client-authentication') return fail(Error('The router refused this app\'s key. Paste the public key into Administration, System, Authorized Keys on the router, then Apply.'));
      fail(Error(error.code === 'ECONNREFUSED' ? 'The router refused the connection. Turn on SSH (LAN only) in Administration, System.' : error.code === 'ETIMEDOUT' || error.level === 'client-timeout' ? 'No answer from that address.' : 'Could not reach the router: ' + error.message));
    });
    client.connect({
      host: config.host, port: config.port || 22, username: config.username, privateKey,
      readyTimeout: 8000, tryKeyboard: false,
      hostVerifier: key => {
        seen = 'SHA256:' + createHash('sha256').update(key).digest('base64').replace(/=+$/, '');
        return !config.hostKey || config.hostKey === seen;
      },
    });
  });
  if (!config.hostKey && seen) await writeConfig({...await readConfig(), hostKey: seen});
  return output;
}

export function parseFacts(text) {
  const part = {}; let name = '';
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('@@')) { name = line.slice(2); part[name] = []; }
    else if (name && line.trim()) part[name].push(line);
  }
  if (!part.end) throw Error('The router gave an incomplete answer.');
  const nvram = Object.fromEntries((part.nvram || []).map(line => { const at = line.indexOf('='); return [line.slice(0, at), line.slice(at + 1)]; }));
  const merlin = part.merlin?.[0] === 'yes';
  const memory = Object.fromEntries((part.mem || []).map(line => { const [key, value] = line.split(/:\s+/); return [key, Math.round(parseInt(value, 10) / 1024)]; }));
  const names = new Map();
  for (const line of part.leases || []) { const [, mac, address, name] = line.split(/\s+/); if (address) names.set(address, {mac, name: name === '*' ? '' : name}); }
  const devices = [];
  for (const line of (part.arp || []).slice(1)) {
    const [address, , flags, mac, , device] = line.split(/\s+/);
    if (flags === '0x0' || !mac || mac === '00:00:00:00:00:00' || !/^br/.test(device || '')) continue;
    devices.push({address, mac, name: names.get(address)?.name || ''});
  }
  devices.sort((a, b) => a.address.split('.').reduce((n, p) => n * 256 + Number(p), 0) - b.address.split('.').reduce((n, p) => n * 256 + Number(p), 0));
  const interfaces = (part.addr || []).map(line => { const [, name, , address] = line.split(/\s+/); return {name, address}; }).filter(entry => entry.name !== 'lo');
  const total = memory.MemTotal || 0, free = memory.MemAvailable ?? memory.MemFree ?? 0;
  const version = [nvram.firmver?.replace(/\./g, ''), nvram.buildno].filter(Boolean).join('.') + (nvram.extendno ? '_' + nvram.extendno : '');
  const celsius = Number(part.temp?.[0]);
  return {
    model: nvram.productid || 'Asus router', merlin, firmware: (merlin ? 'Asuswrt-Merlin ' : 'ASUS firmware ') + version,
    kernel: part.uname?.[0] || '', lanAddress: nvram.lan_ipaddr || '', lanMask: nvram.lan_netmask || '',
    wanUp: nvram.wan0_state_t === '2', wanProtocol: nvram.wan0_proto || '', wanAddress: nvram.wan0_ipaddr || '',
    uptimeSeconds: Math.round(Number(part.uptime?.[0]?.split(' ')[0]) || 0),
    load: Number(part.load?.[0]?.split(' ')[0]) || 0,
    memoryTotal: total, memoryUsed: Math.max(0, total - free),
    temperature: Number.isFinite(celsius) && celsius > 0 ? Math.round(celsius > 1000 ? celsius / 1000 : celsius) : null,
    interfaces, devices, readAt: new Date().toISOString(),
  };
}

let cache = null;
export async function routerFacts(fresh = false) {
  if (!fresh && cache && Date.now() - cache.at < 5000) return cache.facts;
  const facts = parseFacts(await run(factScript));
  cache = {at: Date.now(), facts};
  return facts;
}

export async function routerConsole(id) {
  if (!Object.hasOwn(consoleCommands, id)) throw Error('That command is not on the read-only list.');
  const [, command] = consoleCommands[id];
  return {command, output: await run(command)};
}
