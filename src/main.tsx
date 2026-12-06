import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { FusionSpritesProvider } from './components/FusionSprites';
// Pixel font, served with the app so it also works offline.
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import '@fontsource/pixelify-sans/700.css';
import './styles.css';
import { applyTheme, loadTheme } from './lib/theme';

// Set the saved light/dark colours before the first paint.
applyTheme(loadTheme(), false);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FusionSpritesProvider>
      <App />
    </FusionSpritesProvider>
  </StrictMode>,
);
