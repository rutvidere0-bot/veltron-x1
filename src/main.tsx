import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/michroma/400.css';
import '@fontsource-variable/manrope';
import './styles/global.css';
import './styles/showroom.css';
import './styles/sections.css';
import App from './App';

document.documentElement.classList.add('js-ready');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
