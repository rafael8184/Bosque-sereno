import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/nunito';
import './index.css';
import App from './App';
import { authOutcome, handleAuthRedirect, maybeSilentRefresh } from './lib/googleDrive';

const isDesktop = Boolean(window.bosque);

if (!isDesktop) {
  // Versión iPhone: procesar la vuelta desde Google y, si el permiso caducó, renovarlo en silencio.
  Object.assign(authOutcome, handleAuthRedirect());
  if (authOutcome.status === 'error' && authOutcome.error === 'interaction_required') authOutcome.error = 'Hay que volver a conectar con Google Drive';
  if (authOutcome.status === 'none') maybeSilentRefresh();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL });
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
