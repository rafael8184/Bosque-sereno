# Bosque Sereno 🌲

Aplicación de escritorio para Windows, 100 % en español, que acompaña la recuperación de la conducta compulsiva con la pornografía, diseñada para mentes con **TDAH**. Integra los 12 Pasos (filosofía *Solo por hoy*), TCC, ACT, prevención de recaídas basada en mindfulness (*urge surfing*) y ciencia de hábitos, con un bosque vivo que crece contigo.

> **Privacidad absoluta:** todo se guarda solo en tu equipo. Sin cuentas, sin nube, sin telemetría. La app bloquea cualquier conexión a internet.

## Cómo abrirla (Windows)

Hay dos opciones; elige **una**:

| Archivo | Qué hace |
|---|---|
| `Bosque-Sereno-Instalador-1.4.0.exe` | **Recomendado.** Doble clic → *Siguiente* → *Instalar* → *Terminar*. Crea un acceso directo **"Bosque Sereno"** en el Escritorio y en el menú Inicio. No pide permisos de administrador. |
| `Bosque-Sereno-Portable-1.4.0.exe` | Sin instalar: doble clic y se abre. Puedes guardarlo en el Escritorio o en una memoria USB. |

**Aviso de Windows SmartScreen:** como la app no tiene firma digital comercial, la primera vez Windows puede mostrar *"Windows protegió su PC"*. Pulsa **Más información → Ejecutar de todas formas**. Solo ocurre la primera vez.

Para desinstalar: *Configuración → Aplicaciones → Bosque Sereno → Desinstalar*. Tus datos se conservan (por si reinstalas) en `%APPDATA%\Bosque Sereno`.

## Qué incluye

- **Mi Bosque:** cada 6 horas de libertad nace un árbol (con fecha e historia; haz clic en cualquiera). Cada impulso surfeado hace brotar una flor y atrae fauna. Ciclo día/noche y estaciones reales. Hitos a los 1, 3, 7, 14, 21, 30, 60, 90, 180 y 365 días acumulados.
- **SOS (botón siempre visible o tecla F1):** suspiro fisiológico (60 s) → surf del impulso (3 min) con frases de defusión y tus valores → escáner HALT+ y acción sustituta.
- **Ritual Solo por Hoy:** compromiso matutino (1 min) e inventario nocturno del Paso 10 (2 min).
- **Laboratorio de Hábitos:** planes *Si–Entonces*, registro de disparadores, fricción ambiental, Brújula de valores y pensamientos trampa.
- **Protocolo de caída sin culpa:** el bosque **no se destruye**; una neblina temporal se disipa con 3 pasos breves.
- **Mi Aldea (opcional, en Ajustes):** módulo para antojos de comida chatarra y la pereza de cocinar, 100 % vegano. SOS de antojo (¿hambre o antojo?), "Cociné en casa", "Me da pereza cocinar" (empezar con 2 minutos), recetas fáciles y barreras. Cada victoria hace crecer una pequeña civilización: fogata, personas, chozas, herramientas, huerto, olla, pozo, granero, molino… Sin rachas ni caídas: todo suma.
- **Bitácora de los 12 Pasos** con explicación psicológica y diario privado.
- **Estadísticas:** horas de riesgo, estados HALT+, tasa de éxito en SOS y evolución mensual.
- **Ajustes:** tema oscuro/claro, sonidos, PIN de privacidad, copias de seguridad JSON o **cifradas (AES-256)**, copias automáticas diarias.

## Sincronizar con el iPhone (opcional)

La PC y el iPhone comparten tu progreso a través de **tu** Google Drive, siempre **cifrado con tu contraseña** (AES-256): Google solo ve un archivo ilegible.

- **PC:** la app sigue sin conectarse a internet. Escribe el archivo cifrado en `Mi unidad\Bosque Sereno` y es *Google Drive para escritorio* quien lo sube.
- **iPhone:** versión web instalable (Safari → Compartir → *Agregar a inicio*) publicada en GitHub Pages; habla solo con la API de Google Drive.
- Los cambios de ambos dispositivos se fusionan sin perder nada (fusión a tres bandas). El tema, los sonidos y el PIN son propios de cada dispositivo.

Bosque Sereno acompaña, pero no sustituye la ayuda de un profesional de la salud mental ni de un grupo de apoyo.

---

## Para desarrolladores

Electron + React + TypeScript + Tailwind CSS + Lucide. Datos en JSON local (`app.getPath('userData')`) con escritura atómica, copia `.bak` y 14 instantáneas diarias.

```bash
npm install
npm run dev               # desarrollo con recarga en caliente
npm test                  # pruebas unitarias (vitest)
npm run dist:win          # en Windows: instalador NSIS + portable (electron-builder)
npm run dist:win:sin-wine # en Linux/macOS sin Wine: portable + instalador con makensis (build/installer.nsi)
npm run build:web         # versión iPhone (out/web), se publica sola con GitHub Pages
```

Los ejecutables quedan en la carpeta `dist/`. También puedes compilarlos en GitHub: pestaña **Actions → Compilar para Windows → Run workflow** y descarga el artefacto.
