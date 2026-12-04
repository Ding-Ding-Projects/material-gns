import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {routerState, configureRouter, forgetHostKey, rememberNode, routerFacts, routerConsole} from './router.mjs';
import {labState, ensureTemplates, buildHomeLab, authorizeKey, madness, startRouterWeb} from './home-lab.mjs';

const directory = fileURLToPath(new URL('./dist/',import.meta.url));
const mime = {'.css':'text/css','.js':'text/javascript','.html':'text/html','.woff2':'font/woff2'};
const uuid = '[0-9a-fA-F-]{36}';
const project = '/projects/'+uuid;
const node = project+'/nodes/'+uuid;
const reads = new RegExp('^/v2(?:/version|/projects|/templates|/computes|'+project+'/(?:nodes|links|snapshots))$');
const writes = new RegExp('^/v2(?:/projects|'+project+'/(?:open|nodes|links|snapshots|templates/'+uuid+'|nodes/(?:'+uuid+'/)?(?:start|stop|suspend|reload)))$');
const moves = new RegExp('^/v2'+node+'$');
const removals = new RegExp('^/v2'+project+'/(?:nodes|links)/'+uuid+'$');
const consoles = new RegExp('^/v2'+node+'/console/ws$');

const json = (res,status,body)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(body));
async function body(req) {
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>32768)throw Object.assign(Error('Too large'),{status:413});chunks.push(chunk);}
  return Buffer.concat(chunks);
}

// Real router routes. Reading is open to the page; anything that saves must come from the page itself.
async function router(req,res,resource,trusted) {
  const route = req.method+' '+resource;
  try {
    if (route === 'GET /router/state') return json(res,200,await routerState());
    if (route === 'GET /router/facts') return json(res,200,await routerFacts());
    if (req.method !== 'POST' || !trusted) return json(res,403,{message:'Not allowed.'});
    const data = JSON.parse((await body(req)).toString('utf8') || '{}');
    if (route === 'POST /router/config') return json(res,200,await configureRouter(data));
    if (route === 'POST /router/test') return json(res,200,await routerFacts(true));
    if (route === 'POST /router/trust') return json(res,200,await forgetHostKey());
    if (route === 'POST /router/run') return json(res,200,await routerConsole(String(data.id)));
    if (route === 'POST /router/node' && new RegExp('^'+uuid+'$').test(data.projectId) && (!data.nodeId || new RegExp('^'+uuid+'$').test(data.nodeId)))
      return json(res,200,await rememberNode(data.projectId,data.nodeId||''));
    json(res,404,{message:'Unknown router request.'});
  } catch(error) { json(res,error.status||502,{message:error.message}); }
}

// Home lab routes: lab devices inside GNS3 only.
async function lab(req,res,resource,trusted,query) {
  const route = req.method+' '+resource;
  try {
    if (route === 'GET /lab/state') return json(res,200,labState());
    if (route === 'GET /lab/madness') return json(res,200,await madness(query.get('project')));
    if (req.method !== 'POST' || !trusted) return json(res,403,{message:'Not allowed.'});
    const data = JSON.parse((await body(req)).toString('utf8') || '{}');
    if (route === 'POST /lab/home') return json(res,200,await buildHomeLab(data.projectId));
    if (route === 'POST /lab/key') return json(res,200,await authorizeKey(data.projectId,data.nodeId,data.key));
    json(res,404,{message:'Unknown lab request.'});
  } catch(error) { json(res,error.status||502,{message:error.message}); }
}

export async function startLocalWorkspace() {
  const hosted = process.env.GNS3_HOSTED === '1';
  const controller = new URL(hosted ? 'http://controller:3080' : 'http://127.0.0.1:3080');
  const local = host => /^127\.0\.0\.1:\d{1,5}$/.test(host || '');
  const server = http.createServer(async (req,res)=>{
    try {
      const host = req.headers.host || '';
      if (!local(host)) {res.writeHead(403).end();return;}
      const address = new URL(req.url,'http://'+host), resource = address.pathname;
      const trusted = req.headers.origin === 'http://'+host && req.headers['content-type'] === 'application/json';
      if (resource.startsWith('/router/')) return router(req,res,resource,trusted);
      if (resource.startsWith('/lab/')) return lab(req,res,resource,trusted,address.searchParams);
      if (resource.startsWith('/v2/')) {
        const allowed = req.method === 'GET' ? reads.test(resource)
          : !trusted ? false
          : req.method === 'POST' ? writes.test(resource)
          : req.method === 'PUT' ? moves.test(resource)
          : req.method === 'DELETE' ? removals.test(resource) : false;
        if (!allowed) {res.writeHead(403).end();return;}
        const writing = req.method === 'POST' || req.method === 'PUT';
        const upstream=await fetch(controller.origin+resource,{
          method:req.method,body:writing?await body(req):undefined,
          headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(20000)
        });
        res.writeHead(upstream.status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(await upstream.text());
        return;
      }
      const file=resource==='/'?'live.html':resource.slice(1);
      if(req.method!=='GET'|| !/^[A-Za-z0-9.-]+\.(?:html|js|css|woff2)$/.test(file)){res.writeHead(404).end();return;}
      const content=await readFile(path.join(directory,file));
      res.writeHead(200,{'Content-Type':mime[path.extname(file)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}).end(content);
    } catch(error) {
      res.writeHead(error.status||(error.code==='ENOENT'?404:502),{'Content-Type':'application/json'}).end(JSON.stringify({message:'Resource or local GNS3 controller unavailable.'}));
    }
  });
  // Node consoles: hand the browser's WebSocket straight to the controller, for this page only.
  server.on('upgrade',(req,socket,head)=>{
    const host = req.headers.host || '';
    const resource = new URL(req.url,'http://127.0.0.1').pathname;
    if (!local(host) || req.headers.origin !== 'http://'+host || !consoles.test(resource)) {socket.destroy();return;}
    const upstream = net.connect(Number(controller.port),controller.hostname,()=>{
      const pass = ['sec-websocket-key','sec-websocket-version','sec-websocket-extensions','sec-websocket-protocol']
        .filter(name=>req.headers[name]).map(name=>name+': '+req.headers[name]);
      upstream.write(['GET '+resource+' HTTP/1.1','Host: '+controller.host,'Upgrade: websocket','Connection: Upgrade',...pass,'',''].join('\r\n'));
      if (head.length) upstream.write(head);
      upstream.pipe(socket);socket.pipe(upstream);
    });
    const close = ()=>{upstream.destroy();socket.destroy();};
    upstream.on('error',close);socket.on('error',close);upstream.on('close',close);socket.on('close',close);
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(hosted?8080:Number(process.env.GNS3_MATERIAL_PORT)||0,hosted?'0.0.0.0':'127.0.0.1',resolve));
  if (hosted) startRouterWeb();
  ensureTemplates().catch(error=>console.error('Home lab templates: '+error.message));
  return {url:'http://127.0.0.1:'+server.address().port+'/',server};
}

if(process.argv[1] === fileURLToPath(import.meta.url)) console.log((await startLocalWorkspace()).url);
