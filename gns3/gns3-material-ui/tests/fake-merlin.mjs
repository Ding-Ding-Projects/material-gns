// A stand-in Asuswrt-Merlin router for tests: an SSH server that answers the app's fixed commands.
// It models an RT-BE88U on Asuswrt-Merlin 3006. Addresses and device names are made up.
import {timingSafeEqual} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import ssh2 from 'ssh2';

const {Server, utils} = ssh2;
const facts = ({merlin}) => `@@nvram
productid=RT-BE88U
firmver=3.0.0.6
buildno=102.7
extendno=2
lan_ipaddr=192.0.2.1
lan_netmask=255.255.255.0
wan0_state_t=2
wan0_proto=dhcp
wan0_ipaddr=203.0.113.24
@@merlin
${merlin ? 'yes' : 'no'}
@@uname
Linux 4.19.294 aarch64
@@uptime
1051320.52 4100000.10
@@load
0.21 0.18 0.16 1/180 4321
@@mem
MemTotal:        2060288 kB
MemFree:         1128448 kB
MemAvailable:    1434624 kB
@@temp
58
@@addr
1: lo    inet 127.0.0.1/8 scope host lo
2: eth0    inet 203.0.113.24/22 brd 203.0.115.255 scope global eth0
9: br0    inet 192.0.2.1/24 brd 192.0.2.255 scope global br0
@@leases
86400 02:00:00:00:00:10 192.0.2.100 workstation 01:02:00:00:00:00:10
86400 02:00:00:00:00:c1 192.0.2.193 lab-server *
86400 02:00:00:00:00:3d 192.0.2.61 * *
@@arp
IP address       HW type     Flags       HW address            Mask     Device
192.0.2.193   0x1         0x2         02:00:00:00:00:c1     *        br0
192.0.2.100   0x1         0x2         02:00:00:00:00:10     *        br0
192.0.2.61    0x1         0x2         02:00:00:00:00:3d     *        br0
192.0.2.77    0x1         0x0         00:00:00:00:00:00     *        br0
203.0.113.1      0x1         0x2         02:00:00:00:00:fe     *        eth0
@@end
`;
const answers = {
  uptime: ' 19:49:12 up 12 days,  4:02,  load average: 0.21, 0.18, 0.16\n',
  'ip -o -4 addr show': '2: eth0    inet 203.0.113.24/22 brd 203.0.115.255 scope global eth0\n9: br0    inet 192.0.2.1/24 brd 192.0.2.255 scope global br0\n',
  'ip -4 route show': 'default via 203.0.113.1 dev eth0\n192.0.2.0/24 dev br0 scope link  src 192.0.2.1\n',
  'brctl show': 'bridge name\tbridge id\t\tSTP enabled\tinterfaces\nbr0\t\t8000.020000000001\tno\t\teth1\n\t\t\t\t\t\t\twl0.1\n',
  free: '              total        used        free      shared  buff/cache   available\nMem:        2060288      625664     1128448        3072      306176     1434624\n',
  'df -h': 'Filesystem                Size      Used Available Use% Mounted on\nubi:rootfs_ubifs         85.5M     85.5M         0 100% /\n/dev/ubi0_4              46.9M      3.1M     41.4M   7% /jffs\n',
  'head -n 100000 /proc/net/arp': 'IP address       HW type     Flags       HW address            Mask     Device\n192.0.2.100   0x1         0x2         02:00:00:00:00:10     *        br0\n',
  'head -n 100000 /proc/net/dev': 'Inter-|   Receive                                                |  Transmit\n face |bytes    packets errs drop fifo frame compressed multicast|bytes    packets errs drop fifo colls carrier compressed\n   br0: 123456789  654321    0    0    0     0          0         0 987654321  765432    0    0    0     0       0          0\n',
};
function hostKey() {
  for (;;) { const pair = utils.generateKeyPairSync('ed25519'); if (!(utils.parseKey(pair.private) instanceof Error)) return pair.private; }
}
// allowed: the public key text the router accepts. Returns {port, commands, close}.
export async function startFakeMerlin({allowed, merlin = true, port = 0}) {
  const accept = utils.parseKey(allowed);
  const commands = [];
  const server = new Server({hostKeys: [hostKey()]}, client => {
    client.on('authentication', ctx => {
      const same = ctx.method === 'publickey' && ctx.key.algo === accept.type && ctx.key.data.length === accept.getPublicSSH().length && timingSafeEqual(ctx.key.data, accept.getPublicSSH());
      if (!same || (ctx.signature && accept.verify(ctx.blob, ctx.signature, ctx.hashAlgo) !== true)) return ctx.reject(['publickey']);
      ctx.accept();
    });
    client.on('ready', () => client.on('session', acceptSession => acceptSession().on('exec', (acceptExec, reject, info) => {
      commands.push(info.command);
      const stream = acceptExec();
      const text = info.command.includes('m nvram;') ? facts({merlin}) : answers[info.command];
      if (text === undefined) { stream.stderr.write('sh: not found\n'); stream.exit(127); } else { stream.write(text); stream.exit(0); }
      stream.end();
    })));
    client.on('error', () => {});
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
  return {port: server.address().port, commands, close: () => new Promise(resolve => server.close(resolve))};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const router = await startFakeMerlin({allowed: await readFile(process.argv[2], 'utf8'), port: Number(process.argv[3]) || 2222});
  console.log('Stand-in router listening on 127.0.0.1:' + router.port);
}
