(() => {
  const section = document.getElementById('repositories');
  if (!section) return;
  const cards = [...section.querySelectorAll('.repo-card')];
  const filters = [...section.querySelectorAll('[data-repo-filter]')];
  const search = document.getElementById('repo-search');
  const count = document.getElementById('repo-count');
  const more = document.getElementById('repo-more');
  const all = document.getElementById('repo-all');
  const empty = document.getElementById('repo-empty');
  const footer = document.getElementById('repo-footer-count');
  const smallScreen = matchMedia('(max-width: 700px)');
  const grid = document.getElementById('repo-grid');
  const viewButtons = [...section.querySelectorAll('[data-repo-view]')];
  viewButtons.forEach(button => button.addEventListener('click', () => {
    const view = button.dataset.repoView;
    if (!['grid', 'list'].includes(view)) return;
    grid.dataset.view = view;
    viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  }));
  const pageSize = () => smallScreen.matches ? 6 : 9;
  let selected = 'all', limit = pageSize();
  function render() {
    const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matched = cards.filter(card => (selected === 'all' || card.dataset.repoCategory === selected) && terms.every(term => card.dataset.repoSearch.includes(term)));
    const visible = new Set(matched.slice(0, limit));
    let shown = 0;
    cards.forEach(card => {
      const show = visible.has(card);
      if (show && card.hidden) {
        card.classList.remove('repo-enter');
        void card.offsetWidth;
        card.style.setProperty('--repo-delay', Math.min(shown, 6) * 35 + 'ms');
        card.classList.add('repo-enter');
      }
      card.hidden = !show;
      if (show) shown++;
    });
    count.textContent = matched.length === cards.length ? 'Showing ' + shown + ' of ' + cards.length + ' repositories' : 'Showing ' + shown + ' of ' + matched.length + ' matches';
    more.hidden = shown >= matched.length;
    more.textContent = 'Load ' + Math.min(pageSize(), matched.length - shown) + ' more projects';
    all.hidden = shown >= matched.length || matched.length - shown <= pageSize();
    footer.textContent = matched.length === cards.length ? cards.length + ' public repositories on GitHub' : matched.length + ' matching repositories';
    empty.hidden = matched.length !== 0;
    filters.forEach(btn => {
      const active = btn.dataset.repoFilter === selected;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }
  filters.forEach(btn => btn.addEventListener('click', () => {selected = btn.dataset.repoFilter; limit = pageSize(); render();}));
  search.addEventListener('input', () => {limit = pageSize(); render();});
  more.addEventListener('click', () => {limit += pageSize(); render();});
  all.addEventListener('click', () => {limit = cards.length; render();});
  document.getElementById('repo-reset').addEventListener('click', () => {selected = 'all'; search.value = ''; limit = pageSize(); render(); search.focus();});
  render();
})();
