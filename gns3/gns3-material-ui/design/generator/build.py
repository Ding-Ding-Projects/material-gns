import json, os, re
import p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12
P = {**p1.P, **p2.P, **p3.P, **p4.P, **p5.P, **p6.P, **p7.P, **p8.P, **p9.P, **p10.P, **p11.P, **p12.P}
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
if not os.path.isdir(os.path.join(out, 'generator')) and os.path.isdir('/home/claude/design/project'): out = '/home/claude/design/project'
for f in os.listdir(out):
    if f.endswith('.dc.html'): os.remove(os.path.join(out, f))
for k, v in P.items(): open(f'{out}/{k}.dc.html', 'w', encoding='utf-8').write(v)
mobile = [k for k in P if k.startswith('Mobile')]
groups = [
 ('core', 'Core app', ['Main','Projects','Library','NodeProps','Console','Infra','Merlin','HomeLab'], 'Workspace, projects, library, node dialog, console and capture, snapshots and servers, real Asus Merlin router, home lab with the Merlin firmware', 'Docked panels follow dockview: drag the grip to move a tab group; the dashed drop panel marks a target. Theme tweaks (accent, dark or light) work on every screen.', 'teal'),
 ('dialogs', 'Dialogs and wizards', ['Prefs','ApplWiz3','ApplWiz4','Symbols','Export','IdlePC','Filters','NewTemplate','Doctor','Capture'], 'Preferences, appliance wizard, symbols, export, idle-PC, filters, templates, diagnostics, capture', 'Every dialog uses the same card, tab and action layout so the implementation can share one dialog component.', 'blue'),
 ('tools', 'Tools', ['Regex','Animation'], 'Regex builder and animation editor', 'A regex builder button sits beside every search field and opens this screen. The animation editor drives every transition and takeover.', 'purple'),
 ('setup', 'Account and settings', ['Welcome','Setup','SetupServer','Settings','Login','LoginTailscale'], 'First account becomes owner, first-run setup, settings, hosted login', 'Sound effects are off by default with a switch in the top bar and in Settings. The vocabulary JSON drop lives in first-run setup.', 'orange'),
 ('install', 'Install and updates', ['InstallOk','InstallFail','Updates'], 'Install takeovers, updates and the build tool', 'Success and failure are full-screen takeovers with their own motion. Releases are normal releases and update the installed app.', 'green'),
 ('hosting', 'Hosting', ['Deploy','DeploySuccess','Instances','FlowDocker','FlowVBox','FlowVMware','FlowUSB','FlowPi','FlowAWS','FlowAppliance'], 'Deploy hub, instance manager and every target flow', 'Each target ends with a hand-back: a link, or SSH with the key already added. The Amazon flow signs in through the AWS CLI.', 'teal'),
 ('play', 'Play', ['Minecraft'], 'Minecraft server manager', 'Servers, console, players, backups and performance in one screen.', 'green'),
 ('web', 'Docs and web', ['Docs','About','DocsPDF'], 'Docs site, About homepage and phone-size PDF', 'Public pages for the GitHub Pages site. Every docs site also ships a phone-size PDF.', 'pink'),
 ('site', 'Website', ['SiteHome','SiteAppearance','SiteTools','SiteChangelog','SiteMobile'], 'The project website in Material 3 Expressive: overview, tools, design system, appearance and tour, canvas', 'Matches site/: Material tabs and search bar, tonal palette from the accent, Material shapes behind the workspace preview, and a Canvas page that shows every board. It states plainly that it is not the app.', 'blue'),
 ('mobile', 'Mobile', mobile, 'Phone frames for every screen', 'Every desktop screen has a phone frame: bottom navigation, bottom sheets and a floating action button.', 'red'),
]
boards = {}; order = []; notes = {}; pages = []
def ttl(k): return re.search(r'<title>(.*?)</title>', P[k]).group(1)
for pid, pname, names, headline, sticky, color in groups:
    pages.append({'id': pid, 'name': pname})
    mob = pid == 'mobile'
    per = 8 if mob else 5
    y = 0; x = 0; n = 0
    for name in names:
        if n and n % per == 0: y += (844 if mob else 900) + 520; x = 0
        w, h = (390, 844) if mob else (1440, 900)
        b = {'x': x, 'y': y, 'w': w, 'h': h, 'title': ttl(name), 'page': pid, 'is_interactive': True}
        if not mob: b['expand'] = 'fill'
        boards[name + '.dc.html'] = b; order.append(name + '.dc.html'); x += w + 80; n += 1
        if n % per == 1 or n == 1:
            row = y
            rowcount = min(per, len(names) - (n - 1))
            maxw = rowcount * w + (rowcount - 1) * 80
            notes[f'{pid}_t{y}'] = {'x': 0, 'y': y - 300, 'text': headline, 'kind': 'title1', 'maxW': max(maxw, 800), 'page': pid}
    notes[f'{pid}_s'] = {'x': 0, 'y': -560, 'w': 560, 'text': sticky, 'fill': color, 'page': pid}
c = {'v': 3, 'createdOnFiles': {'v': 1, 'at': '2026-12-02T16:50:00Z'}, 'title': 'GNS3 Material redesign', 'launch': {'view': 'canvas', 'page': 'core'}, 'pages': pages, 'boards': boards, 'order': order, 'notes': notes, 'designSystems': []}
json.dump(c, open(f'{out}/canvas.json', 'w', encoding='utf-8'), indent=1)
print(len(order), 'boards', sum(len(v) for v in P.values()) // 1024, 'KB')
