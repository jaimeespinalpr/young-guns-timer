# Young Guns Timer para iPhone

Esta edición es una app web instalable (PWA), no un IPA firmado ni una app publicada en la App Store. Aloja el contenido de `Young_Guns_Timer_iPhone.zip` como sitio estático HTTPS. El `index.html` debe quedar en la raíz del sitio. No necesita servidor de aplicación ni cuenta dentro de la app. No publiques el proyecto completo de escritorio: el ZIP contiene solo los archivos de la app móvil.

## Instalación
1. Para un despliegue manual, desde un ordenador descomprime el ZIP y sube la carpeta resultante (la que contiene directamente `index.html`) a un alojamiento HTTPS estático, por ejemplo Netlify Drop (`https://app.netlify.com/drop`) con tu propia cuenta. El sitio estático creado de esa forma es público; para uso privado, sirve esos mismos archivos con HTTPS en una red privada, por ejemplo Tailscale Serve (no Funnel).
2. Abre la URL HTTPS en **Safari** en el iPhone, pulsa **Compartir → Añadir a pantalla de inicio**, activa **Abrir como app web** si aparece y pulsa **Añadir**.
3. Abre la app desde el nuevo icono todavía con conexión. Espera a que abajo diga **Disponible sin conexión**. Para comprobarlo, cierra la app, activa el modo avión y vuelve a abrirla desde el icono.
4. Toca **Iniciar** para activar el audio. Mantén la app en primer plano y la pantalla encendida para oír todos los avisos. iOS puede suspender la app al bloquear el teléfono o cambiar de app; al regresar, el temporizador recalcula la fase. La retención sin conexión depende de que iOS no borre los datos del sitio.

Los datos de Linux no se sincronizan al iPhone. La guía por voz depende de las voces locales de Safari. La edición nativa distribuida por TestFlight o App Store debe compilarse y firmarse con las herramientas de Apple; este ZIP no sustituye ese proceso.
