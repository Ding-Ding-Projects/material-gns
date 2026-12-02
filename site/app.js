(()=>{const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const store={get(k,d){try{return localStorage.getItem(k)??d}catch{return d}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const root=document.documentElement;
function theme(t){root.dataset.theme=t;store.set('theme',t)}
function accent(c){root.style.setProperty('--a',c);store.set('accent',c)}
theme(store.get('theme',matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'));
const ac=store.get('accent');if(ac)accent(ac);
$$('[data-theme-toggle]').forEach(b=>b.onclick=()=>theme(root.dataset.theme==='dark'?'light':'dark'));
$$('.sw button').forEach(b=>{b.style.background=b.dataset.c;b.setAttribute('aria-label','Accent '+b.dataset.c);b.onclick=()=>accent(b.dataset.c)});
// tabs
$$('[data-tabs]').forEach(g=>{const bs=$$('button',g),ps=$$('.panel',g.parentElement);
const pick=i=>{bs.forEach((b,j)=>b.setAttribute('aria-selected',i===j));ps.forEach((p,j)=>p.classList.toggle('on',i===j))};
bs.forEach((b,i)=>{b.onclick=()=>pick(i);b.onkeydown=e=>{if(e.key==='ArrowRight')bs[(i+1)%bs.length].focus()||pick((i+1)%bs.length);if(e.key==='ArrowLeft')bs[(i+bs.length-1)%bs.length].focus()||pick((i+bs.length-1)%bs.length)}});pick(0)});
// faux workspace
const info={R1:['Router R1','Dynamips c7200','Running','2 CPU, 512 MB'],R2:['Router R2','Dynamips c7200','Running','2 CPU, 512 MB'],SW:['Switch SW1','Ethernet switch','Stopped','8 ports'],PC:['PC1','VPCS','Stopped','1 NIC']};
const st={R1:1,R2:1,SW:0,PC:0};
function paint(){$$('.nd').forEach(n=>{const k=n.dataset.k;n.classList.toggle('run',!!st[k])});$$('.link').forEach(l=>l.classList.toggle('run-l',!!(st[l.dataset.a]&&st[l.dataset.b])));
const s=$('.nd.sel');if(s){const i=info[s.dataset.k];$('#insp').innerHTML=`<b>${i[0]}</b><br>${i[1]}<br>${st[s.dataset.k]?'Running':'Stopped'}<br>${i[3]}<br><br><button class="ib" id="tg">${st[s.dataset.k]?'Stop':'Start'}</button>`;$('#tg').onclick=()=>{st[s.dataset.k]^=1;paint()}}}
$$('.nd').forEach(n=>n.onclick=()=>{$$('.nd').forEach(x=>x.classList.remove('sel'));n.classList.add('sel');paint()});
if($('.nd'))paint();
$$('[data-all]').forEach(b=>b.onclick=()=>{const v=+b.dataset.all;Object.keys(st).forEach(k=>st[k]=v);paint()});
// regex faux
const rin=$('#rx'),rtx=$('#rt'),rout=$('#ro');
function rx(){if(!rin)return;let h=rtx.value.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));try{const r=new RegExp(rin.value,'g');let n=0;const o=rtx.value.replace(r,m=>{n++;return '\u0001'+m+'\u0002'});rout.innerHTML=o.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(/\u0001/g,'<mark>').replace(/\u0002/g,'</mark>').replace(/\n/g,'<br>')+`<br><br>${n} match${n===1?'':'es'}`}catch(e){rout.textContent='Invalid pattern: '+e.message}}
if(rin){rin.oninput=rx;rtx.oninput=rx;rx()}
// takeover replay
$$('[data-replay]').forEach(b=>b.onclick=()=>{const t=$('#'+b.dataset.replay);t.querySelectorAll('h4,.ring').forEach(e=>{e.style.animation='none';e.offsetHeight;e.style.animation=''})});
// deploy targets
const det={Docker:'Pulls the image, writes the compose file, starts the container and prints the LAN address.',VirtualBox:'Imports the appliance, sets networking and boots it headless.',VMware:'Imports the OVA, assigns resources and powers it on.','USB':'Writes the appliance image to a drive you choose after a safety confirmation.','Raspberry Pi':'Flashes an SD card with first-boot settings and Wi-Fi.',AWS:'Signs in through the AWS CLI, creates the instance and load balancer, then returns the link.'};
$$('.tgt').forEach(b=>b.onclick=()=>{$$('.tgt').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#tdet').textContent=det[b.dataset.t]});
// palette
const items=[['Go to Overview','#top'],['Go to Workspace preview','#workspace'],['Go to Regex builder','#regex'],['Go to Deployment','#deploy'],['Go to Mobile','#mobile'],['Go to Install animations','#install'],['Go to Status','#status'],['Toggle dark or light theme','theme'],['Open the design canvas','https://claude.ai/artifact/TrSCAeYZyPQh1wS9qvRAhz'],['Open the GitHub repository','https://github.com/Ding-Ding-Projects/material-gns']];
const pal=$('#pal'),pin=$('#pin'),pl=$('#pl');let sel=0,cur=items;
function draw(){pl.innerHTML=cur.map((x,i)=>`<li class="${i===sel?'on':''}" data-i="${i}">${x[0]}</li>`).join('')||'<li>No results</li>';$$('li',pl).forEach(li=>li.onclick=()=>go(cur[+li.dataset.i]))}
function go(x){if(!x)return;pal.close();if(x[1]==='theme')theme(root.dataset.theme==='dark'?'light':'dark');else if(x[1][0]==='#'){location.hash=x[1]}else window.open(x[1],'_blank','noopener')}
function open_(){cur=items;sel=0;pin.value='';draw();pal.showModal();pin.focus()}
addEventListener('keydown',e=>{if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();open_()}});
$$('[data-pal]').forEach(b=>b.onclick=open_);
pin.oninput=()=>{const q=pin.value.toLowerCase();let r;try{r=new RegExp(q,'i')}catch{r=null}cur=items.filter(x=>r?r.test(x[0]):x[0].toLowerCase().includes(q));sel=0;draw()};
pin.onkeydown=e=>{if(e.key==='ArrowDown'){sel=Math.min(sel+1,cur.length-1);draw()}if(e.key==='ArrowUp'){sel=Math.max(sel-1,0);draw()}if(e.key==='Enter')go(cur[sel])};
// scrollspy
const ls=$$('nav a.l');const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)ls.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-40% 0px -55% 0px'});$$('section[id]').forEach(s=>io.observe(s));
})();
