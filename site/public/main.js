(() => {
  const root = document.documentElement;
  const button = document.getElementById('theme');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const dark = () => (root.dataset.theme ?? (system.matches ? 'dark' : 'light')) === 'dark';
  const show = () => button.setAttribute('aria-pressed', String(dark()));
  button.hidden = false;
  button.addEventListener('click', () => {
    root.dataset.theme = dark() ? 'light' : 'dark';
    try { localStorage.setItem('ivk-theme', root.dataset.theme); } catch {}
    show();
  });
  system.addEventListener('change', show);
  show();

  const said = document.getElementById('said');
  for (const pre of document.querySelectorAll('pre.copy')) {
    const text = pre.textContent;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copybtn';
    copy.textContent = 'Copy';
    copy.setAttribute('aria-label', `Copy: ${pre.getAttribute('aria-label').toLowerCase()}`);
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = 'Copied';
        said.textContent = 'Copied';
      } catch {
        getSelection().selectAllChildren(pre);
        copy.textContent = 'Selected';
        said.textContent = 'Could not copy. The commands are selected.';
      }
      setTimeout(() => { copy.textContent = 'Copy'; said.textContent = ''; }, 2000);
    });
    const box = document.createElement('div');
    box.className = 'copybox';
    pre.replaceWith(box);
    box.append(pre, copy);
  }
})();
