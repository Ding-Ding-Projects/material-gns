// Fails when a required feature is missing from the built site. Run from the repository root: node site/check-coverage.mjs [dir]
import {readFileSync} from 'node:fs';
const dir = process.argv[2] || 'site';
const need = JSON.parse(readFileSync(dir + '/features.json', 'utf8'));
const html = readFileSync(dir + '/index.html', 'utf8');
const js = readFileSync(dir + '/app.js', 'utf8');
const missing = need.filter(id => !html.includes(`data-feature="${id}"`));
const remote = [...html.matchAll(/(?:src|href)="(https?:)?\/\/(?!github\.com|claude\.ai|ding-ding)[^"]+"/g)].map(m => m[0]);
const net = /fetch\(\s*['"`]https?:/.test(js);
if (missing.length || remote.length || net) {
  console.error('FAIL', {missing, remote, net});
  process.exit(1);
}
console.log('coverage ok:', need.length, 'features');
