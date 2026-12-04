import {spawn,execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:net';
import {createInterface} from 'node:readline/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {build,root} from './build.mjs';

async function availablePort() {
  const server = createServer();
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const port = server.address().port;
  await new Promise(resolve=>server.close(resolve));
  return port;
}
async function deploy() {
  const prompt = createInterface({input:process.stdin,output:process.stdout});
  let target;
  const homeLab = process.argv.includes('--home-lab');
  const named = process.argv.slice(2).find(word=>!word.startsWith('--'));
  try { target = (named || await prompt.question('SSH config alias or user@host: ')).trim(); }
  finally { prompt.close(); }
  if (!/^(?:[a-zA-Z0-9_][\w.-]*@)?[a-zA-Z0-9][\w.-]*$/.test(target)) throw Error('Enter a host alias or user@hostname.');
  const env = {...process.env,DOCKER_HOST:'ssh://'+target};
  delete env.DOCKER_CONTEXT;

  await build();
  execFileSync('ssh',['-o','BatchMode=yes','-o','ConnectTimeout=10',target,'docker version'],{stdio:'inherit'});
  const name = 'gns3-material-'+randomUUID();
  const compose = ['compose','--project-name',name,'--file','compose.yaml',...(homeLab?['--file','compose.home-lab.yaml']:[])];
  const local = await availablePort();
  const managerLocal = homeLab ? await availablePort() : 0;
  const routerWebLocal = homeLab ? await availablePort() : 0;
  if (homeLab) {
    // The lab router is a virtual machine: the server may use the host's hypervisor device.
    env.KVM_GID = execFileSync('ssh',['-o','BatchMode=yes',target,'stat -c %g /dev/kvm'],{encoding:'utf8'}).trim();
    env.LAB_MANAGER_URL = 'http://127.0.0.1:'+managerLocal+'/';
    env.LAB_ROUTER_WEB_URL = 'http://127.0.0.1:'+routerWebLocal+'/';
  }
  console.log('Deployment name:',name);
  execFileSync('docker',[...compose,'up','--build','--detach','--wait','--wait-timeout','300'],{cwd:root,env,stdio:'inherit'});
  const binding = execFileSync('docker',[...compose,'port','workspace','8080'],{cwd:root,env,encoding:'utf8'}).trim();
  const remotePort = /^127\.0\.0\.1:(\d+)$/.exec(binding)?.[1];
  if (!remotePort) throw Error('Unexpected published port for '+name);
  const forward = ['-N','-o','BatchMode=yes','-o','ExitOnForwardFailure=yes','-L',`127.0.0.1:${local}:127.0.0.1:${remotePort}`,target];
  if (homeLab) {
    const managerPort = /^127\.0\.0\.1:(\d+)$/.exec(execFileSync('docker',[...compose,'port','router-manager','8790'],{cwd:root,env,encoding:'utf8'}).trim())?.[1];
    if (!managerPort) throw Error('Unexpected published port for the router manager of '+name);
    forward.splice(-1,0,'-L',`127.0.0.1:${managerLocal}:127.0.0.1:${managerPort}`);
    const webPort = /^127\.0\.0\.1:(\d+)$/.exec(execFileSync('docker',[...compose,'port','workspace','8081'],{cwd:root,env,encoding:'utf8'}).trim())?.[1];
    if (!webPort) throw Error('Unexpected published port for the router web page of '+name);
    forward.splice(-1,0,'-L',`127.0.0.1:${routerWebLocal}:127.0.0.1:${webPort}`);
    console.log('Router manager for the lab: '+env.LAB_MANAGER_URL+'\nThe lab router\'s own web page: '+env.LAB_ROUTER_WEB_URL);
  }
  console.log('Hosted instance:',name,'\nReconnect with: ssh '+forward.join(' '));
  const tunnel = spawn('ssh',forward,{stdio:'inherit'});
  const url = 'http://127.0.0.1:'+local+'/';
  try {
    for (let attempt=0;attempt<30 && tunnel.exitCode===null;attempt++) {
      try {
        const response = await fetch(url,{signal:AbortSignal.timeout(1500)});
        const version = await fetch(url+'v2/version',{signal:AbortSignal.timeout(1500)}).then(r=>r.json());
        if (version.version && response.ok && (await response.text()).includes('id="canvas"')) {
          console.log('Verified workspace:',url,'\nKeep this window open for tunnel access.');
          return;
        }
      } catch { /* SSH may still be connecting. */ }
      await delay(500);
    }
    throw Error('The web interface did not answer through the tunnel. Instance: '+name);
  } catch (error) { tunnel.kill(); throw error; }
}
deploy().catch(error=>{console.error(error.message);process.exitCode=1;});
