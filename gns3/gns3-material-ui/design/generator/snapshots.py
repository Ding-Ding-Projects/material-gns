# Renders a static snapshot of every board for the project site's Canvas page.
# Usage: python snapshots.py <design dir> <output dir>
# Set SNAPSHOT_BROWSER to a Chromium-based browser program to use it instead of the bundled one.
import json, re, sys, os, pathlib
from playwright.sync_api import sync_playwright
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
canvas = json.loads((src / 'canvas.json').read_text(encoding='utf-8'))
JS = r'''(code)=>{
 class DCLogic{constructor(){this.state={};this.props={}}setState(){}}
 const C=new Function('DCLogic',code+';return Component')(DCLogic);const c=new C();let v={};try{v=c.renderVals()}catch(e){}
 const get=k=>{k=k.trim();if(k==='true')return true;if(k==='false')return false;return v[k]};
 const sub=s=>s.replace(/\{\{([^}]*)\}\}/g,(_,k)=>{const x=get(k);return typeof x==='function'||x==null?'':String(x)});
 const path=(o,k)=>k.split('.').reduce((a,p)=>a==null?a:a[p],o);
 const fill=(root,name,item)=>{const re=new RegExp('\\{\\{\\s*'+name+'(\\.[\\w.]+)?\\s*\\}\\}','g');const rep=s=>s.replace(re,(_,f)=>{const x=f?path(item,f.slice(1)):item;return x==null?'':String(x)});const w2=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let m=root;do{if(m.nodeType===3){if(m.nodeValue.includes('{{'))m.nodeValue=rep(m.nodeValue)}else for(const a of [...m.attributes])if(a.value.includes('{{'))a.value=rep(a.value)}while(m=w2.nextNode())};
 let f;while(f=document.querySelector('sc-for')){const lm=(f.getAttribute('list')||'').match(/\{\{([^}]*)\}\}/);const list=(lm&&get(lm[1]))||[];const as=f.getAttribute('as');const frag=document.createDocumentFragment();(Array.isArray(list)?list:[]).forEach(it=>{const box=f.closest('svg')?document.createElementNS('http://www.w3.org/2000/svg','g'):document.createElement('div');box.innerHTML=f.innerHTML;fill(box,as,it);while(box.firstChild)frag.append(box.firstChild)});f.replaceWith(frag)}
 document.querySelectorAll('sc-if').forEach(n=>{const m=(n.getAttribute('value')||'').match(/\{\{([^}]*)\}\}/);if(m&&!get(m[1]))n.remove()});
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){if(n.nodeType===3){if(n.nodeValue.includes('{{'))n.nodeValue=sub(n.nodeValue)}else for(const a of [...n.attributes])if(a.value.includes('{{'))a.value=sub(a.value)}
}'''
with sync_playwright() as p:
    exe = os.environ.get('SNAPSHOT_BROWSER') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
    b = p.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--no-sandbox'])
    meta = []
    for k, bd in canvas['boards'].items():
        html = (src / k).read_text(encoding='utf-8')
        code = re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>', html, re.S).group(1)
        body = re.search(r'<x-dc>(.*)</x-dc>', html, re.S).group(1)
        body = re.sub(r'</?helmet>', '', body).replace('https://fonts.googleapis.com', 'about:blank#')
        pg = b.new_page(viewport={'width': bd['w'], 'height': bd['h']})
        pg.set_content('<!doctype html><html><head><style>*,*:before,*:after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}</style></head><body style="margin:0">' + body + '</body></html>')
        pg.evaluate(JS, code); pg.wait_for_timeout(150)
        name = k.replace('.dc.html', '')
        pg.screenshot(path=str(out / f'{name}.jpg'), type='jpeg', quality=72)
        pg.close()
        page = next((g['name'] for g in canvas['pages'] if g['id'] == bd.get('page')), '')
        meta.append({'id': name, 'title': bd.get('title', name), 'page': page, 'w': bd['w'], 'h': bd['h']})
    b.close()
order = {g['name']: i for i, g in enumerate(canvas['pages'])}
meta.sort(key=lambda m: (order.get(m['page'], 99), canvas['order'].index(m['id'] + '.dc.html') if m['id'] + '.dc.html' in canvas['order'] else 0))
(out / 'boards.json').write_text(json.dumps({'pages': [g['name'] for g in canvas['pages']], 'boards': meta}, indent=0), encoding='utf-8')
print(len(meta), 'snapshots')
