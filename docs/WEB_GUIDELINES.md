# Web Guidelines

Al crear una especificación, tener en cuenta los siguientes puntos y aplicar los que correspondan a
la funcionalidad. Si falta definir un comportamiento, consultarlo antes de asumirlo.

- **URLs y navegación:** qué pantallas tienen dirección propia, qué pasa al recargar, con atrás y
  adelante del navegador, con un enlace directo y con una ruta que no existe.
- **Varias pestañas:** qué ocurre con la sesión y los datos cuando la web está abierta más de una vez,
  y junto a la app.
- **Conservación del estado:** qué se mantiene al navegar, recargar o cerrar (filtros, mes, familia
  activa, formularios). Distinguir estado temporal de datos persistentes.
- **Conectividad:** sin conexión, red lenta, cortes durante una operación, recuperación y un backend
  que tarda en despertar.
- **Persistencia y consistencia:** qué se guarda en el navegador y cuándo se borra. Considerar datos
  cambiados desde la app, duplicados y conflictos.
- **Estados de interfaz:** carga, contenido, vacío, error y éxito. Dar feedback y permitir recuperarse.
- **Formularios e interrupciones:** foco, validaciones, envío con Enter, cancelar, salir con cambios
  sin guardar y evitar envíos duplicados.
- **Pantallas y adaptación visual:** anchos de ventana admitidos, zoom, tamaño del texto y tema claro
  u oscuro. Evitar contenido cortado o controles inaccesibles.
- **Accesibilidad:** uso completo con teclado, foco visible, lector de pantalla, etiquetas, contraste
  (WCAG 2.1 AA como referencia). No comunicar información solo con color.
- **Navegadores:** comportamiento en los navegadores admitidos y capacidades no disponibles.
- **Rendimiento:** peso de la carga inicial, listas grandes, imágenes e interfaz receptiva.
- **Privacidad y seguridad:** qué se almacena, transmite o muestra, cómo se protege y cuándo se
  elimina. Sesión, XSS, CSRF y datos sensibles en URLs, logs o mensajes de error.
- **Idiomas y formatos:** textos, fechas, zonas horarias, números y monedas.
- **Validación:** pruebas de recarga, varias pestañas, cortes de red, teclado y distintos anchos.
  Complementar los tests automatizados con comprobaciones en navegador.

Estos puntos no amplían automáticamente el alcance. Incorporar al SPEC.md los requisitos,
decisiones y criterios de aceptación que se deriven de los puntos aplicables y confirmados.
