const el = id=>document.getElementById(id);
let projectId='', nodes=[], links=[], busy=false, online=false;
async function api(path,data) {
  const response=await fetch('/v2/'+path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const text=await response.text();
  const body=text?JSON.parse(text):null;
  if(!response.ok) throw Error(body?.message || 'Controller returned '+response.status);
  return body;
}
function controls(){
  el('create').querySelector('button').disabled=busy||!online;
  el('projects').disabled=busy||!online;
  el('add').disabled=busy||!projectId||!online;
  el('refresh').disabled=busy;
  for(const button of document.querySelectorAll('[data-all],#snapshot'))button.disabled=busy||!projectId||!online;
  el('link').querySelector('button').disabled=busy||!online||!projectId||!el('from').value||!el('to').value;
  for(const button of el('actions').children) button.disabled=busy||!online||!el('nodes').value;
}
async function run(action){
  if(busy)return;
  busy=true;controls();
  try{await action();el('status').textContent='Connected to GNS3 controller';}
  catch(error){el('status').textContent=error.message;}
  finally{busy=false;controls();}
}
function svg(tag,attrs,text){
  const entry=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,val] of Object.entries(attrs))entry.setAttribute(key,val);
  if(text!==undefined)entry.textContent=text;
  return entry;
}
function draw(){
  const map=el('map');map.replaceChildren();
  const lookup=new Map(nodes.map(n=>[n.node_id,n]));
  const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);
  const left=Math.min(0,...xs)-75,top=Math.min(0,...ys)-60;
  map.setAttribute('viewBox',[left,top,Math.max(400,Math.max(0,...xs)-left+75),Math.max(250,Math.max(0,...ys)-top+60)].join(' '));
  for(const link of links){
    const [a,b]=link.nodes.map(n=>lookup.get(n.node_id));
    if(a&&b)map.append(svg('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:'#829bed','stroke-width':3}));
  }
  const selected=lookup.get(el('nodes').value);
  for(const n of nodes){
    const g=svg('g',{transform:'translate('+n.x+' '+n.y+')'});
    g.append(svg('rect',{x:-24,y:-21,width:48,height:42,rx:14,fill:n.status==='started'?'#13675e':'#293957',stroke:n===selected?'#b9c8ff':'#455472'}),svg('text',{'text-anchor':'middle',y:5},n.node_type==='vpcs'?'PC':'SW'),svg('text',{'text-anchor':'middle',y:40},n.name));
    g.onclick=()=>{el('nodes').value=n.node_id;draw();};map.append(g);
  }
  el('details').textContent=selected?[selected.node_type,selected.status].join(' · '):'Select a device to view its properties.';
  el('summary').textContent=nodes.length+(nodes.length===1?' node':' nodes')+' · '+links.length+(links.length===1?' link':' links');
  controls();
}
async function refreshNodes(){
  const selected=el('nodes').value;
  [nodes,links]=projectId?await Promise.all(['nodes','links'].map(kind=>api('projects/'+projectId+'/'+kind))):[[],[]];
  el('nodes').replaceChildren(...nodes.map(n=>new Option(n.name,n.node_id)));
  if(nodes.some(n=>n.node_id===selected))el('nodes').value=selected;
  const used=new Set(links.flatMap(link=>link.nodes.map(port=>JSON.stringify([port.node_id,port.adapter_number,port.port_number]))));
  const ports=nodes.flatMap(node=>(node.ports||[]).map(port=>({
    value:JSON.stringify([node.node_id,port.adapter_number,port.port_number]),
    label:node.name+' · '+port.name
  }))).filter(port=>!used.has(port.value));
  for(const id of ['from','to'])el(id).replaceChildren(new Option('Select port',''),...ports.map(port=>new Option(port.label,port.value)));
  draw();
}
async function refresh(){
  online=false;
  const projects=await api('projects');
  online=true;
  el('projects').replaceChildren(new Option('Choose project',''),...projects.map(p=>new Option(p.name,p.project_id)));
  if(!projects.some(p=>p.project_id===projectId))projectId='';
  el('projects').value=projectId;
  await refreshNodes();
}
el('refresh').onclick=()=>run(refresh);
el('projects').onchange=()=>run(async()=>{
  const id=el('projects').value;
  projectId='';await refreshNodes();
  if(id){await api('projects/'+id+'/open',{});projectId=id;await refreshNodes();}
});
el('create').onsubmit=e=>{e.preventDefault();run(async()=>{
  const input=el('create').querySelector('input');
  const project=await api('projects',{name:input.value.trim()});
  projectId=project.project_id;input.value='';await refresh();
});};
el('add').onclick=()=>run(async()=>{
  const type=el('type').value;
  await api('projects/'+projectId+'/nodes',{name:el('name').value.trim()||type+'-'+(nodes.length+1),node_type:type,compute_id:'local',x:(nodes.length%5)*110,y:Math.floor(nodes.length/5)*95});
  el('name').value='';await refreshNodes();
});
el('nodes').onchange=draw;
for(const button of el('actions').children)button.onclick=()=>run(async()=>{
  await api('projects/'+projectId+'/nodes/'+el('nodes').value+'/'+button.value,{});
  await refreshNodes();
});
run(refresh);

for(const button of document.querySelectorAll('[data-all]'))button.onclick=()=>run(async()=>{
  await api('projects/'+projectId+'/nodes/'+button.dataset.all,{});
  await refreshNodes();
});
el('snapshot').onclick=()=>run(async()=>{
  await api('projects/'+projectId+'/snapshots',{name:'Workspace '+new Date().toISOString().replace(/:/g,'-')});
  el('summary').textContent='Snapshot saved';
});
el('from').onchange=controls;
el('to').onchange=controls;
el('link').onsubmit=event=>{
  event.preventDefault();
  run(async()=>{
    const endpoints=['from','to'].map(id=>{
      const [node_id,adapter_number,port_number]=JSON.parse(el(id).value);
      return {node_id,adapter_number,port_number};
    });
    if(endpoints[0].node_id===endpoints[1].node_id)throw Error('Choose ports on different devices.');
    await api('projects/'+projectId+'/links',{nodes:endpoints});
    await refreshNodes();
  });
};
