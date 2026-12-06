import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/instrument-serif/400.css';
import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/dm-sans';
import './styles.css';
import './sections.css';
import { App } from './App';
import './fonts';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
