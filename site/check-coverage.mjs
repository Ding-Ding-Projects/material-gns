// Fails when a required feature is missing from the built site. Run from the repository root: node site/check-coverage.mjs [dir]
import {readFileSync, existsSync} from 'node:fs';
const dir = process.argv[2] || 'site';
const need = JSON.parse(readFileSync(dir + '/features.json', 'utf8'));
const html = readFileSync(dir + '/index.html', 'utf8');
const js = readFileSync(dir + '/app.js', 'utf8');
const missing = need.filter(id => !html.includes(`data-feature="${id}"`));
const remote = [...html.matchAll(/(?:src|href)="(https?:)?\/\/(?!github\.com|claude\.ai|ding-ding)[^"]+"/g)].map(m => m[0]);
const net = /fetch\(\s*['"`]https?:/.test(js);
const bj = JSON.parse(readFileSync(dir + '/canvas/boards.json', 'utf8'));
const noImg = bj.boards.filter(b => !existsSync(`${dir}/canvas/${b.id}.jpg`)).map(b => b.id);
const cj = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : null;
const notListed = cj ? Object.keys(cj.boards).map(k => k.replace('.dc.html', '')).filter(id => !bj.boards.some(b => b.id === id)) : [];
if (noImg.length || notListed.length) { console.error('FAIL canvas', {noImg, notListed}); process.exit(1); }
if (missing.length || remote.length || net) {
  console.error('FAIL', {missing, remote, net});
  process.exit(1);
}
console.log('coverage ok:', need.length, 'features,', bj.boards.length, 'canvas boards');
