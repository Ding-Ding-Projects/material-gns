// The home lab builder and key route, against a stand-in GNS3 server and a stand-in device console.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';

const project = '11111111-1111-4111-8111-111111111111';
const fake = {nodes: [], links: [], templates: [{template_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Ethernet switch', template_type: 'ethernet_switch', builtin: true}], failLinks: false, typed: ''};
let count = 0;
const id = () => `22222222-2222-4222-8222-${String(++count).padStart(12, '0')}`;

// The console of a lab router: it answers the end mark once the typed line has run.
const consoleServer = net.createServer(socket => socket.on('data', chunk => {
  fake.typed += chunk.toString('latin1');
  if (fake.typed.includes("LAB-KEY-''SAVED")) socket.write('LAB-KEY-SAVED\r\n');
}));
await new Promise(resolve => consoleServer.listen(0, '127.0.0.1', resolve));

const server = http.createServer(async (req, res) => {
  let text = '';
  for await (const chunk of req) text += chunk;
  const data = text ? JSON.parse(text) : {};
  const send = (status, body) => res.writeHead(status, {'Content-Type': 'application/json'}).end(body === undefined ? '' : JSON.stringify(body));
  const route = req.method + ' ' + req.url.replace('/v2', '');
  const node = fake.nodes.find(entry => route.endsWith('/nodes/' + entry.node_id));
  if (route === 'GET /templates') return send(200, fake.templates);
  if (req.method === 'PUT' && route.startsWith('/templates/')) return send(200, data);
  if (route === 'POST /templates') { fake.templates.push({...data, template_id: id(), builtin: false}); return send(201, fake.templates.at(-1)); }
  if (route === 'GET /compute/network/interfaces') return send(200, [{name: 'lo', ip_address: '127.0.0.1'}, {name: 'eth0', ip_address: '203.0.113.7'}, {name: 'eth1', ip_address: '198.18.50.11'}]);
  if (route === `GET /projects/${project}/nodes`) return send(200, fake.nodes);
  if (route === `POST /projects/${project}/nodes`) { fake.nodes.push({...data, node_id: id(), status: 'stopped'}); return send(201, fake.nodes.at(-1)); }
  const made = /^POST \/projects\/[^/]+\/templates\/(.+)$/.exec(route);
  if (made) {
    const template = fake.templates.find(entry => entry.template_id === made[1]);
    fake.nodes.push({node_id: id(), name: template.name, node_type: template.template_type, status: 'stopped', x: data.x, y: data.y,
      properties: template.kernel_image ? {kernel_image: template.kernel_image} : {}});
    return send(201, fake.nodes.at(-1));
  }
  if (node && req.method === 'PUT') { Object.assign(node, data); return send(200, node); }
  if (node && req.method === 'GET') return send(200, node);
  if (node && req.method === 'DELETE') { fake.nodes.splice(fake.nodes.indexOf(node), 1); return send(204); }
  if (route === `POST /projects/${project}/links`) {
    if (fake.failLinks) return send(409, {message: 'Port is busy'});
    fake.links.push(data); return send(201, data);
  }
  send(404, {message: 'not in the stand-in: ' + route});
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

process.env.GNS3_HOME_LAB = '1';
process.env.GNS3_CONTROLLER = 'http://127.0.0.1:' + server.address().port;
const {buildHomeLab, authorizeKey, ensureTemplates, labState} = await import('../home-lab.mjs');
const byName = name => fake.nodes.find(entry => entry.name === name);
const key = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExampleExampleExampleExampleExampleExampleExa lab@test';

test.after(() => { server.close(); consoleServer.close(); });

test('builds the whole home lab with the right ports', async () => {
  const made = await buildHomeLab(project);
  assert.deepEqual(fake.nodes.map(entry => entry.name).sort(), ['Brothers-computer', 'Home-switch', 'Internet', 'Merlin-router', 'Router-manager']);
  assert.equal(made.router, byName('Merlin-router').node_id);
  // The internet side goes on the network card outside the lab range, the manager on the one inside it.
  assert.equal(byName('Internet').properties.ports_mapping[0].interface, 'eth0');
  assert.equal(byName('Router-manager').properties.ports_mapping[0].interface, 'eth1');
  assert.match(byName('Brothers-computer').properties.startup_script, /ip dhcp/);
  const ends = fake.links.map(link => link.nodes.map(end => `${fake.nodes.find(entry => entry.node_id === end.node_id).name}:${end.adapter_number}/${end.port_number}`).join(' - '));
  assert.deepEqual(ends, ['Internet:0/0 - Merlin-router:0/0', 'Merlin-router:1/0 - Home-switch:0/0', 'Brothers-computer:0/0 - Home-switch:0/1', 'Router-manager:0/0 - Home-switch:0/2']);
  assert.equal(fake.templates.filter(entry => !entry.builtin).length, 2);
  await ensureTemplates();
  assert.equal(fake.templates.filter(entry => !entry.builtin).length, 2, 'templates are made once');
});

test('refuses a second Merlin router in one project', async () => {
  await assert.rejects(buildHomeLab(project), /already has a Merlin router/);
  await assert.rejects(buildHomeLab('not-a-project'), /Open a project first/);
});

test('leaves nothing behind when a step fails', async () => {
  fake.nodes.length = 0; fake.links.length = 0; fake.failLinks = true;
  await assert.rejects(buildHomeLab(project), /Port is busy/);
  assert.equal(fake.nodes.length, 0);
  fake.failLinks = false;
});

test('saves a public key through the router console, and only a public key', async () => {
  const router = (await buildHomeLab(project)).router;
  const other = byName('Brothers-computer').node_id;
  await assert.rejects(authorizeKey(project, router, key), /Start the router first/);
  Object.assign(byName('Merlin-router'), {status: 'started', console: consoleServer.address().port});
  for (const bad of ["ssh-ed25519 AAAA'; reboot; '", 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExampleExampleExampleExampleExampleExampleExa $(reboot)', '-----BEGIN OPENSSH PRIVATE KEY-----', ''])
    await assert.rejects(authorizeKey(project, router, bad), /Paste one SSH public key/);
  await assert.rejects(authorizeKey(project, other, key), /not a lab Merlin router/);
  assert.equal(fake.typed, '', 'nothing was typed for a refused request');
  assert.deepEqual(await authorizeKey(project, router, key), {saved: true, address: labState().router});
  assert.ok(fake.typed.includes(`k='${key}'`) && fake.typed.includes('nvram commit'));
});

test('reads the madness target from the lab and moves the score fast up, slow down', async () => {
  const {moodTarget, moodStep} = await import('../home-lab.mjs');
  const pc = {node_id: 'b', name: 'Brothers-computer', node_type: 'vpcs', status: 'started'};
  const router = {node_id: 'r', name: 'Merlin-router', node_type: 'qemu', status: 'started', properties: {kernel_image: 'merlin-vmlinuz'}};
  const links = [{nodes: [{node_id: 'b', adapter_number: 0}, {node_id: 's', adapter_number: 0}]}, {nodes: [{node_id: 'r', adapter_number: 0}, {node_id: 'i', adapter_number: 0}]}];
  const good = {web: 3, lookup: 20, captured: false};
  assert.deepEqual(moodTarget([router], links, good), {present: false});
  assert.equal(moodTarget([{...pc, status: 'stopped'}, router], links, good).asleep, true);
  assert.equal(moodTarget([pc, router], links, good).target, 7);
  assert.equal(moodTarget([pc, router], links, {web: 3, lookup: 900}).target, 45);
  assert.equal(moodTarget([pc, router], links, {web: 3, lookup: null, captured: true}).target, 80);
  assert.equal(moodTarget([pc, router], links, {web: null, lookup: null}).target, 90);
  assert.equal(moodTarget([pc, {...router, status: 'stopped'}], links, good).target, 100);
  assert.equal(moodTarget([pc, router], [links[0]], good).target, 100, 'no internet cable on the router');
  assert.equal(moodTarget([pc, router], [links[1]], good).target, 100, 'his computer is unplugged');
  assert.equal(moodTarget([pc, router], [{...links[0], filters: {delay: [100, 0], packet_loss: [10]}}, links[1]], good).target, 47);
  assert.equal(moodStep(10, 100, 5), 40);
  assert.equal(moodStep(100, 5, 5), 90);
  assert.equal(moodStep(98, 100, 5), 100);
});
