import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { FusionSpritesProvider } from './components/FusionSprites';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FusionSpritesProvider>
      <App />
    </FusionSpritesProvider>
  </StrictMode>,
);
