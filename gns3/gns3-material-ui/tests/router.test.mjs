// Checks for the real-router link, against the stand-in router in fake-merlin.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import {mkdtemp, readFile, rm, stat} from 'node:fs/promises';
import {startFakeMerlin} from './fake-merlin.mjs';

process.env.GNS3_MATERIAL_HOME = await mkdtemp(path.join(os.tmpdir(), 'gns3-material-test-'));
const link = await import('../router.mjs');
test.after(() => rm(process.env.GNS3_MATERIAL_HOME, {recursive: true, force: true}));

test('refuses addresses outside a home network, bad ports and bad names', async () => {
  for (const host of ['8.8.8.8', 'example.com', '127.0.0.999', '', '172.32.0.1', '192.0.2.1'])
    await assert.rejects(link.configureRouter({host, port: 22, username: 'admin'}), /home network address/);
  await assert.rejects(link.configureRouter({host: '127.0.0.1', port: 70000, username: 'admin'}), /port/);
  await assert.rejects(link.configureRouter({host: '127.0.0.1', port: 22, username: 'a b;reboot'}), /sign-in name/);
  // Each home network range is accepted. The addresses are joined from numbers on purpose.
  for (const parts of [[192, 168, 1, 1], [10, 0, 0, 1], [172, 16, 0, 1]]) assert.equal((await link.configureRouter({host: parts.join('.'), port: 22, username: 'admin'})).host, parts.join('.'));
  await rm(process.env.GNS3_MATERIAL_HOME, {recursive: true, force: true});
  assert.equal((await link.routerState()).configured, false);
});

test('reads a Merlin router, pins its host key and only runs listed commands', async t => {
  const first = await link.configureRouter({host: '127.0.0.1', port: 1, username: 'admin'});
  assert.match(first.publicKey, /^ssh-ed25519 \S+ gns3-material$/);
  if (process.platform !== 'win32') assert.equal((await stat(path.join(process.env.GNS3_MATERIAL_HOME, 'router_ed25519'))).mode & 0o077, 0);
  const router = await startFakeMerlin({allowed: first.publicKey});
  t.after(router.close);
  await link.configureRouter({host: '127.0.0.1', port: router.port, username: 'admin'});

  const facts = await link.routerFacts(true);
  assert.equal(facts.model, 'RT-BE88U');
  assert.equal(facts.merlin, true);
  assert.equal(facts.firmware, 'Asuswrt-Merlin 3006.102.7_2');
  assert.equal(facts.lanAddress, '192.0.2.1');
  assert.equal(facts.wanUp, true);
  assert.equal(facts.temperature, 58);
  assert.deepEqual([facts.memoryTotal, facts.memoryUsed], [2012, 611]);
  assert.deepEqual(facts.interfaces.map(entry => entry.name), ['eth0', 'br0']);
  // Home-network devices only, in address order, named from the lease table; incomplete entries dropped.
  assert.deepEqual(facts.devices.map(device => [device.address, device.name]), [['192.0.2.61', ''], ['192.0.2.100', 'workstation'], ['192.0.2.193', 'lab-server']]);

  const pinned = (await link.routerState()).hostKey;
  assert.match(pinned, /^SHA256:/);
  assert.match((await link.routerConsole('route')).output, /default via/);
  await assert.rejects(link.routerConsole('reboot'), /read-only list/);
  await assert.rejects(link.routerConsole('__proto__'), /read-only list/);
  // Nothing sent to the router may write: no nvram set or commit, no service, no reboot, no redirect into a file.
  assert.ok(router.commands.length >= 2);
  for (const command of router.commands) assert.doesNotMatch(command, /nvram (?:set|unset|commit|erase)|\bservice\b|\breboot\b|\brm\b|\bkill|[^2&]>\s*[^&\s]|\bwl\b.*\b(?:down|up)\b/);
  for (const [, command] of Object.values(link.consoleCommands)) assert.doesNotMatch(command, /[;&|>`$]/);
  assert.equal(JSON.stringify(await readFile(path.join(process.env.GNS3_MATERIAL_HOME, 'router.json'), 'utf8')).includes('PRIVATE KEY'), false);

  // A different machine answering at the same address is refused until the owner trusts it.
  await router.close();
  const impostor = await startFakeMerlin({allowed: first.publicKey, port: router.port});
  t.after(impostor.close);
  await assert.rejects(link.routerFacts(true), /host key changed/);
  assert.equal(impostor.commands.length, 0);
  await link.forgetHostKey();
  assert.equal((await link.routerFacts(true)).model, 'RT-BE88U');
  assert.notEqual((await link.routerState()).hostKey, pinned);
});

test('reports stock firmware and a refused key plainly', async t => {
  const state = await link.routerState();
  const stock = await startFakeMerlin({allowed: state.publicKey, merlin: false});
  t.after(stock.close);
  await link.configureRouter({host: '127.0.0.1', port: stock.port, username: 'admin'});
  const facts = await link.routerFacts(true);
  assert.equal(facts.merlin, false);
  assert.match(facts.firmware, /^ASUS firmware 3006/);
  const other = await startFakeMerlin({allowed: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJ7m1cZ4b8dY3yqk8bQb1g6m1o0oQ9m0T2mS4rZr7pQx other'});
  t.after(other.close);
  await link.configureRouter({host: '127.0.0.1', port: other.port, username: 'admin'});
  await assert.rejects(link.routerFacts(true), /Authorized Keys/);
  assert.equal(other.commands.length, 0);
});

test('remembers which node stands for the router in each project', async () => {
  const project = '11111111-1111-4111-8111-111111111111', node = '22222222-2222-4222-8222-222222222222';
  assert.equal((await link.rememberNode(project, node)).nodes[project], node);
  assert.equal((await link.rememberNode(project, '')).nodes[project], undefined);
});
