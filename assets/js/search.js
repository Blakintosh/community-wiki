(() => {
  const urls = document.currentScript.dataset;
  const dialog = document.querySelector('#search-dialog');
  const page = document.querySelector('main .search-view');
  const view = page || dialog.querySelector('.search-view');
  const input = view.querySelector('input[type="search"]');
  const form = view.querySelector('form');
  const list = view.querySelector('ul');
  const status = view.querySelector('[role="status"]');
  const retry = view.querySelector('.retry');
  const browse = view.querySelector('.browse');
  const all = view.querySelector('.view-all');
  const slash = view.querySelector('.slash');
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  const normalize = value => clean(value).toLowerCase();
  const getQuery = url => new URL(url).searchParams.get('q') || '';
  const getTag = url => new URL(url).searchParams.get('tag') || '';
  let selectedTag = '', expanded = false, tagsShown = false;
  const queryUrl = q => {
    const params = new URLSearchParams();
    if (q || !selectedTag) params.set('q', q);
    if (page && selectedTag) params.set('tag', selectedTag);
    return form.action + '?' + params;
  };
  let aliases = {};
  try { aliases = JSON.parse(urls.aliases || '{}'); } catch {}
  let engine, library, payload, generation = 0, active = -1;

  function loadLunr() {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = urls.lunr;
      script.onload = () => window.lunr ? resolve(window.lunr) : reject();
      script.onerror = () => { script.remove(); reject(); };
      document.head.append(script);
    });
  }

  function build([lunr, data]) {
    const index = lunr(function () {
      this.ref('id');
      this.field('title', { boost: 10 });
      this.field('section', { boost: 4 });
      this.field('tags', { boost: 4 });
      this.field('description', { boost: 2 });
      this.field('content');
    });
    // Only decode entities in the stripped body. All output uses text nodes.
    const entities = document.createElement('textarea');
    const records = data.map((record, id) => {
      entities.innerHTML = record.content.replaceAll('<', '&lt;');
      const content = clean(entities.value);
      const tags = [record.tags].flat();
      const path = record.url.replace(/[./_-]/g, ' ');
      const { id: ref, title, description } = record;
      index.add(record.summaryOnly ? { id: ref, title, description } : {
        ...record, tags: tags.join(' '), content: [content, ...[record.categories].flat(), path].join(' ')
      });
      return { ...record, content, tags, option: 'result-' + id, name: normalize(title),
        text: normalize([description, content].join(' ')),
        identifiers: record.summaryOnly ? '' : normalize([record.url, ...tags].join(' ')) };
    });
    const starts = records.filter(record => record.start).sort((a, b) => a.start - b.start);
    const tags = new Map();
    for (const record of records) for (const tag of record.tags) tags.set(tag, 1 + (tags.get(tag) || 0));
    const search = query => {
      const q = normalize(query);
      if (!q) return starts;
      // A few shortcuts name one page. List it first.
      const alias = aliases[q];
      const first = item => !!alias && (item.url === alias || item.url.endsWith(alias));
      const scores = new Map(index.search(q).map(hit => [hit.ref, hit.score]));
      // Prefer hits the reader can see over prefix, tag and path matches.
      const rank = item => item.name === q ? 6 : first(item) ? 5 : item.name.includes(q) ? 4
        : normalize(item.section) === q ? 3 : item.tags.some(tag => normalize(tag) === q) ? 2 : item.text.includes(q) ? 1 : 0;
      return records.filter(item => first(item) || scores.has(item.id) || item.name.includes(q) || item.identifiers.includes(q))
        .sort((a, b) => rank(b) - rank(a)
          || (scores.get(b.id) || 0) - (scores.get(a.id) || 0)
          || Number(b.collection === 'docs') - Number(a.collection === 'docs')
          || a.title.localeCompare(b.title) || a.url.localeCompare(b.url));
    };
    search.records = records;
    search.tags = tags;
    return search;
  }

  function load() {
    library ||= loadLunr().catch(error => { library = null; throw error; });
    payload ||= fetch(urls.index).then(response => {
      if (!response.ok) throw new Error('Search index unavailable');
      return response.json();
    }).catch(error => { payload = null; throw error; });
    engine ||= Promise.all([library, payload]).then(build).catch(error => {
      engine = null;
      throw error;
    });
    return engine;
  }

  function highlight(node, value, q) {
    const start = q ? value.toLowerCase().indexOf(q) : -1;
    if (start < 0) { node.textContent = value; return; }
    const mark = document.createElement('mark');
    mark.textContent = value.slice(start, start + q.length);
    node.append(value.slice(0, start), mark, value.slice(start + q.length));
  }

  function snippet(body, q) {
    const hit = q ? body.toLowerCase().indexOf(q) : -1;
    // Whitespace is normalized on input. Keep the entire match, even for long identifiers.
    const start = hit > 42 ? body.lastIndexOf(' ', hit - 42) + 1 : 0;
    const limit = start + 135;
    if (body.length <= limit) return (start ? '…' : '') + body.slice(start);
    let end = body.lastIndexOf(' ', limit);
    if (end <= start || end < hit + q.length) end = body.indexOf(' ', Math.max(limit, hit + q.length));
    return (start ? '…' : '') + (end < 0 ? body.slice(start) : body.slice(start, end) + '…');
  }

  function result(item, q) {
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.href = item.url;
    if (!page) {
      row.id = item.option;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      link.tabIndex = -1;
      row.setAttribute('aria-label', item.title + ', ' + item.section);
    }
    const title = document.createElement('strong');
    const topic = document.createElement('span');
    const excerpt = document.createElement('small');
    highlight(title, item.title, q);
    const description = clean(item.summary || item.description);
    // Lunr can match separate words in different fields without a phrase hit.
    const term = item.text.includes(q) ? q : q.split(' ').find(word => item.text.includes(word)) || q;
    const body = term && item.content.toLowerCase().includes(term) && !description.toLowerCase().includes(term)
      ? item.content : description || item.content;
    link.append(title);
    if (item.section !== item.title) {
      highlight(topic, item.section, q);
      link.append(' ', topic);
    }
    if (body) {
      highlight(excerpt, snippet(body, term), term);
      link.append(excerpt);
    }
    const matches = q ? item.tags.filter(tag => normalize(tag).includes(q) ||
      q.split(' ').some(part => part.length >= 3 && normalize(tag) === part)) : [];
    if (matches.length) {
      const line = document.createElement('small');
      line.className = 'matched-tags';
      line.append('Tagged ');
      for (const tag of matches) {
        const chip = document.createElement('span');
        highlight(chip, tag, normalize(tag).includes(q) ? q : normalize(tag));
        line.append(chip);
      }
      link.append(line);
      if (!page) row.setAttribute('aria-label', item.title + ', ' + item.section + ', tagged ' + matches.join(', '));
    }
    row.append(link);
    return row;
  }

  function select(index) {
    list.children[active]?.setAttribute('aria-selected', 'false');
    active = index;
    const row = list.children[index];
    if (!row) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    row.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', row.id);
    const area = list.parentElement;
    const y = row.getBoundingClientRect().top - area.getBoundingClientRect().top;
    if (y < 0) area.scrollTop += y;
    else if (y + row.offsetHeight > area.clientHeight) area.scrollTop += y + row.offsetHeight - area.clientHeight;
  }

  async function refresh() {
    const current = ++generation;
    const query = clean(input.value);
    if (page) {
      document.getElementById('search-query').textContent = query;
      document.getElementById('search-query-container').hidden = !query;
    }
    if (!page) {
      select(-1);
      input.setAttribute('aria-expanded', 'false');
      all.hidden = true;
    }
    retry.hidden = browse.hidden = true;
    status.textContent = '';
    list.replaceChildren();
    const timer = setTimeout(() => {
      if (current === generation) status.textContent = 'Searching…';
    }, 300);
    try {
      const search = await load();
      if (current !== generation) return;
      if (page) {
        const area = document.querySelector('#tag-filters');
        const missing = selectedTag && search.tags.has(selectedTag) && area && ![...area.children].some(chip => chip.dataset.tag === selectedTag);
        if (!tagsShown || missing) showTags(search);
        else area?.querySelectorAll('button').forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.tag === selectedTag)));
      }
      const tag = page && search.tags.has(selectedTag) ? selectedTag : '';
      let results = search(query || tag);
      if (tag) results = results.filter(record => record.tags.includes(tag));
      const visible = page ? results : results.slice(0, 8);
      list.replaceChildren(...visible.map(item => result(item, normalize(query || tag))));
      list.parentElement.scrollTop = 0;
      browse.hidden = results.length > 0;
      status.textContent = !query && !tag ? 'Start here' : !results.length
        ? (tag ? 'No results. Try a shorter term or remove the tag.' : 'No results. Try a shorter term.')
        : results.length + (results.length === 1 ? ' result' : ' results') + (tag ? ' tagged “' + tag + '”' : '');
      if (!page) {
        input.setAttribute('aria-expanded', String(!!results.length));
        all.href = queryUrl(query);
        all.hidden = !query || !results.length;
      }
    } catch {
      if (current !== generation) return;
      status.textContent = 'Could not load search.';
      retry.hidden = browse.hidden = false;
    } finally {
      clearTimeout(timer);
    }
  }

  // Search page: tag chips, the most used first, or every tag A to Z.
  function showTags(search) {
    const area = document.querySelector('#tag-filters');
    const more = document.querySelector('#all-tags');
    if (!area) return;
    const tags = search.tags;
    if (!tagsShown) {
      tagsShown = true;
      const lead = document.querySelector('#search-lead');
      if (lead) lead.textContent = 'Search ' + search.records.length + ' pages or filter the manual by one of ' + tags.size + ' tags.';
      more.addEventListener('click', () => { expanded = !expanded; showTags(search); });
    }
    const ordered = [...tags.keys()].sort((a, b) => tags.get(b) - tags.get(a) || a.localeCompare(b));
    const choices = expanded ? ordered.sort((a, b) => a.localeCompare(b)) : ordered.slice(0, 8);
    if (selectedTag && tags.has(selectedTag) && !choices.includes(selectedTag)) choices.unshift(selectedTag);
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'Fewer tags' : 'All tags (' + tags.size + ')';
    area.replaceChildren(...choices.map(tag => {
      const button = document.createElement('button');
      const text = document.createElement('span');
      const count = document.createElement('span');
      button.type = 'button';
      count.textContent = tags.get(tag);
      text.append(tag, ' ', count);
      button.append(text);
      button.dataset.tag = tag;
      button.setAttribute('aria-pressed', String(tag === selectedTag));
      button.addEventListener('click', () => {
        selectedTag = selectedTag === tag ? '' : tag;
        for (const sibling of area.children) sibling.setAttribute('aria-pressed', String(sibling.dataset.tag === selectedTag));
        navigate(input.value);
      });
      return button;
    }));
  }

  function open(trigger, query) {
    if (document.querySelector('#drawer[open], #image-viewer[open]')) return false;
    if (!page && !dialog.open) {
      if (!dialog.showModal) return false;
      dialog.dispatchEvent(new CustomEvent('wiki-open', { detail: trigger }));
    }
    input.focus();
    if (document.activeElement !== input) return false;
    if (query) input.value = query;
    input.select();
    refresh();
    return true;
  }

  function navigate(query) {
    input.value = query;
    if (getQuery(location.href) !== query || getTag(location.href) !== selectedTag) history.pushState(null, '', queryUrl(query));
    refresh();
  }

  document.querySelectorAll('.search-trigger').forEach(trigger => {
    trigger.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (open(trigger, getQuery(trigger.href))) event.preventDefault();
    });
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) {
    document.querySelectorAll('[data-shortcut]').forEach(key => key.textContent = '⌘ K');
  }
  const slashHint = () => document.querySelectorAll('.slash-hint').forEach(hint => { hint.hidden = !slash.checked; });
  try { slash.checked = localStorage.getItem('bmt-wiki-slash') !== 'off'; } catch {}
  slashHint();
  slash.addEventListener('change', () => {
    try { localStorage.setItem('bmt-wiki-slash', slash.checked ? 'on' : 'off'); } catch {}
    slashHint();
  });
  document.addEventListener('keydown', event => {
    if (event.isComposing || event.repeat || event.defaultPrevented || event.altKey || (event.shiftKey && event.key !== '/')) return;
    const { key, target, ctrlKey, metaKey } = event;
    const arrow = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
    if (!metaKey && !ctrlKey && (target === input || list.contains(target))) {
      const count = list.children.length;
      if (arrow && count) {
        event.preventDefault();
        if (page) {
          const links = [...list.querySelectorAll('a')];
          const next = target === input && arrow < 0 ? count - 1 : links.indexOf(target) + arrow;
          (links[next] || input).focus();
        } else select(active === -1 && arrow < 0 ? count - 1 : (active + arrow + count) % count);
      } else if (key === 'Escape') {
        // A search input would otherwise consume Escape to clear the value.
        event.preventDefault();
        if (page) input.focus();
        else dialog.close();
      } else if (!page && key === 'Enter' && active >= 0) {
        event.preventDefault();
        list.children[active].querySelector('a').click();
      }
      return;
    }
    if (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]')) return;
    if ((key === '/' && slash.checked && !metaKey && !ctrlKey) ||
        (key.toLowerCase() === 'k' && metaKey !== ctrlKey)) {
      if (open(target)) event.preventDefault();
    }
  });

  retry.addEventListener('click', () => { input.focus(); refresh(); });
  // Leave the error and Retry available while editing an offline query.
  input.addEventListener('input', () => { if (retry.hidden) refresh(); });
  if (page) {
    form.addEventListener('submit', event => { event.preventDefault(); navigate(input.value); });
    window.addEventListener('popstate', () => {
      selectedTag = getTag(location.href);
      navigate(getQuery(location.href));
    });
    selectedTag = getTag(location.href);
    navigate(getQuery(location.href));
  } else {
    list.addEventListener('mousedown', event => { if (event.button === 0) event.preventDefault(); });
    list.addEventListener('pointermove', event => {
      const row = event.target.closest('li');
      if (row && event.pointerType === 'mouse') select([...list.children].indexOf(row));
    });
    dialog.addEventListener('close', () => { if (!dialog.open) generation++; });
  }
})();
