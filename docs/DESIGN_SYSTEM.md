# Sistema visual de Oasis

Este documento describe las reglas compartidas de la interfaz web y sirve como base para trasladar el lenguaje visual a las aplicaciones móviles nativas.

## Tema y tipografía

- La interfaz actualmente soporta el tema claro. El CSS declara `color-scheme: light`; no se debe añadir una variante oscura hasta definir y probar todos sus colores y estados.
- Se utiliza una pila de fuentes del sistema para evitar descargar tipografías de terceros. iOS, Android y escritorio mostrarán su fuente de interfaz nativa.
- Los tamaños de texto, espacios, colores, radios y alturas de control se centralizan como variables CSS en `frontend/css/style.css`.
- Los colores de estado deben conservar suficiente contraste y no comunicar el estado únicamente mediante color.

## Espaciado y controles

- Utilizar la escala `--space-1` a `--space-8` para separar y rellenar componentes.
- Mantener una jerarquía clara: acción primaria, acciones secundarias y acciones de fila no deben competir visualmente.
- En pantallas táctiles, los controles interactivos frecuentes tienen un objetivo mínimo de 44 × 44 px. Los botones compactos de escritorio se amplían en móvil.
- Los campos conservan foco visible y los controles deben seguir operables con teclado.

## Navegación, tablas y diálogos

- La navegación indica la sección actual con `aria-current`.
- Las pestañas contables usan el patrón de tablist: `←` / `→` para moverse y `Home` / `End` para saltar al inicio o al final.
- Las tarjetas que ejecutan acciones deben ser botones o enlaces semánticos.
- Los diálogos se anuncian como tales, reciben foco al abrirse, mantienen el foco durante la interacción, cierran con `Escape` y devuelven el foco al control que los abrió.
- Las tablas que exceden el ancho disponible se exponen como regiones desplazables con teclado y una indicación visible del desplazamiento. Las listas que ya se convierten en tarjetas móviles conservan ese patrón.

## Movimiento y validación

- Respetar `prefers-reduced-motion`; las transiciones deben ser breves y nunca necesarias para comprender un estado.
- Validar las pantallas principales a 390 px, 768 px y escritorio, además de teclado y lector de pantalla antes de replicar los componentes en iOS y Android.
