import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
export const root = path.dirname(fileURLToPath(import.meta.url));
export const output = path.join(root, 'dist');
export async function build() {
  const design = path.join(root, 'design');
  const canvas = JSON.parse(await readFile(path.join(design,'canvas.json'),'utf8'));
  await mkdir(output,{recursive:true});
  for (const name of Object.keys(canvas.boards)) {
    const source = await readFile(path.join(design,name),'utf8');
    const code = source.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
    const body = source.match(/<x-dc>([\s\S]*?)<\/x-dc>/)[1];
    const script = name.replace('.dc.html','.js');
    const title = source.match(/<title>.*?<\/title>/)[0];
    const style = body.match(/<style>[\s\S]*?<\/style>/)[0];
    const content = body.replace(/<helmet>[\s\S]*?<\/helmet>/,'');
    await writeFile(path.join(output,script),code+'\nmountBoard(Component);');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'">${title}${style}<link rel="stylesheet" href="shell.css"></head><body><aside class="lab-mode"><a href="live.html">Live workspace</a> Sample lab · offline simulation <select aria-label="Open screen" id="screens"></select></aside><main id="screen"></main><template id="board">${content}</template><script src="routes.js"></script><script src="runtime.js"></script><script src="${script}"></script></body></html>`;
    await writeFile(path.join(output,name),html);
  }
  await writeFile(path.join(output,'routes.js'),'const routes = '+JSON.stringify(Object.entries(canvas.boards).map(([file,b])=>[file,b.title || file]))+';');
  for (const file of ['runtime.js','shell.css','Dockerfile','live.js','live.css','local-workspace.mjs']) await copyFile(path.join(root,file),path.join(output,file));
  const board = await readFile(path.join(design,'Main.dc.html'),'utf8');
  const rail = board.match(/<nav aria-label="Main"[\s\S]*?<\/nav>/)[0]
    .replace('href="Main.dc.html"', 'href="live.html" aria-current="page"');
  const workspace = (await readFile(path.join(root,'live.html'),'utf8')).replace('<!-- workspace navigation -->',rail);
  await writeFile(path.join(output,'live.html'),workspace);
  await writeFile(path.join(output,'index.html'),workspace);
}
if (path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
