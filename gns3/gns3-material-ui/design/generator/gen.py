import sys
out = sys.argv[1]
HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>%(title)s</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
body{margin:0}
a{color:inherit;text-decoration:none}
button{font-family:Roboto,system-ui,sans-serif}
@keyframes rise{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}
</style>
</helmet>
<div style="{{themeVars}};font-family:Roboto,system-ui,sans-serif;background:var(--bg);color:var(--on);min-height:900px;display:flex;flex-wrap:nowrap">
  <nav aria-label="Main" style="width:88px;flex:none;background:var(--s1);border-right:1px solid var(--line);display:flex;flex-direction:column;align-items:center;gap:12px;padding-top:16px">
    <sc-for list="{{rail}}" as="it" hint-placeholder-count="4">
      <a href="{{it.href}}" style="display:flex;flex-direction:column;align-items:center;gap:4px;width:80px;min-height:56px;font-size:12px;font-weight:500;color:{{it.color}}">
        <span style="width:56px;height:32px;border-radius:16px;display:flex;align-items:center;justify-content:center;background:{{it.pill}}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{it.d}}"/></svg></span>{{it.label}}
      </a>
    </sc-for>
  </nav>
  <main style="flex:1;min-width:0;display:flex;flex-direction:column">
'''
TAIL = '''  </main>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"accent":{"editor":"color","default":"#0B6B7A","options":["#0B6B7A","#3F51B5","#8A4DBC","#B3541E"],"section":"Theme"},"dark":{"editor":"boolean","default":false,"section":"Theme"},"$preview":{"width":1440,"height":900}}'>
class Component extends DCLogic {
  renderVals() {
    const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v*(1-t)+y[i]*t).toString(16).padStart(2,'0')).join('')};
    const dark=this.props.dark??false, ac=this.props.accent??'#0B6B7A';
    const T=dark?{bg:'#0F1415',s1:'#161C1E',s2:'#1D2528',s3:'#262F32',on:'#E1E8EA',on2:'#B4C0C4',line:'#3A4549',pri:mix(ac,'#ffffff',.55),onpri:'#0A1A1D',pc:mix(ac,'#0F1415',.45),onpc:'#E8F6F8',ok:'#7BD88F',warn:'#F2C14E',dot:'#2C373B'}
      :{bg:'#F5FAFB',s1:'#EDF3F4',s2:'#E5ECEE',s3:'#DCE5E7',on:'#171D1E',on2:'#3F484B',line:'#BAC5C8',pri:ac,onpri:'#FFFFFF',pc:mix(ac,'#ffffff',.82),onpc:mix(ac,'#000000',.6),ok:'#1B7F3B',warn:'#8A5A00',dot:'#C3CED1'};
    const themeVars=Object.entries(T).map(([k,v])=>`--${k}:${v}`).join(';');
    const act='%(act)s';
    const rail=[['Workspace','Main.dc.html','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['Projects','Projects.dc.html','M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],['Library','Library.dc.html','M12 3l9 5-9 5-9-5zM3 13l9 5 9-5'],['Settings','Settings.dc.html','M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M14 4v4M8 10v4M16 16v4']].map(([label,href,d])=>({label,href,d,color:label===act?T.on:T.on2,pill:label===act?T.pc:'transparent'}));
%(js)s
    return {themeVars,rail%(ret)s};
  }
}
</script>
</body>
</html>
'''
def bar(title, action):
    return '''    <header style="min-height:72px;display:flex;align-items:center;gap:16px;padding:12px 32px;flex-wrap:wrap">
      <h1 style="margin:0;font-size:28px;font-weight:400;flex:1;min-width:200px">%s</h1>
      <label style="display:flex;align-items:center;gap:8px;height:48px;padding:0 18px;border-radius:24px;background:var(--s3);min-width:260px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input placeholder="Search" aria-label="Search" style="border:0;outline:0;background:transparent;color:var(--on);font:inherit;font-size:14px;width:100%%"></label>
      <button style="height:48px;padding:0 24px;border-radius:24px;border:0;background:var(--pri);color:var(--onpri);font-size:14px;font-weight:500;cursor:pointer">%s</button>
    </header>
''' % (title, action)

pages = {}
# Projects
pages['Projects'] = dict(title='Projects', act='Projects', body=bar('Projects','New project') + '''    <div style="padding:8px 32px 32px;display:flex;flex-direction:column;gap:24px">
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <sc-for list="{{chips}}" as="c" hint-placeholder-count="4"><span style="height:36px;padding:0 16px;border-radius:10px;display:flex;align-items:center;font-size:14px;font-weight:500;background:{{c.bg}};color:{{c.fg}};border:1px solid {{c.bd}}">{{c.name}}</span></sc-for>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px">
        <sc-for list="{{projects}}" as="p" hint-placeholder-count="6">
          <a href="Main.dc.html" style="display:flex;flex-direction:column;border-radius:20px;background:var(--s1);border:1px solid var(--line);overflow:hidden;animation:rise .5s both">
            <div style="height:132px;background:var(--pc);color:var(--onpc);display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:700;letter-spacing:2px">{{p.initials}}</div>
            <div style="padding:16px 20px 20px;display:flex;flex-direction:column;gap:6px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="font-size:18px;font-weight:500">{{p.name}}</span><span style="font-size:12px;font-weight:500;padding:4px 10px;border-radius:8px;background:var(--s3);color:{{p.sc}}">{{p.status}}</span></div>
              <span style="font-size:14px;color:var(--on2)">{{p.meta}}</span>
            </div>
          </a>
        </sc-for>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <button style="height:44px;padding:0 20px;border-radius:22px;border:1px solid var(--line);background:transparent;color:var(--on);font-size:14px;font-weight:500;cursor:pointer">Open project file</button>
        <button style="height:44px;padding:0 20px;border-radius:22px;border:1px solid var(--line);background:transparent;color:var(--on);font-size:14px;font-weight:500;cursor:pointer">Import portable project</button>
        <button style="height:44px;padding:0 20px;border-radius:22px;border:1px solid var(--line);background:transparent;color:var(--on);font-size:14px;font-weight:500;cursor:pointer">Restore snapshot</button>
      </div>
    </div>
''', js='''    const chips=['All','Open','Recent','Snapshots'].map((name,i)=>({name,bg:i===0?T.pc:'transparent',fg:i===0?T.onpc:T.on,bd:i===0?T.pc:T.line}));
    const projects=[['Campus-Core-Lab','12 nodes, 15 links, opened today','Open',1],['BGP-Peering','8 nodes, 9 links, opened yesterday','Closed',0],['OSPF-Areas','14 nodes, 18 links, opened 3 days ago','Closed',0],['Data-Center-Fabric','24 nodes, 40 links, opened last week','Closed',0],['Branch-VPN','6 nodes, 7 links, opened last week','Closed',0],['Firewall-Zones','5 nodes, 6 links, opened last month','Closed',0]].map(([name,meta,status,o])=>({name,meta,status,sc:o?T.ok:T.on2,initials:name.split('-').map(w=>w[0]).join('').slice(0,3)}));''', ret=',chips,projects')

# Library
pages['Library'] = dict(title='Library', act='Library', body=bar('Library','New template') + '''    <div style="padding:8px 32px 32px;display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start">
      <div style="flex:999 1 620px;min-width:0;display:flex;flex-direction:column;gap:20px">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <sc-for list="{{chips}}" as="c" hint-placeholder-count="6"><span style="height:36px;padding:0 16px;border-radius:10px;display:flex;align-items:center;font-size:14px;font-weight:500;background:{{c.bg}};color:{{c.fg}};border:1px solid {{c.bd}}">{{c.name}}</span></sc-for>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px">
          <sc-for list="{{items}}" as="t" hint-placeholder-count="9">
            <div style="display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:16px;background:var(--s1);border:1px solid var(--line)">
              <div style="display:flex;align-items:center;gap:12px"><span style="width:44px;height:44px;border-radius:12px;background:var(--pc);color:var(--onpc);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px">{{t.tag}}</span><span style="display:flex;flex-direction:column"><span style="font-size:15px;font-weight:500">{{t.name}}</span><span style="font-size:12px;color:var(--on2)">{{t.type}}</span></span></div>
              <span style="font-size:13px;color:var(--on2)">{{t.detail}}</span>
            </div>
          </sc-for>
        </div>
      </div>
      <section aria-label="Appliance wizard" style="flex:1 1 320px;min-width:300px;display:flex;flex-direction:column;gap:12px;padding:20px;border-radius:20px;background:var(--s1);border:1px solid var(--line)">
        <div style="font-size:18px;font-weight:500">Add appliance</div>
        <sc-for list="{{steps}}" as="s" hint-placeholder-count="4">
          <div style="display:flex;align-items:center;gap:12px;min-height:48px"><span style="width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:500;background:{{s.bg}};color:{{s.fg}}">{{s.n}}</span><span style="font-size:14px;font-weight:500">{{s.name}}</span></div>
        </sc-for>
        <label style="display:flex;flex-direction:column;gap:4px;padding:8px 14px;border-radius:12px;border:1px solid var(--line);background:var(--s2)"><span style="font-size:12px;color:var(--on2)">Appliance file</span><span style="font-size:15px">Choose .gns3a or drop an image</span></label>
        <button style="height:48px;border-radius:24px;border:0;background:var(--pri);color:var(--onpri);font-size:15px;font-weight:500;cursor:pointer">Continue</button>
      </section>
    </div>
''', js='''    const chips=['All','Routers','Switches','Firewalls','End devices','Linux'].map((name,i)=>({name,bg:i===0?T.pc:'transparent',fg:i===0?T.onpc:T.on,bd:i===0?T.pc:T.line}));
    const items=[['R','Cisco 7200','Dynamips','Router with up to 6 slots and 512 MiB RAM'],['SW','Ethernet switch','Built in','Unmanaged switch, 8 ports'],['PC','VPCS','Built in','Lightweight virtual PC with ping and trace'],['FW','pfSense','QEMU','Firewall appliance, 2 adapters'],['LX','Alpine Linux','Docker','Small container with a shell console'],['CL','Cloud','Built in','Bridge to a host network interface'],['NT','NAT','Built in','Internet access for the lab'],['HB','Hub','Built in','Ethernet hub, 8 ports'],['IO','IOU L3','IOU','Cisco IOS on Unix router image']].map(([tag,name,type,detail])=>({tag,name,type,detail}));
    const steps=['Choose server','Pick version','Import images','Finish'].map((name,i)=>({name,n:i+1,bg:i===0?T.pri:T.s3,fg:i===0?T.onpri:T.on}));''', ret=',chips,items,steps')

# Settings
pages['Settings'] = dict(title='Settings', act='Settings', body=bar('Settings','Save changes') + '''    <div style="padding:8px 32px 32px;display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start">
      <div style="flex:1 1 240px;max-width:300px;display:flex;flex-direction:column;gap:4px">
        <sc-for list="{{areas}}" as="c" hint-placeholder-count="6"><span style="display:flex;align-items:center;min-height:48px;padding:0 20px;border-radius:24px;font-size:14px;font-weight:500;background:{{c.bg}};color:{{c.fg}}">{{c.name}}</span></sc-for>
      </div>
      <div style="flex:999 1 560px;min-width:0;display:flex;flex-direction:column;gap:16px">
        <sc-for list="{{rows}}" as="r" hint-placeholder-count="6">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:72px;padding:12px 20px;border-radius:16px;background:var(--s1);border:1px solid var(--line)">
            <span style="display:flex;flex-direction:column;gap:2px"><span style="font-size:15px;font-weight:500">{{r.name}}</span><span style="font-size:13px;color:var(--on2)">{{r.sub}}</span></span>
            <span style="flex:none;width:52px;height:32px;border-radius:16px;background:{{r.bg}};position:relative"><span style="position:absolute;top:4px;left:{{r.left}}px;width:24px;height:24px;border-radius:50%;background:{{r.knob}}"></span></span>
          </div>
        </sc-for>
        <label style="display:flex;flex-direction:column;gap:4px;padding:8px 14px;border-radius:12px;border:1px solid var(--line);background:var(--s2)"><span style="font-size:12px;color:var(--on2)">Projects folder</span><span style="font-size:15px">Chosen here and kept in Git</span></label>
        <label style="display:flex;flex-direction:column;gap:4px;padding:8px 14px;border-radius:12px;border:1px solid var(--line);background:var(--s2)"><span style="font-size:12px;color:var(--on2)">GNS3 server</span><span style="font-size:15px">http://127.0.0.1:3080</span></label>
      </div>
    </div>
''', js='''    const areas=['General','Servers','Appearance','Console','Packet capture','Sound'].map((name,i)=>({name,bg:i===0?T.pc:'transparent',fg:i===0?T.onpc:T.on}));
    const rows=[['Launch local server on start','Starts a bundled gns3-server when the app opens',1],['Dark theme','Follows the Tweaks theme switch',dark?1:0],['Sound effects','Click and status sounds, with an off switch',0],['Check for updates','Accepted releases update the installed app',1],['Open last project','Reopen the previous topology on start',1],['Confirm before stopping all nodes','Ask first when stopping a running lab',1]].map(([name,sub,on])=>({name,sub,bg:on?T.pri:T.s3,left:on?24:4,knob:on?T.onpri:T.on2}));''', ret=',areas,rows')

for k, v in pages.items():
    html = HEAD % dict(title=v['title']) + v['body'] + TAIL % dict(act=v['act'], js=v['js'], ret=v['ret'])
    open(f'{out}/{k}.dc.html', 'w').write(html)
