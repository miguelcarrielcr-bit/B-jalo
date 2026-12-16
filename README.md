# Bájalo

App Android para descargar videos de **YouTube, TikTok, Instagram y Facebook** pegando el link, con opción de **MP3**, elección de **resolución** y **playlists completas**. Todo se procesa en el propio teléfono: no hay servidor.

Hecha con la skill **Create**: Expo + React Native + TypeScript, con un módulo nativo en Kotlin que usa [yt-dlp](https://github.com/yt-dlp/yt-dlp) y FFmpeg mediante [youtubedl-android](https://github.com/yausername/youtubedl-android).

## Funciones

- Pegar el link (o tocar **Pegar**) y luego **Analizar**: muestra miniatura, título, autor y duración.
- **Video MP4**: «Mejor» o una resolución concreta (4K, 1080p, 720p…).
- **Audio MP3**: máxima calidad, con título y artista incrustados.
- **Playlists de YouTube**: interruptor «Playlist completa».
- Varias descargas a la vez, con progreso, tiempo restante y botón para cancelar.
- **Compartir → Bájalo** desde la app de YouTube o TikTok: el link se pega y se analiza solo.
- Historial con botones para abrir y compartir.
- Guardado en **Películas/Bajalo** (videos) y **Música/Bajalo** (MP3), visibles en la galería y en las apps de música.
- **Ajustes → Actualizar motor**: descarga la última versión de yt-dlp cuando un sitio cambia.

## Obtener el APK (gratis)

### Opción A: GitHub Actions (recomendada, sin instalar nada)
1. Crea una cuenta gratis en github.com y un repositorio nuevo (por ejemplo, `bajalo`).
2. Sube todo el contenido de esta carpeta, **incluida la carpeta oculta `.github`**. La forma más fácil es con GitHub Desktop.
3. Ve a la pestaña **Actions → Compilar APK → Run workflow**. Tarda unos 15–25 minutos.
4. Cuando termine, abre la ejecución y descarga **bajalo-apk** (en *Artifacts*). Es un .zip que contiene el APK.
5. Pasa el APK al teléfono, ábrelo y permite «Instalar apps desconocidas».

Si subes una etiqueta `v1.0.0`, además se crea una *Release* con el APK listo para descargar.

### Opción B: EAS Build (nube de Expo, 15 builds de Android gratis al mes)
```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

### Opción C: en tu PC con Android Studio
```bash
npm install
npx expo run:android --variant release
```

## Desarrollo

```bash
npm install
npm run typecheck              # revisión de tipos
npx expo start --web           # vista previa del diseño (con motor simulado)
npx expo run:android           # en un teléfono o emulador (requiere Android Studio)
```

> La app **no funciona en Expo Go** porque lleva código nativo propio. Para probarla en el teléfono hace falta el APK.

### Estructura
```
App.tsx                         pantalla principal y navegación por pestañas
src/components/                 interfaz (LinkInput, PreviewCard, JobCard, HistoryList, SettingsModal)
src/hooks/useDownloads.ts       cola de descargas y progreso
src/lib/                        detección de sitios, parseo de yt-dlp, formatos, historial
modules/create-ytdl/            módulo nativo (Kotlin) + simulación web
plugins/withYtdl.js             ajustes de Gradle y del manifest para yt-dlp
.github/workflows/android.yml   compilación del APK en la nube
```

## Limitaciones

- **Solo Android.** Apple no permite este tipo de apps ni ejecutar yt-dlp en iPhone.
- **No se puede publicar en Google Play**: sus políticas prohíben los descargadores de YouTube. Se distribuye como APK.
- Instagram y Facebook solo permiten descargar **publicaciones públicas**. El contenido privado o de cuentas cerradas exige iniciar sesión, y esta versión no lo hace.
- Cuando un sitio cambia y las descargas fallan, la solución suele ser **Ajustes → Actualizar motor**.
- El APK es grande (puede superar los 100 MB) porque incluye Python, yt-dlp y FFmpeg para dos tipos de procesador.

## Uso responsable

Descarga solo contenido propio, con permiso del autor o con licencia libre. Respeta los derechos de autor y los términos de cada plataforma.
