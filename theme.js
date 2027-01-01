(() => {
  if (!CSS.supports('color', 'light-dark(white, black)')) return;

  const root = document.documentElement;
  const key = 'toffee.theme';
  let picker;

  function applyTheme(value) {
    const theme = value === 'light' || value === 'dark' ? value : 'system';
    root.dataset.theme = theme;
    if (picker) picker.value = theme;
  }

  function restoreTheme() {
    try {
      applyTheme(localStorage.getItem(key));
    } catch {
      // The browser may block storage. The page still follows the device by default.
    }
  }

  // Apply a saved preference before the stylesheet can paint the page.
  restoreTheme();

  document.addEventListener('DOMContentLoaded', () => {
    const appearance = document.querySelector('.appearance');
    if (!appearance) return;
    picker = appearance.querySelector('select');
    picker.value = root.dataset.theme || 'system';
    appearance.hidden = false;
    picker.addEventListener('change', () => {
      applyTheme(picker.value);
      try {
        if (picker.value === 'system') localStorage.removeItem(key);
        else localStorage.setItem(key, picker.value);
      } catch {
        // The current page can still change appearance without storage.
      }
    });
  });

  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) restoreTheme();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restoreTheme();
  });
})();
