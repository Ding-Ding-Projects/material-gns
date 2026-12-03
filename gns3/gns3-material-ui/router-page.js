// Router screen: reads a real Asus router through the local server. Nothing here can write to it.
let link = {configured:false, commands:[]}, facts = null;
const badge = (text, kind) => h('span.badge' + (kind ? '.' + kind : ''), {}, text);
function gauge(label, value, percent, colour) {
  const fill = h('i'); fill.style.width = Math.max(0, Math.min(100, percent)) + '%'; if (colour) fill.style.background = colour;
  return h('div.gauge', {}, h('small', {}, label), h('b', {}, value), h('div.bar', {}, fill));
}
function steps() {
  const done = [link.configured, link.configured, Boolean(facts), Boolean(facts)];
  done.forEach((ok, i) => { const step = $('step-' + (i + 1)); step.classList.toggle('done', ok); step.querySelector('i').replaceChildren(ok ? icon('check', 16) : String(i + 1)); });
}
function draw() {
  $('address').textContent = link.configured ? link.host + ', port ' + link.port : 'Not set';
  $('user').textContent = link.configured ? link.username + ', with this app\'s key' : 'Not set';
  $('hostkey').textContent = link.hostKey || 'Pinned on the first connection';
  $('key').textContent = link.publicKey || 'Save the address first.';
  $('copy').disabled = $('test').disabled = $('refresh').disabled = !link.configured;
  $('title').textContent = facts?.model || 'Asus router';
  $('model').textContent = facts?.model || (link.configured ? 'Not connected yet' : 'Not connected');
  $('firmware').textContent = facts?.firmware || (link.configured ? 'Test the connection on the right' : 'Set up the connection on the right');
  $('badges').replaceChildren(...(facts ? [badge('Connected', 'ok'), badge('Real device', 'ter'), badge(facts.merlin ? 'Asuswrt-Merlin' : 'Stock firmware', facts.merlin ? 'ok' : 'warn'), badge('Read only')] : [badge(link.configured ? 'Not connected' : 'Not set up', 'warn'), badge('Read only')]));
  $('commands').replaceChildren(...link.commands.map(command => h('button.chip.hv', {disabled: !link.configured, 'aria-pressed':'false', onclick: event => runCommand(command.id, event.currentTarget)}, command.label)));
  if (!facts) {
    $('gauges').replaceChildren(h('p.note', {style:'padding:6px 4px'}, 'Nothing has been read from the router yet.'));
    for (const id of ['interfaces', 'devices']) $(id).replaceChildren(h('p.note', {style:'padding:6px 4px'}, 'Connect to the router to see this.'));
  } else {
    const used = facts.memoryTotal ? Math.round(facts.memoryUsed / facts.memoryTotal * 100) : 0;
    $('gauges').replaceChildren(gauge('Processor load', facts.load.toFixed(2), facts.load * 25), gauge('Memory used', facts.memoryUsed + ' of ' + facts.memoryTotal + ' MiB', used, 'var(--ter)'),
      gauge('Temperature', facts.temperature === null ? 'Not reported' : facts.temperature + ' °C', facts.temperature ?? 0, 'var(--warn)'), gauge('Up for', duration(facts.uptimeSeconds), 100, 'var(--ok)'));
    const wan = facts.wanAddress && facts.interfaces.find(entry => entry.address.startsWith(facts.wanAddress + '/'));
    $('interfaces').replaceChildren(...facts.interfaces.map(entry => {
      const home = entry.address.startsWith(facts.lanAddress + '/'), internet = entry === wan;
      return h('div.grid3', {}, h('span.row', {style:'flex-wrap:nowrap'}, icon(internet ? 'globe' : home ? 'switch' : 'link', 22), h('b', {style:'font-weight:500;font-size:15px'}, (internet ? 'Internet' : home ? 'Home network' : 'Interface') + ' (' + entry.name + ')')), h('span.mono', {style:'font-size:13px;color:var(--on2)'}, entry.address), h('span', {}, badge(internet ? (facts.wanUp ? 'Up' : 'Down') : 'Up', internet && !facts.wanUp ? 'err' : 'ok')));
    }), ...(!facts.interfaces.length ? [h('p.note', {}, 'The router reported no addresses.')] : []));
    $('devices').replaceChildren(...facts.devices.map(device => h('div.grid3', {}, h('span.row', {style:'flex-wrap:nowrap'}, icon('pc', 20), h('b', {style:'font-weight:500'}, device.name || 'Unnamed device')), h('span.mono', {style:'font-size:13px'}, device.address), h('span.mono', {style:'font-size:12px;color:var(--on2)'}, device.mac))),
      ...(!facts.devices.length ? [h('p.note', {}, 'No devices are on the home network right now.')] : []));
  }
  steps();
}
async function read(fresh) {
  if (!link.configured) return;
  $('status').textContent = 'Reading the router…';
  try {
    facts = await request(fresh ? '/router/test' : '/router/facts', fresh ? 'POST' : 'GET');
    link = await request('/router/state');
    $('status').textContent = facts.firmware + ', read at ' + new Date(facts.readAt).toLocaleTimeString('en-GB');
    $('trust').hidden = true;
    if (fresh) snack('Connected to ' + facts.model);
  } catch (error) {
    facts = null; $('status').textContent = error.message;
    $('trust').hidden = !error.message.includes('host key changed');
    if (fresh) snack(error.message, true);
  }
  draw();
}
async function runCommand(id, button) {
  for (const chip of $('commands').children) chip.setAttribute('aria-pressed', String(chip === button));
  $('output').textContent = 'Running…';
  try { const result = await request('/router/run', 'POST', {id}); $('output').textContent = link.username + '@' + (facts?.model || link.host) + '# ' + result.command + '\n' + result.output; }
  catch (error) { $('output').textContent = error.message; }
}
$('setup').onsubmit = async event => {
  event.preventDefault();
  try { link = await request('/router/config', 'POST', {host:$('host').value, port:Number($('port').value), username:$('username').value}); facts = null; draw(); snack('Saved. Copy the key into the router next.'); }
  catch (error) { snack(error.message, true); }
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(link.publicKey); } catch { getSelection().selectAllChildren($('key')); document.execCommand('copy'); }
  $('copy').querySelector('span').textContent = 'Copied'; setTimeout(() => { $('copy').querySelector('span').textContent = 'Copy key'; }, 1600);
};
$('test').onclick = () => read(true);
$('refresh').onclick = () => read(true);
$('trust').onclick = async () => { if (!confirm('Only do this if you reset or replaced the router yourself. Trust the new host key?')) return; link = await request('/router/trust', 'POST'); read(true); };
(async () => {
  try {
    link = await request('/router/state');
    if (link.configured) { $('host').value = link.host; $('port').value = link.port; $('username').value = link.username; }
    $('status').textContent = link.configured ? 'Ready to connect' : 'Set up the connection on the right';
    draw(); await read(false);
  } catch (error) { $('status').textContent = error.message; draw(); }
})();
setInterval(() => { if (!document.hidden && facts) read(false); }, 15000);
