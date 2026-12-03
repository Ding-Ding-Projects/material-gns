class DCLogic {
  constructor() {
    this.state = {};
    this.props = {dark: localStorage.getItem('dark') !== 'false'};
  }
  setState(update) {
    Object.assign(this.state, update);
    if (typeof update.dark === 'boolean') localStorage.setItem('dark', String(update.dark));
    this.redraw();
  }
}
function mountBoard(Board) {
  const instance = new Board();
  const screen = document.querySelector('#screen');
  const menu = document.querySelector('#screens');
  const current = location.pathname.split('/').pop().replace('index.html','Main.dc.html') || 'Main.dc.html';
  function filterScreens(query) {
    const term = query.trim().toLocaleLowerCase();
    const matches = routes.filter(([, title]) => title.toLocaleLowerCase().includes(term));
    menu.replaceChildren(...matches.map(([file,title]) => new Option(title,file)));
    if (matches.some(([file]) => file === current)) menu.value = current;
    menu.disabled = !matches.length;
    if (!matches.length) menu.add(new Option('No matching screens',''));
  }
  const searchSelector = 'input[aria-label="Search"]';
  screen.addEventListener('input', event => {
    if (event.target.matches(searchSelector)) filterScreens(event.target.value);
  });
  screen.addEventListener('keydown', event => {
    if (!event.target.matches(searchSelector)) return;
    if (event.key === 'Escape') {
      event.target.value = '';
      filterScreens('');
    } else if (event.key === 'Enter' && !menu.disabled && event.target.value.trim()) {
      location.assign(menu.value);
    } else if (event.key === 'ArrowDown' && !menu.disabled) {
      event.preventDefault();
      menu.focus();
    }
  });
  const lookup = (scope, key) => key.trim().split('.').reduce((value, part) => value?.[part], scope);
  function expand(node, scope) {
    const substitute = text => text.replace(/{{\s*([\w.$]+)\s*}}/g, (_, key) => lookup(scope,key) ?? '');
    if (node.nodeType === Node.TEXT_NODE) {
      node.nodeValue = substitute(node.nodeValue);
      return;
    }
    const bound = attr => lookup(scope,(node.getAttribute(attr) || '').replace(/[{}]/g,''));
    if (node.localName === 'sc-for') {
      for (const item of bound('list') || []) {
        const nested = {...scope,[node.getAttribute('as')]:item};
        for (const child of [...node.childNodes]) {
          const copy = child.cloneNode(true);
          node.before(copy);
          expand(copy,nested);
        }
      }
      node.remove();
      return;
    }
    if (node.localName === 'sc-if' && !bound('value')) { node.remove(); return; }
    for (const attr of [...node.attributes || []]) {
      if (attr.name.startsWith('on')) {
        const callback = bound(attr.name);
        node.removeAttribute(attr.name);
        if (typeof callback === 'function') node.addEventListener(attr.name.slice(2).toLowerCase(),callback);
      } else if (attr.value.includes('{{')) node.setAttribute(attr.name,substitute(attr.value));
    }
    for (const child of [...node.childNodes]) expand(child,scope);
  }
  instance.redraw = () => {
    const fragment = document.querySelector('#board').content.cloneNode(true);
    const scope = {true:true,false:false,...instance.renderVals()};
    for (const node of [...fragment.childNodes]) expand(node, scope);
    screen.replaceChildren(fragment);
    filterScreens(screen.querySelector(searchSelector)?.value || '');
  };
  menu.onchange = () => location.assign(menu.value);
  instance.redraw();
}
