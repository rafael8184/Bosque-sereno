import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/nunito';
import '@fontsource-variable/lora/wght-italic.css';
import './index.css';
import App from './App';
import { authOutcome, handleAuthRedirect, maybeSilentRefresh } from './lib/googleDrive';
import { outputLevel, unlockAudio } from './lib/sound';

// El audio (sobre todo en iPhone) solo puede activarse dentro de un toque: se activa en cualquier toque.
for (const ev of ['pointerdown', 'keydown', 'touchend']) document.addEventListener(ev, unlockAudio, { passive: true });
// Diagnóstico: nivel de salida de audio (permite comprobar que de verdad suena).
(window as unknown as { __bosqueNivelSonido: () => number }).__bosqueNivelSonido = outputLevel;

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
