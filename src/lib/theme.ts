/** Light (Overworld Day) or dark (Dusk Route) colours, remembered in this browser. */
export type Theme = 'light' | 'dark';

const KEY = 'nuzlocke-theme';
const BAR_COLOURS: Record<Theme, string> = { light: '#8fd3f5', dark: '#2a1f4d' };

export function loadTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Switches the page's colours (and the browser bar colour) and remembers the choice. */
export function applyTheme(theme: Theme, save = true) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOURS[theme]);
  if (!save) return;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Storage blocked: the choice just won't be remembered.
  }
}
