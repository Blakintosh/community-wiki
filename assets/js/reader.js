(() => {
  const prose = document.querySelector('.doc-prose');
  const outline = document.querySelector('#outline');
  const list = document.querySelector('#TableOfContents');
  const toggle = outline.querySelector('button');
  const here = outline.querySelector('#outline-here');
  const bar = document.getElementById('inline-outline');
  const wide = matchMedia('(min-width: 80rem)');
  const header = document.querySelector('.site-header');
  const headings = [];
  const stack = [];
  const ignored = '.alert, .admonition, [role="note"], [data-lui-positioning-demo], nav';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  const glyph = (d, size = 18) => '<svg class="icon" aria-hidden="true" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="' + d + '"/></svg>';
  const path = location.pathname;

  // Callouts: a quote that opens with a bold Note, Tip, Important or Warning
  // label becomes an alert. Every alert gets an icon for its intent.
  for (const quote of prose.querySelectorAll('blockquote')) {
    const title = quote.querySelector('p:first-child > strong:first-child');
    if (!title || !/^(note|tip|important|warning):?$/i.test(title.textContent.trim())) continue;
    quote.className = 'alert alert-primary';
    title.className = 'alert-heading';
    title.textContent = title.textContent.trim().replace(/:$/, '');
    quote.prepend(title);
  }
  // A prose paragraph written as "Note, that …" reads as a note callout.
  for (const paragraph of prose.querySelectorAll(':scope > p')) {
    const lead = paragraph.firstChild;
    if (lead?.nodeType !== Node.TEXT_NODE || !/^Note,\s+that\s+\S/.test(lead.textContent)) continue;
    const rest = lead.textContent.replace(/^Note,\s+that\s+/, '');
    lead.textContent = rest[0].toUpperCase() + rest.slice(1);
    const note = element('aside', 'alert alert-info');
    note.setAttribute('role', 'note');
    const body = element('p');
    body.append(...paragraph.childNodes);
    note.append(element('div', 'alert-heading', 'Note'), body);
    paragraph.replaceWith(note);
  }
  for (const label of prose.querySelectorAll('.alert-heading, .admonition-title')) {
    const warning = /warning|important|caution/i.test(label.textContent);
    const tip = /tip|example/i.test(label.textContent);
    if (warning) label.parentElement.classList.add('alert-warning');
    else if (tip) label.parentElement.classList.add('alert-success');
    const d = warning ? 'M12 3 2 21h20zM12 9v5m0 3v.5'
      : tip ? 'M9 18h6m-5 3h4M9 15c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7z'
      : 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5';
    label.insertAdjacentHTML('afterbegin', glyph(d));
  }
  // Rouge has no CSV lexer: tint the header row, text and numbers.
  for (const csv of prose.querySelectorAll('pre code.language-csv, .language-csv pre code')) {
    let row = 0;
    csv.replaceChildren(...csv.textContent.split(/(,|\n)/).map(text => {
      if (text === '\n') row++;
      if (text === ',' || !text.trim()) return text;
      const field = element('span', row === 0 ? 'k' : isNaN(Number(text)) ? 's' : 'm', text);
      return field;
    }));
  }

  for (const heading of prose.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    if (heading.closest(ignored) || heading.classList.contains('alert-heading')) continue;
    const label = heading.textContent.trim();
    if (!label) continue;
    if (!heading.id) {
      const base = label.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '') || 'section';
      let id = base, suffix = 1;
      while (document.getElementById(id)) id = base + '-' + suffix++;
      heading.id = id;
    }
    const href = '#' + encodeURIComponent(heading.id);
    heading.tabIndex = -1;
    const anchor = element('a', 'headerlink');
    anchor.href = href;
    anchor.setAttribute('aria-label', 'Link to ' + label);
    anchor.innerHTML = '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 6l2-2a4.25 4.25 0 0 1 6 6l-2 2M6 8l-2 2a4.25 4.25 0 0 0 6 6l2-2M7 13l6-6"/></svg>';
    heading.append(anchor);

    const level = Number(heading.tagName[1]);
    while (stack.length && stack.at(-1).level >= level) stack.pop();
    const parent = stack.at(-1);
    const entry = { heading, level, link: parent?.link };
    if (stack.length < 2) {
      const row = element('li');
      const link = element('a', '', label);
      link.href = href;
      row.append(link);
      if (parent && !parent.children) {
        parent.children = element('ul');
        parent.link.parentElement.append(parent.children);
      }
      (parent?.children || list).append(row);
      entry.link = link;
    }
    stack.push(entry);
    headings.push(entry);
  }

  let active, passed, pending;
  function update() {
    pending = false;
    const threshold = header.getBoundingClientRect().bottom + (wide.matches ? 0 : toggle.offsetHeight) + 24;
    const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let next = headings[0].link;
    passed = null;
    for (const entry of headings) {
      if (!atEnd && entry.heading.getBoundingClientRect().top > threshold) break;
      next = entry.link;
      passed = entry.heading;
    }
    if (active !== next) {
      active?.removeAttribute('aria-current');
      active = next;
      active.setAttribute('aria-current', 'location');
      here.textContent = active.textContent;
    }
    if (!list.hidden && !list.contains(document.activeElement)) {
      const top = active.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (top < 0 || top + active.offsetHeight > list.clientHeight) list.scrollTop += top - list.clientHeight / 2;
    }
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  function expand(open) {
    toggle.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
    schedule();
  }
  function mount() {
    if (wide.matches) document.getElementById('outline-rail').prepend(outline);
    else bar.append(outline);
    toggle.hidden = wide.matches;
    outline.hidden = false;
    expand(wide.matches);
  }
  if (headings.length && !prose.hasAttribute('data-no-outline')) {
    mount();
    wide.addEventListener('change', mount);
    toggle.addEventListener('click', () => expand(list.hidden));
    // Under the header the list opens over the page, so close it like a menu.
    document.addEventListener('click', event => {
      if (!wide.matches && !list.hidden && !outline.contains(event.target)) expand(false);
    });
    outline.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || wide.matches || list.hidden) return;
      expand(false);
      toggle.focus({ preventScroll: true });
    });
    list.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (!wide.matches) expand(false);
      document.getElementById(decodeURIComponent(link.hash.slice(1)))?.focus({ preventScroll: true });
      schedule();
    });
    for (const type of ['scroll', 'resize', 'hashchange', 'popstate', 'pageshow']) {
      window.addEventListener(type, schedule, { passive: true });
    }
    new ResizeObserver(schedule).observe(prose.closest('article'));
    document.fonts.ready.then(schedule);
    prose.addEventListener('load', schedule, true);
  }

  // Guides are followed step by step beside the tools. Remember the unfinished
  // one in this browser so home can offer it. Reaching the end clears it.
  if (path.includes('/docs/') && headings.length) {
    const key = 'bmt-wiki-place';
    const save = () => {
      const length = prose.getBoundingClientRect().bottom + scrollY - innerHeight;
      const done = length <= 0 || scrollY >= length - 40;
      try {
        if (!done && passed && scrollY > innerHeight / 2) {
          localStorage.setItem(key, JSON.stringify({
            path, title: document.querySelector('.doc-header h1').textContent, id: passed.id,
            section: passed.firstChild.textContent.trim()
          }));
        } else if (done && JSON.parse(localStorage.getItem(key))?.path === path) localStorage.removeItem(key);
      } catch {}
    };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  }

  const languageNames = {
    c: 'C', cpp: 'C++', gsc: 'GSC', lua: 'Lua', json: 'JSON', csv: 'CSV', text: 'Code', plaintext: 'Code'
  };
  for (const pre of prose.querySelectorAll('pre')) {
    if (pre.closest('.lineno, .rouge-gutter, .code-box, [data-lui-positioning-demo]')) continue;
    const source = pre.querySelector('code') || pre;
    let language = source.closest('[class*="language-"]')?.className.match(/\blanguage-([^\s]+)/)?.[1];
    // Rouge reads game scripts with C-family lexers. Name them for the reader.
    if (language === 'cpp' && path.includes('/docs/mapping/')) language = 'GSC';
    if (language === 'c' && path.includes('/docs/lui/')) language = 'CSC';
    if (language === 'c' && /\/music-states(\.html)?$/.test(path)) language = 'GSC';
    const block = pre.closest('.rouge-table') || pre;
    const box = element('div', 'code-box');
    const tools = element('div', 'code-tools');
    const button = element('button');
    button.type = 'button';
    const label = element('span');
    const copyIcon = glyph('M8 8h12v13H8zM16 5V3H3v13h2', 15);
    const resetLabel = () => { label.innerHTML = copyIcon; label.append('Copy'); };
    resetLabel();
    button.append(label);
    const status = element('span', 'sr-only');
    status.setAttribute('role', 'status');
    tools.append(element('span', '', languageNames[language] || language || 'Code'), button, status);
    block.before(box);
    box.append(tools, block);
    const lines = source.textContent.trimEnd().split('\n').length;
    if (lines > 24) {
      const more = element('button', 'code-expand');
      more.type = 'button';
      const setExpanded = open => {
        more.setAttribute('aria-expanded', String(open));
        more.textContent = open ? 'Collapse example ↑' : 'Show all ' + lines + ' lines ↓';
        box.classList.toggle('short-code', !open);
      };
      setExpanded(false);
      more.addEventListener('click', () => {
        const close = more.getAttribute('aria-expanded') === 'true';
        setExpanded(!close);
        if (close) box.scrollIntoView({ block: 'start' });
      });
      box.append(more);
    }
    let timer, attempt = 0;
    button.addEventListener('click', async () => {
      const current = ++attempt;
      clearTimeout(timer);
      let message;
      try {
        if (!window.isSecureContext || !navigator.clipboard?.writeText) throw new Error();
        await navigator.clipboard.writeText(source.textContent);
        if (attempt !== current) return;
        message = '✓ Copied';
      } catch {
        if (attempt !== current) return;
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(source);
        selection.removeAllRanges();
        selection.addRange(range);
        // Insecure origins deny async writes. Supply the unformatted source to a
        // synchronous copy so wrapping never changes it.
        let copied = false;
        const copyText = event => {
          if (!event.clipboardData) return;
          event.clipboardData.setData('text/plain', source.textContent);
          event.preventDefault();
          copied = true;
        };
        document.addEventListener('copy', copyText, { once: true });
        try { copied = document.execCommand('copy') && copied; } catch { copied = false; }
        finally { document.removeEventListener('copy', copyText); }
        if (copied) selection.removeAllRanges();
        message = copied ? '✓ Copied' : matchMedia('(pointer: coarse)').matches ? 'Copy manually'
          : /Mac|iPhone|iPad/.test(navigator.platform) ? 'Press ⌘C' : 'Press Ctrl+C';
      }
      label.textContent = status.textContent = message;
      button.classList.toggle('copied', message === '✓ Copied');
      timer = setTimeout(() => {
        resetLabel();
        button.classList.remove('copied');
        status.textContent = '';
      }, 1500);
    });
  }

  // A failed external image has a permanent text alternative and local download.
  // Handle errors that occurred before this deferred script loaded, too.
  for (const fallback of prose.querySelectorAll('.media-fallback')) {
    const image = fallback.previousElementSibling;
    if (!(image instanceof HTMLImageElement)) continue;
    const unavailable = () => { image.hidden = true; };
    if (image.complete && !image.naturalWidth) unavailable();
    else image.addEventListener('error', unavailable, { once: true });
  }

  const widths = new ResizeObserver(entries => {
    for (const { target } of entries) {
      if (target.scrollWidth > target.clientWidth) target.tabIndex = 0;
      else target.removeAttribute('tabindex');
    }
  });
  for (const table of prose.querySelectorAll('table')) {
    if (table.closest('.highlight, .code-box, .rouge-table')) continue;
    const cells = [...table.querySelectorAll('td, th')];
    if (cells.length && cells.every(cell => cell.querySelector('img') && !cell.textContent.trim())) {
      table.classList.add('screenshots');
      continue;
    }
    const region = element('div', 'table-scroll');
    region.setAttribute('role', 'region');
    const title = table.caption?.textContent || cells.slice(0, 3).map(cell => cell.textContent.trim()).join(', ');
    region.setAttribute('aria-label', title || 'Table');
    table.before(region);
    region.append(table);
    widths.observe(region);
  }

  // Reading progress: a hairline under the header, from the top of the page to
  // the end of the prose.
  const progress = document.querySelector('#progress');
  if (progress) {
    let waiting = false;
    const measure = () => {
      waiting = false;
      const length = prose.getBoundingClientRect().bottom + scrollY - innerHeight;
      const value = length > 0 ? Math.min(1, Math.max(0, scrollY / length)) : 1;
      progress.style.transform = 'scaleX(' + value + ')';
    };
    const queue = () => {
      if (!waiting) requestAnimationFrame(measure);
      waiting = true;
    };
    for (const type of ['scroll', 'resize']) window.addEventListener(type, queue, { passive: true });
    new ResizeObserver(queue).observe(prose.closest('article') || prose);
    queue();
  }

  // Screenshots open full size in a viewer. Linked images keep their link.
  const viewer = document.querySelector('#image-viewer');
  const shots = [...document.querySelectorAll('main article img')].filter(image =>
    !image.closest('a, [data-lui-positioning-demo]') && !image.hidden);
  if (viewer && shots.length) {
    const stage = viewer.querySelector('#image-stage');
    const name = viewer.querySelector('#image-name');
    const counter = viewer.querySelector('#image-count');
    const size = viewer.querySelector('#image-size');
    const picture = new Image();
    picture.id = 'full-image';
    let cursor = 0, list = shots;
    // An external image can fail and hide after setup. Step through the rest.
    const show = (index, from) => {
      list = shots.filter(shot => !shot.hidden);
      if (from) index = list.indexOf(from);
      cursor = (index + list.length) % list.length;
      const source = list[cursor];
      picture.src = source.currentSrc || source.src;
      picture.alt = source.alt;
      stage.replaceChildren(picture);
      stage.classList.remove('original');
      size.setAttribute('aria-pressed', 'false');
      name.textContent = source.alt || 'Screenshot';
      counter.textContent = (cursor + 1) + ' / ' + list.length;
      for (const step of viewer.querySelectorAll('[data-step]')) step.hidden = list.length === 1;
    };
    const toggleSize = () => {
      size.setAttribute('aria-pressed', String(stage.classList.toggle('original')));
      stage.scrollTo(0, 0);
    };
    size.addEventListener('click', toggleSize);
    picture.addEventListener('click', toggleSize);
    for (const step of viewer.querySelectorAll('[data-step]')) {
      step.addEventListener('click', () => show(cursor + Number(step.dataset.step)));
    }
    viewer.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      show(cursor + (event.key === 'ArrowLeft' ? -1 : 1));
    });
    viewer.addEventListener('close', () => { if (!viewer.open) picture.remove(); });
    shots.forEach(image => {
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-haspopup', 'dialog');
      image.setAttribute('aria-label', 'Enlarge ' + (image.alt || 'screenshot'));
      image.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        image.click();
      });
      image.addEventListener('click', () => {
        show(0, image);
        viewer.dispatchEvent(new CustomEvent('wiki-open', { detail: image }));
      });
    });
  }
})();
