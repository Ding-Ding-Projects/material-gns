import json, os
import p1, p2, p3
P = {**p1.P, **p2.P, **p3.P}
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
for f in os.listdir(out):
    if f.endswith('.dc.html'): os.remove(os.path.join(out, f))
for k, v in P.items():
    open(f'{out}/{k}.dc.html', 'w').write(v)
rows = [(['Main','Projects','Library','NodeProps','Console'],'Core app: workspace, projects, library, node dialog, console and capture'),
        (['Infra','Regex','Animation','Welcome','Setup'],'Servers and snapshots, regex builder, animation editor, first-run'),
        (['Settings','InstallOk','InstallFail','Updates','Deploy'],'Settings, install takeovers, updates and build, deploy hub'),
        (['Instances','Minecraft','MobileWorkspace','MobileProjects','MobileDeploy'],'Instance manager, server manager, mobile parity')]
titles = {'Main':'Workspace','Projects':'Projects','Library':'Library','NodeProps':'Node properties','Console':'Console and capture','Infra':'Snapshots and servers','Regex':'Regex builder','Animation':'Animation editor','Welcome':'Welcome, first owner account','Setup':'First-run setup','Settings':'Settings','InstallOk':'Install success','InstallFail':'Install failure','Updates':'Updates and build','Deploy':'Deploy hub','Instances':'Instance manager','Minecraft':'Server manager','MobileWorkspace':'Mobile workspace','MobileProjects':'Mobile projects','MobileDeploy':'Mobile deploy'}
boards = {}; order = []; notes = {}
y = 0
for ri, (names, ttl) in enumerate(rows):
    x = 0
    for n in names:
        mob = n.startswith('Mobile')
        w, h = (390, 844) if mob else (1440, 900)
        b = {'x': x, 'y': y, 'w': w, 'h': h, 'title': titles[n], 'is_interactive': True}
        if not mob: b['expand'] = 'fill'
        boards[n + '.dc.html'] = b; order.append(n + '.dc.html'); x += w + 80
    notes[f't{ri}'] = {'x': 0, 'y': y - 300, 'text': ttl, 'kind': 'title1', 'maxW': 7520}
    y += 900 + 520
notes['s1'] = {'x': 0, 'y': -520, 'w': 520, 'text': 'Theme tweaks on every screen: accent colour and dark or light. Sound effects have an off switch in the top bar and Settings.', 'fill': 'teal'}
notes['s2'] = {'x': 600, 'y': -520, 'w': 520, 'text': 'Docked panels follow dockview: drag the grip to move a tab group, the dashed drop panel shows a target.', 'fill': 'blue'}
notes['s3'] = {'x': 1200, 'y': -520, 'w': 520, 'text': 'A regex builder button sits beside every search field and opens the full builder.', 'fill': 'purple'}
c = {'v':3,'createdOnFiles':{'v':1,'at':'2026-12-02T16:50:00Z'},'title':'GNS3 Material redesign','launch':{'view':'canvas'},'pages':[],'boards':boards,'order':order,'notes':notes,'designSystems':[]}
json.dump(c, open(f'{out}/canvas.json','w'), indent=1)
print(len(order), sum(len(v) for v in P.values()))
