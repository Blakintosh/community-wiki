(() => {
  const root = document.documentElement;
  const theme = document.querySelector('#theme-toggle');
  const key = 'bmt-wiki-theme';
  const system = window.matchMedia?.('(prefers-color-scheme: light)');
  let choice = root.dataset.theme;
  delete root.dataset.theme;
  let frame;

  function applyTheme() {
    const light = choice ? choice === 'light' : !!system?.matches;
    root.classList.add('no-motion');
    root.classList.toggle('light', light);
    root.classList.toggle('dark', !light);
    root.style.colorScheme = light ? 'light' : 'dark';
    document.querySelector('meta[name="theme-color"]').content = light ? '#fafafb' : '#222226';
    theme.title = light ? 'Switch to dark mode' : 'Switch to light mode';
    theme.setAttribute('aria-label', theme.title);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => root.classList.remove('no-motion'));
    });
  }

  theme.addEventListener('click', () => {
    choice = root.classList.contains('dark') ? 'light' : 'dark';
    applyTheme();
    try { localStorage.setItem(key, choice); } catch {}
  });
  system?.addEventListener('change', () => { if (!choice) applyTheme(); });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    choice = ['dark', 'light'].includes(event.newValue) ? event.newValue : null;
    applyTheme();
  });
  applyTheme();
  theme.hidden = false;

  // At the top the header is part of the page's band. It gets its own surface
  // once the page moves under it. Home adds the search field after its own is gone.
  const bar = document.querySelector('.site-header');
  const heroSearch = document.querySelector('.hero-search');
  const settle = () => {
    bar.classList.toggle('stuck', scrollY > 8);
    if (heroSearch) document.body.classList.toggle('past', heroSearch.getBoundingClientRect().bottom < bar.offsetHeight);
  };
  window.addEventListener('scroll', settle, { passive: true });
  window.addEventListener('resize', settle);
  settle();

  // The family menu closes behind a link, including one to this page.
  const family = document.querySelector('#family-menu');
  family.addEventListener('click', event => { if (event.target.closest('a')) family.hidePopover?.(); });

  const sidebar = document.querySelector('#sidebar');
  const sections = document.querySelector('#sections');
  const drawer = document.querySelector('#drawer');
  const menu = document.querySelector('#menu-toggle');
  const hide = document.querySelector('#hide-sections');
  const show = document.querySelector('#show-sections');
  const compact = matchMedia('(width < 56rem)');
  let collapsed = false;
  try { collapsed = sessionStorage.getItem('bmt-hide-sections') === 'true'; } catch {}

  // The tree remembers what the reader opened and closed. The branch that holds
  // the current page is always open.
  let branches = {};
  try { branches = JSON.parse(localStorage.getItem('bmt-wiki-tree')) || {}; } catch {}
  document.querySelectorAll('.tree-row .disclosure, .topic .disclosure').forEach(button => {
    const id = button.getAttribute('aria-controls');
    const list = document.getElementById(id);
    const set = open => {
      list.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    };
    set(!!list.querySelector('[aria-current]') || (branches[id] ?? button.getAttribute('aria-expanded') === 'true'));
    button.hidden = false;
    button.addEventListener('click', () => {
      set(list.hidden);
      branches[id] = !list.hidden;
      try { localStorage.setItem('bmt-wiki-tree', JSON.stringify(branches)); } catch {}
    });
  });

  function reveal(scroller) {
    const link = sidebar.querySelector('[aria-current]');
    // The general links sit last. Following them would open the list half way down.
    if (!link || !scroller.clientHeight || link.closest('.tree-general')) return;
    const top = link.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    if (top < 0 || top + link.offsetHeight > scroller.clientHeight) {
      scroller.scrollTop += top - scroller.clientHeight / 2;
    }
  }

  function mount() {
    if (drawer.open) drawer.close();
    const sheet = compact.matches || !show;
    (sheet ? document.querySelector('#drawer-sections') : sections).append(sidebar);
    // Home lists every guide itself, so a wide window needs no menu there.
    menu.hidden = !compact.matches;
    hide.hidden = sheet;
    if (show) show.hidden = sheet || !collapsed;
    document.body.classList.toggle('collapsed', !sheet && collapsed);
    if (!sheet && !collapsed) reveal(sections);
  }

  function setCollapsed(value) {
    collapsed = value;
    try { sessionStorage.setItem('bmt-hide-sections', String(value)); } catch {}
    mount();
    (value ? show : hide).focus({ preventScroll: true });
  }

  hide.addEventListener('click', () => setCollapsed(true));
  show?.addEventListener('click', () => setCollapsed(false));
  compact.addEventListener('change', mount);
  mount();
  document.querySelector('.fallback-menu').remove();

  // Native modal dialogs handle Escape and inertness. Save the invoker even on
  // browsers where pointer activation doesn't move focus to a button.
  document.querySelectorAll('dialog').forEach(dialog => {
    let invoker, position;
    dialog.addEventListener('wiki-open', event => {
      invoker = event.detail;
      position = scrollY;
      dialog.showModal();
    });
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (dialog.open || document.querySelector('dialog[open]')) return;
      invoker?.focus({ preventScroll: true });
      if (position != null && document.visibilityState === 'visible') window.scrollTo(0, position);
    });
  });
  menu.addEventListener('click', () => {
    drawer.dispatchEvent(new CustomEvent('wiki-open', { detail: menu }));
    reveal(drawer.querySelector('.drawer-body'));
  });
  drawer.addEventListener('click', event => {
    if (event.target.closest('a')) drawer.close();
  });

  const backTop = document.querySelector('.flush .back-top');
  if (backTop) {
    const updateBackTop = () => {
      // Measure without the link so its own visibility cannot change the threshold.
      const extra = backTop.hidden ? 0 : backTop.offsetHeight + parseFloat(getComputedStyle(backTop).marginTop);
      backTop.hidden = document.documentElement.scrollHeight - extra < innerHeight * 1.5;
    };
    // The link itself affects body height. Write outside the observer delivery cycle.
    new ResizeObserver(() => requestAnimationFrame(updateBackTop)).observe(document.body);
    window.addEventListener('resize', updateBackTop);
  }

  // Home: the pipeline blueprint lights the deck under the pointer or focus.
  const plate = document.querySelector('.blueprint');
  if (plate) {
    const activate = part => {
      plate.dataset.active = part || '';
      plate.querySelectorAll('.stage').forEach(stage => stage.classList.toggle('lit', !!part && stage.dataset.part === part));
    };
    plate.addEventListener('pointerover', event => activate(event.target.closest('[data-part]')?.dataset.part));
    plate.addEventListener('pointerleave', () => activate(''));
    plate.addEventListener('focusin', event => activate(event.target.dataset.part));
    plate.addEventListener('focusout', () => activate(''));
    plate.querySelectorAll('.part').forEach(part => part.addEventListener('click', () => {
      plate.querySelector('.stage-' + part.dataset.part)?.click();
    }));
  }

  // Directories: filter the static rows, and show a pipeline stage from ?stage=N.
  const catalog = document.querySelector('.catalog');
  const filters = document.querySelector('.filters');
  if (catalog && filters) {
    const field = filters.querySelector('input');
    const count = filters.querySelector('[role="status"]');
    const nothing = document.querySelector('.nothing');
    const rows = [...catalog.querySelectorAll('.entry')];

    const stages = JSON.parse(document.querySelector('#stages')?.textContent || '[]');
    const choice = new URLSearchParams(location.search).get('stage');
    const stage = choice != null && /^\d+$/.test(choice) ? stages[Number(choice)] : null;
    if (stage) {
      const head = document.querySelector('.page-head');
      head.querySelector('h1').textContent = stage.name;
      head.querySelector('p').textContent = stage.caption;
      const current = head.querySelector('.breadcrumbs [aria-current]');
      const all = document.querySelector('.switches [data-all]');
      const crumb = document.createElement('li');
      const link = document.createElement('a');
      link.href = all.href;
      link.textContent = 'All guides';
      crumb.append(link);
      current.before(crumb);
      current.textContent = stage.name;
      all.hidden = false;
      // The page opens on the floor that was clicked.
      const floor = document.querySelector('.intro-art');
      if (floor) {
        floor.dataset.floor = choice;
        floor.setAttribute('viewBox', floor.dataset.views.split('|')[Number(choice)]);
      }
      document.title = stage.name + ' · ' + document.title;
    }

    const update = () => {
      const words = field.value.toLowerCase().split(/\s+/).filter(Boolean);
      const hits = rows.filter(row => (!stage || stage.guides.includes(row.dataset.key))
        && words.every(word => row.dataset.filter.includes(word)));
      // Keep a parent guide in view above a child that matches.
      for (const item of catalog.querySelectorAll('.shelf, .shelf li')) item.hidden = !hits.some(row => item.contains(row));
      count.textContent = hits.length + (hits.length === 1 ? ' guide' : ' guides');
      nothing.hidden = hits.length > 0;
    };
    field.addEventListener('input', update);
    nothing.querySelector('button').addEventListener('click', () => {
      field.value = '';
      update();
      field.focus();
    });
    update();
  }

  // Home: offer the guide this browser was last part way through (reader.js).
  const resume = document.querySelector('#resume');
  if (resume) {
    let place;
    try { place = JSON.parse(localStorage.getItem('bmt-wiki-place')); } catch {}
    const known = place && [...document.querySelectorAll('.subject li > a')].some(link => link.pathname === place.path);
    if (known) {
      resume.href = place.path + (place.id ? '#' + encodeURIComponent(place.id) : '');
      resume.querySelector('b').textContent = place.title;
      resume.querySelector('span').textContent = place.section || '';
      resume.hidden = false;
      resume.previousElementSibling.classList.add('sr-only');
    }
  }

  // Guides marked as done, kept in this browser. The guide list and the learning
  // paths tick them off. Without storage the button stays hidden.
  const doneKey = 'bmt-wiki-done';
  const mark = document.querySelector('#mark-done');
  const readDone = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(doneKey));
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  };
  function showDone() {
    const done = readDone();
    for (const link of document.querySelectorAll('#sidebar .tree-row a, .path .entry')) {
      const on = done.includes(link.pathname);
      link.classList.toggle('done', on);
      const note = link.querySelector('.done-note');
      if (on && !note) {
        const text = document.createElement('em');
        text.className = 'done-note sr-only';
        text.textContent = ' (done)';
        link.append(text);
      } else if (!on) note?.remove();
    }
    for (const path of document.querySelectorAll('.path')) {
      const count = path.querySelectorAll('.entry.done').length;
      const label = path.querySelector('[data-total]');
      label.textContent = count ? count + ' of ' + label.dataset.total + ' done' : label.dataset.total + ' guides';
    }
    if (mark) {
      const on = done.includes(mark.dataset.guide);
      mark.setAttribute('aria-pressed', String(on));
      mark.querySelector('span').textContent = on ? 'Done' : 'Mark as done';
    }
  }
  showDone();
  window.addEventListener('storage', event => { if (event.key === doneKey || event.key === null) showDone(); });
  window.addEventListener('pageshow', event => { if (event.persisted) showDone(); });
  if (mark) {
    try {
      localStorage.setItem(doneKey, JSON.stringify(readDone()));
      mark.hidden = false;
    } catch {}
    mark.addEventListener('click', () => {
      const guide = mark.dataset.guide;
      const done = readDone();
      const next = done.includes(guide) ? done.filter(item => item !== guide) : [...done, guide];
      try { localStorage.setItem(doneKey, JSON.stringify(next)); } catch {}
      showDone();
    });
  }

  const feedback = document.querySelector('.feedback');
  if (feedback) {
    feedback.querySelector('[role="group"]').hidden = false;
    const answers = feedback.querySelectorAll('button');
    answers.forEach(button => button.addEventListener('click', () => {
      answers.forEach(answer => answer.setAttribute('aria-pressed', String(answer === button)));
      feedback.querySelector('[role="status"]').textContent = 'Your answer stays on this page.';
    }));
  }
})();
