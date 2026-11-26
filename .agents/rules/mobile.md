# Reglas de App Móvil (`apps/mobile`)

1. **Cumplimiento Apple App Store (Guideline 5.1.1)**:
   - Toda la experiencia del oyente (Radio en Vivo, Eventos y Avisos, Mensajes del Pastor, anuncios e información de contacto) debe funcionar al 100% **sin requerir registro ni inicio de sesión**.
   - El registro/login es estrictamente opcional.
   - Cuando el usuario inicia sesión, debe existir en Perfil el botón **"Eliminar mi cuenta"** con confirmación explícita conectado a `DELETE /api/v1/auth/me`.

2. **Foco Único de Audio (`react-native-track-player`)**:
   - Toda reproducción de audio (radio en vivo y MP3 de Mensajes del Pastor) pasa por un único controlador global.
   - Al reproducir un mensaje MP3, se debe pausar o reemplazar automáticamente la radio en vivo.
   - Actualizar metadata de pantalla bloqueada mediante polling a AzuraCast cada 15s (solo en primer plano o mientras la radio está activa) usando el parser de `@micapa/shared`.

3. **Interfaz, Áreas Seguras y Accesibilidad**:
   - Usar `SafeAreaView` o `useSafeAreaInsets` en todas las pantallas y barras persistentes (`MiniPlayer`).
   - Garantizar áreas táctiles mínimas de `44x44px` en botones de reproducción, enlaces y navegación.
   - Respetar la paleta oficial MICAPA (`#0B1426`, `#0055A4`, `#F59E0B`, `#FDFBF7`, `#FFFFFF`).

4. **Publicidad y Notificaciones Push**:
   - `PLAYER_BANNER`: rotar automáticamente cada 10s entre anuncios vigentes.
   - `FEED_CARD`: intercalar cada 4 elementos en el feed.
   - Deduplicar impresiones en memoria por `ad.id` cada 5 minutos por sesión/dispositivo antes de enviar tracking.
   - En enlaces `WHATSAPP`, abrir `https://wa.me/<dígitos>?text=Hola%2C%20vi%20su%20anuncio%20en%20Radio%20MICAPA`.
   - Guardar tokens JWT exclusivamente en `expo-secure-store`.
