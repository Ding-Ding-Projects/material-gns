import random
from lib import *
P = {}
CSS = '''
@keyframes flashw{0%{opacity:.95}100%{opacity:0}}
@keyframes shock{0%{transform:scale(.1);opacity:.9}100%{transform:scale(7);opacity:0}}
@keyframes draw{from{stroke-dashoffset:30}to{stroke-dashoffset:0}}
@keyframes burst{0%{transform:translate(0,0) rotate(0) scale(0);opacity:1}12%{transform:translate(calc(var(--dx)*.5),calc(var(--dy)*.5)) rotate(calc(var(--r)*.3)) scale(1)}100%{transform:translate(var(--dx),calc(var(--dy) + 320px)) rotate(var(--r)) scale(.8);opacity:0}}
@keyframes letter{0%{transform:translateY(60px) scale(.6);opacity:0;filter:blur(8px)}100%{transform:none;opacity:1;filter:blur(0)}}
@keyframes sheen{to{background-position:200% 0}}
@keyframes tick{0%{transform:scale(0);background:var(--s3)}60%{transform:scale(1.5)}100%{transform:scale(1)}}
@keyframes slam{0%{transform:scale(4) rotate(-12deg);opacity:0}55%{transform:scale(.9) rotate(3deg);opacity:1}100%{transform:scale(1) rotate(0)}}
@keyframes quake{0%,100%{transform:translate(0,0)}10%{transform:translate(-18px,8px)}20%{transform:translate(16px,-10px)}30%{transform:translate(-14px,-6px)}40%{transform:translate(12px,10px)}55%{transform:translate(-8px,4px)}70%{transform:translate(6px,-4px)}85%{transform:translate(-3px,2px)}}
@keyframes glitch{0%,90%,100%{transform:translate(0,0);clip-path:inset(0 0 0 0)}92%{transform:translate(-8px,2px);clip-path:inset(20% 0 55% 0)}94%{transform:translate(8px,-2px);clip-path:inset(60% 0 10% 0)}96%{transform:translate(-5px,0);clip-path:inset(35% 0 35% 0)}}
@keyframes vign{0%,100%{box-shadow:inset 0 0 160px 20px var(--errc)}50%{box-shadow:inset 0 0 260px 60px var(--err)}}
@keyframes fall{0%{transform:translateY(-40px) rotate(0);opacity:0}10%{opacity:1}100%{transform:translateY(980px) rotate(var(--r));opacity:.9}}
@keyframes flipred{0%{transform:rotateX(0)}50%{transform:rotateX(90deg)}100%{transform:rotateX(0)}}
@keyframes launch{0%{transform:translateY(120px) scale(.8)}20%{transform:translateY(100px) scale(.8)}100%{transform:translateY(-520px) scale(1.05)}}
@keyframes flame{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.7)}}
@keyframes streak{0%{transform:translateY(-200px);opacity:0}30%{opacity:.8}100%{transform:translateY(1100px);opacity:0}}
@keyframes up{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
'''
UND = lambda: None
def replay_btn(): return f'<button class="hv" onClick="{{{{replay}}}}" style="position:absolute;top:20px;right:20px;z-index:9;height:44px;padding:0 20px 0 14px;border-radius:22px;border:1px solid var(--line);background:var(--s2);color:var(--on);display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500;cursor:pointer">{ic("refresh",18)}Replay animation</button>'
def shell_wrap(inner, w, h, bg, anim=''):
    return f'<div style="position:relative;width:{w};min-height:{h}px;flex:1;overflow:hidden;background:{bg}">{replay_btn()}<sc-if value="{{{{show}}}}" hint-placeholder-val="{{{{ true }}}}"><div style="position:absolute;inset:0;{anim}">{inner}</div></sc-if></div>'
def confetti(n, spread, seed, colors, mobile=False):
    r = random.Random(seed); out = ''
    import math
    for i in range(n):
        a = r.uniform(0, 2 * math.pi); d = r.uniform(.4, 1) * spread
        dx = int(math.cos(a) * d); dy = int(math.sin(a) * d * .8) - 80
        c = colors[i % len(colors)]; sz = r.choice([8, 10, 14]); rot = r.choice([-720, -540, 540, 720]); dl = r.uniform(.15, .6); du = r.uniform(2.2, 3.4)
        shape = 'border-radius:50%' if i % 3 == 0 else 'border-radius:3px'
        out += f'<span style="position:absolute;left:50%;top:42%;width:{sz}px;height:{sz*0.6 if i%2 else sz}px;{shape};background:{c};--dx:{dx}px;--dy:{dy}px;--r:{rot}deg;opacity:0;animation:burst {du:.2f}s cubic-bezier(.15,.7,.3,1) {dl:.2f}s both"></span>'
    return out
def letters(t, d0, step=.06, size=56, extra=''):
    return '<div style="display:flex;gap:2px;justify-content:center">' + ''.join(f'<span style="display:inline-block;font-size:{size}px;font-weight:800;letter-spacing:-1px;animation:letter .7s cubic-bezier(.2,.9,.3,1.2) {d0+i*step:.2f}s both;{extra}">{c}</span>' for i, c in enumerate(t)) + '</div>'
def center(c, top='50%'): return f'<div style="position:absolute;left:50%;top:{top};transform:translate(-50%,-50%);width:100%;display:flex;flex-direction:column;align-items:center;gap:20px;text-align:center">{c}</div>'

def ok(mobile=False):
    w = '390px' if mobile else '100%'; h = 844 if mobile else 900; cs = 150 if mobile else 200; ck = 88 if mobile else 110
    rings = ''.join(f'<span style="position:absolute;left:50%;top:42%;width:{cs}px;height:{cs}px;margin:-{cs//2}px 0 0 -{cs//2}px;border-radius:50%;border:4px solid {c};opacity:0;animation:shock 1.8s ease-out {d}s both"></span>' for c, d in [('var(--ok)', .1), ('var(--pri)', .3), ('var(--ter)', .5)])
    flash = '<div style="position:absolute;inset:0;background:#fff;opacity:0;animation:flashw .7s ease-out both"></div>'
    badge_ = f'<div style="position:relative;width:{cs}px;height:{cs}px;border-radius:50%;background:var(--ok);color:var(--bg);display:flex;align-items:center;justify-content:center;box-shadow:0 0 80px var(--ok);animation:pop 1s cubic-bezier(.2,1.4,.4,1) .15s both"><svg width="{ck}" height="{ck}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" stroke-dasharray="30" style="animation:draw .6s ease-out .7s both"/></svg></div>'
    title = letters('INSTALLED', .9, .06, 44 if mobile else 80, 'background:linear-gradient(90deg,var(--on),var(--ok),var(--on));background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:letter .7s cubic-bezier(.2,.9,.3,1.2) both,sheen 3s linear 2s infinite')
    ticks = '<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;max-width:420px">' + ''.join(f'<span style="width:16px;height:16px;border-radius:5px;background:var(--ok);animation:tick .4s ease-out {1.7+i*.07:.2f}s both"></span>' for i in range(14)) + '</div>'
    sub = f'<div style="font-size:{15 if mobile else 18}px;color:var(--on2);max-width:520px;animation:up .6s ease-out 1.6s both">GNS3 Material 1.0.0 is ready. 14 of 14 steps passed and updates are on.</div>'
    btns = f'<div style="display:flex;gap:12px;animation:up .6s ease-out 2.8s both">{btn("Launch","fill","rocket",56,"","Main.dc.html")}{btn("Show log","out","term",56) if not mobile else ""}</div>'
    snd = f'<div style="animation:up .6s ease-out 3s both">{badge("Success sound plays here, off by default","mut")}</div>'
    glow = '<div style="position:absolute;left:50%;top:42%;width:900px;height:900px;margin:-450px 0 0 -450px;border-radius:50%;background:radial-gradient(circle,var(--okc),transparent 65%);animation:pulse 3s infinite"></div>'
    inner = glow + rings + confetti(18 if mobile else 56, 240 if mobile else 640, 7, ['var(--ok)', 'var(--pri)', 'var(--ter)', 'var(--warn)', 'var(--pc)']) + center(badge_ + title + sub + ticks + btns + snd, '44%' if mobile else '47%') + flash
    return shell_wrap(inner, w, h, 'var(--bg)')
def fail(mobile=False):
    w = '390px' if mobile else '100%'; h = 844 if mobile else 900; cs = 150 if mobile else 190; ck = 88 if mobile else 108
    flash = '<div style="position:absolute;inset:0;background:var(--err);opacity:0;animation:flashw .8s ease-out both"></div>'
    vign = '<div style="position:absolute;inset:0;animation:vign 2.4s ease-in-out infinite"></div>'
    cracks = '<svg width="100%" height="100%" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0" aria-hidden="true">' + ''.join(f'<path d="{d}" fill="none" stroke="var(--err)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1000" style="stroke-dashoffset:1000;animation:draw2 .9s ease-out {dl}s forwards"/>' for d, dl in [('M720 380 L600 300 L560 220 L480 180', .2), ('M720 380 L840 290 L900 210 L980 170', .25), ('M720 380 L660 480 L580 540 L520 640', .3), ('M720 380 L800 470 L870 560 L960 620', .35)]) + '</svg>'
    shards = ''.join(f'<span style="position:absolute;left:{x}%;top:0;width:{s}px;height:{s*2}px;background:var(--err);clip-path:polygon(0 0,100% 30%,40% 100%);--r:{r}deg;opacity:0;animation:fall {d}s ease-in {dl}s infinite"></span>' for x, s, r, d, dl in [(8,10,300,5,.4),(18,14,-260,6,1.2),(30,8,420,4.5,.8),(44,12,-380,5.5,1.8),(58,9,330,4.8,.6),(70,13,-300,6.2,1.4),(82,10,400,5.2,.2),(92,8,-340,4.4,1.0)])
    badge_ = f'<div style="width:{cs}px;height:{cs}px;border-radius:50%;background:var(--err);color:var(--bg);display:flex;align-items:center;justify-content:center;box-shadow:0 0 90px var(--err);animation:slam .7s cubic-bezier(.2,1.2,.4,1) .1s both"><svg width="{ck}" height="{ck}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></div>'
    fs = 44 if mobile else 80
    t = f'<div style="position:relative;font-size:{fs}px;font-weight:800;letter-spacing:-1px;animation:letter .6s ease-out .7s both"><span style="position:absolute;left:0;top:0;color:var(--err);animation:glitch 3s infinite 1.5s" aria-hidden="true">INSTALL FAILED</span><span style="position:absolute;left:0;top:0;color:var(--ter);mix-blend-mode:screen;animation:glitch 3s infinite 1.6s" aria-hidden="true">INSTALL FAILED</span>INSTALL FAILED</div>'
    rows = ''.join(f'<div style="display:flex;align-items:center;gap:10px;height:30px;padding:0 12px;border-radius:10px;background:{"var(--errc)" if i==8 else "var(--s2)"};font-size:13px;animation:{"flipred .6s ease-in-out " + str(1.6+i*.12) + "s both" if i==8 else "up .4s ease-out " + str(1.2+i*.08) + "s both"};{"border:1px solid var(--err)" if i==8 else ""}"><span style="color:var(--{"err" if i==8 else ("ok" if i<8 else "on2")})">{ic("x" if i==8 else ("check" if i<8 else "more"),14,2.6)}</span><span style="flex:1;text-align:left;color:{"var(--on2)" if i>8 else "var(--on)"}">{n}</span><span style="color:var(--on2);font-size:12px">{"Failed" if i==8 else ("Done" if i<8 else "Skipped")}</span></div>' for i, n in enumerate(['Check system', 'Download files', 'Verify files', 'Unpack app', 'Install Chocolatey', 'Install Node', 'Install Git', 'Install dockview', 'Install Python', 'Create shortcuts', 'Register updater', 'Write settings', 'Run self test', 'Finish']) if i < (9 if mobile else 11))
    log = f"<div style=\"width:100%;max-width:560px;text-align:left;font-family:'Roboto Mono',monospace;font-size:12.5px;line-height:1.7;padding:14px 18px;border-radius:18px;background:var(--s2);border:1px solid var(--err);animation:up .6s ease-out 2.4s both\">choco install python3 --yes<br><span style=\"color:var(--err)\">Error: exit code 1603, feature already running</span></div>"
    steps = f'<div style="width:100%;max-width:560px;display:flex;flex-direction:column;gap:4px">{rows}</div>'
    btns = f'<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;animation:up .6s ease-out 2.8s both">{btn("Retry step","fill","refresh",56,"","InstallOk.dc.html")}{btn("Copy log","out","copy",56)}{btn("Open log folder","out","folder",56) if not mobile else ""}</div>'
    cnt = center(badge_ + t + steps + log + btns, '50%')
    inner = vign + cracks + shards + cnt + flash
    return shell_wrap(inner, w, h, 'var(--bg)', 'animation:quake .9s ease-out .05s both;')
def deploy(mobile=False):
    w = '390px' if mobile else '100%'; h = 844 if mobile else 900
    stars = ''.join(f'<span style="position:absolute;left:{x}%;top:0;width:2px;height:{l}px;background:linear-gradient(var(--pri),transparent);animation:streak {d}s linear {dl}s infinite"></span>' for x, l, d, dl in [(6,120,1.6,0),(14,80,2.1,.4),(23,140,1.4,.9),(33,90,1.9,.2),(45,130,1.5,.7),(57,100,2.0,.1),(66,150,1.3,.5),(77,90,1.8,1.0),(86,120,1.6,.3),(94,80,2.2,.6)])
    rocket = f'<div style="position:absolute;left:50%;top:60%;margin-left:-40px;width:80px;animation:launch 3s cubic-bezier(.5,0,.8,.4) .3s both"><div style="width:80px;height:80px;border-radius:26px;background:var(--pri);color:var(--onpri);display:flex;align-items:center;justify-content:center;box-shadow:0 0 60px var(--pri)">{ic("rocket",44,1.8)}</div><div style="width:24px;height:90px;margin:-6px auto 0;border-radius:0 0 20px 20px;background:linear-gradient(var(--warn),var(--err),transparent);transform-origin:top;animation:flame .2s infinite"></div></div>'
    rings = ''.join(f'<span style="position:absolute;left:50%;top:60%;width:200px;height:200px;margin:-100px 0 0 -100px;border-radius:50%;border:3px solid {c};opacity:0;animation:shock 1.6s ease-out {d}s both"></span>' for c, d in [('var(--pri)', 3.2), ('var(--ter)', 3.4)])
    live = center(f'<div style="animation:up .6s ease-out 3.4s both">{badge("Live","ok")}</div>' + letters('DEPLOYED', 3.5, .06, 40 if mobile else 72) + f'<div style="width:{"340px" if mobile else "560px"};display:flex;flex-direction:column;gap:10px;animation:up .6s ease-out 4.2s both">{field("Link","https://gns3-lab.example.net","link",True)}{field("Or SSH, key already added","ssh -i gns3-lab.pem ubuntu@203.0.113.7","term",True)}</div><div style="display:flex;gap:12px;animation:up .6s ease-out 4.6s both">{btn("Open link","fill","globe",52)}{btn("Copy SSH","out","copy",52)}</div>', '52%')
    inner = f'<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 100%,var(--glowc),transparent 60%)"></div>' + stars + rocket + rings + live
    return shell_wrap(inner, w, h, 'var(--bg)')
P['InstallOk'] = page('Install success', 'Settings', ok(False), 900, 1440, None, False, CSS)
P['InstallFail'] = page('Install failure', 'Settings', fail(False), 900, 1440, None, False, CSS + '@keyframes draw2{to{stroke-dashoffset:0}}')
P['MobileInstallOk'] = page('Install success mobile', 'Settings', ok(True), 844, 390, None, False, CSS)
P['MobileInstallFail'] = page('Install failure mobile', 'Settings', fail(True), 844, 390, None, False, CSS + '@keyframes draw2{to{stroke-dashoffset:0}}')
P['DeploySuccess'] = page('Deploy launch', 'Deploy', deploy(False), 900, 1440, None, False, CSS)
P['MobileDeploySuccess'] = page('Deploy launch mobile', 'Deploy', deploy(True), 844, 390, None, False, CSS)
