# Checklist de Compilación (EAS Build) y Tiendas (App Store / Google Play)

La aplicación móvil (`apps/mobile`) está construida en React Native + Expo (`react-native-track-player`), lo que permite compilar tanto el `.aab` de Android como el `.ipa` de iOS directamente desde Windows usando **EAS Build** en la nube de Expo, sin necesitar una Mac.

> **Nota sobre `xtool`**: `xtool` está orientado a proyectos nativos en Swift/SwiftPM; en este proyecto multiplataforma el build de iOS y Android se gestiona con `eas build`.

---

## 1. Preparar EAS Build desde Windows

1. Instala EAS CLI globalmente:

```powershell
npm.cmd install -g eas-cli
```

2. Inicia sesión con tu cuenta de Expo y vincula el proyecto dentro de `apps/mobile`:

```powershell
cd C:\proyectos\app_radio_micapa\apps\mobile
eas login
eas init
```

3. Anota el `projectId` generado por `eas init` y configúralo en `EXPO_PUBLIC_EAS_PROJECT_ID` (en tu entorno o en las variables del proyecto en expo.dev) para habilitar los tokens de notificaciones Push (`expo-notifications`).

4. Verifica que `apps/mobile/eas.json` apunte `EXPO_PUBLIC_API_URL` a tu dominio real en producción (por ejemplo `https://api.micapa.net`).

---

## 2. Recursos Gráficos Necesarios Antes de Compilar

Antes de enviar a tiendas, coloca en `apps/mobile/assets/` (y referéncialos en `app.config.ts`) los recursos oficiales de MICAPA:

- `icon.png`: **1024x1024 px** (sin transparencias ni esquinas redondeadas para iOS).
- `adaptive-icon.png`: **1024x1024 px** (foreground para Android con margen seguro).
- `splash.png`: **1284x2778 px** sobre fondo `#0B1426`.
- `notification-icon.png`: **96x96 px** blanco monocromo sobre transparente para Android.

---

## 3. Compilar Versiones de Prueba y Producción

### A. Development Build (para probar `react-native-track-player` y Push en tu teléfono)

`Expo Go` no incluye el módulo nativo de `react-native-track-player`. Genera un Development Build instalable en tu dispositivo:

```powershell
eas build --profile development --platform android
eas build --profile development --platform ios
```

### B. Producción para Tiendas

```powershell
# Android (.aab para Google Play Console)
eas build --profile production --platform android

# iOS (.ipa para App Store Connect)
eas build --profile production --platform ios
```

---

## 4. Checklist de Apple App Store ($99 USD / año)

- [ ] **Apple Developer Program** activo y vinculado durante `eas build --platform ios`.
- [ ] **Guideline 5.1.1 (Acceso libre)**: la app permite escuchar la radio, ver eventos y leer/escuchar mensajes del pastor sin iniciar sesión.
- [ ] **Eliminación de cuenta obligatoria**: botón "Eliminar mi cuenta" funcional en la pestaña **Perfil** (`DELETE /api/v1/auth/me`) y enlace web en `https://api.micapa.net/delete-account`.
- [ ] **Audio en segundo plano**: `UIBackgroundModes: ["audio"]` declarado en `app.config.ts`. En App Store Connect (Review Notes), explicar: *"The app streams live Christian radio (hoststream.micapa.net) and pastoral audio devotionals in the background with lock-screen controls."*
- [ ] **Política de Privacidad**: configurar `https://api.micapa.net/privacy`.
- [ ] **Cuenta demo para revisores**: si proporcionas credenciales de prueba en App Review, puedes crear un usuario `LISTENER` de prueba desde `/admin/users`.
- [ ] **Capturas de pantalla**: iPhone 6.7" y 6.5" (obligatorias) + iPad si `supportsTablet: true`.

---

## 5. Checklist de Google Play Console ($25 USD pago único)

- [ ] **Política de Privacidad**: `https://api.micapa.net/privacy`.
- [ ] **URL de Eliminación de Cuenta (Data Safety)**: `https://api.micapa.net/delete-account`.
- [ ] **Declaración de Servicio en Primer Plano (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`)**: justificar reproducción continua de radio en vivo y audio devocional con controles multimedia en notificación.
- [ ] **Formulario de Seguridad de Datos (Data Safety)**:
  - Identificadores de dispositivo / notificaciones (Expo Push Token, opcional para avisos).
  - Nombre, correo y teléfono opcional (solo si el oyente decide registrarse voluntariamente; no obligatorio).
  - Sin venta ni compartición de datos con terceros.
- [ ] **Prueba cerrada (si tu cuenta Play Console es personal nueva)**: Google requiere al menos 12 testers activos durante 14 días continuos en pista cerrada antes de liberar a producción. Usa `eas build --profile preview --platform android` o `production` (`track: "internal"` / cerrada).
