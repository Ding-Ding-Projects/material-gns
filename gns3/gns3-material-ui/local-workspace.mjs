import http from 'node:http';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const directory = fileURLToPath(new URL('./dist/',import.meta.url));
const mime = {'.css':'text/css','.js':'text/javascript','.html':'text/html'};
const uuid = '[0-9a-fA-F-]{36}';
const project = '/projects/'+uuid;
const reads = new RegExp('^/v2(?:/version|/projects|'+project+'/(?:nodes|links|snapshots))$');
const writes = new RegExp('^/v2(?:/projects|'+project+'/(?:open|nodes|links|snapshots|nodes/(?:'+uuid+'/)?(?:start|stop|suspend)))$');

export async function startLocalWorkspace() {
  const hosted = process.env.GNS3_HOSTED === '1';
  const controller = hosted ? 'http://controller:3080' : 'http://127.0.0.1:3080';
  const server = http.createServer(async (req,res)=>{
    try {
      const host = req.headers.host || '';
      if (!/^127\.0\.0\.1:\d{1,5}$/.test(host)) {res.writeHead(403).end();return;}
      const resource = new URL(req.url,'http://'+host).pathname;
      if (resource.startsWith('/v2/')) {
        const writing = req.method === 'POST';
        if (writing ? (!writes.test(resource) || req.headers.origin !== 'http://'+host || req.headers['content-type'] !== 'application/json') : (req.method !== 'GET' || !reads.test(resource))) {
          res.writeHead(403).end();return;
        }
        const chunks=[];let size=0;
        for await(const chunk of req){size+=chunk.length;if(size>32768){res.writeHead(413).end();return;}chunks.push(chunk);}
        const upstream=await fetch(controller+resource,{
          method:req.method,body:writing?Buffer.concat(chunks):undefined,
          headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(20000)
        });
        res.writeHead(upstream.status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(await upstream.text());
        return;
      }
      const file=resource==='/'?'live.html':resource.slice(1);
      if(req.method!=='GET'|| !/^[A-Za-z0-9.-]+\.(?:html|js|css)$/.test(file)){res.writeHead(404).end();return;}
      const content=await readFile(path.join(directory,file));
      res.writeHead(200,{'Content-Type':mime[path.extname(file)],'X-Content-Type-Options':'nosniff'}).end(content);
    } catch(error) {
      res.writeHead(error.code==='ENOENT'?404:502,{'Content-Type':'application/json'}).end(JSON.stringify({message:'Resource or local GNS3 controller unavailable.'}));
    }
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(hosted?8080:0,hosted?'0.0.0.0':'127.0.0.1',resolve));
  return {url:'http://127.0.0.1:'+server.address().port+'/',server};
}

if(process.argv[1] === fileURLToPath(import.meta.url)) await startLocalWorkspace();
