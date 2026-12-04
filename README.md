# Diegote · Pitching Lab

Primera versión funcional del espacio de entrenamiento de Diegote. Aplicación web estática en español, sin dependencias de ejecución. Abrir `dist/index.html` mediante un servidor HTTP estático; la publicación usa `.openai/hosting.json`.

## Incluido
- Inicio, jugadores, buscador y filtros por grupo.
- Crear fichas con objetivo y mano de lanzamiento.
- Cargar videos locales (hasta 250 MB), reproducción nativa y velocidad 0,25×/0,5×/1×.
- Saltos de 1/30 s aproximados: no garantizan el avance de un fotograma del archivo original.
- Capturar imagen, dibujar flechas, líneas, círculos y trazos libres, elegir color, deshacer y limpiar.
- Guardar devolución con imagen, foco, explicación y ejercicio en el historial individual.
- Descargar imagen y copiar devolución para compartir manualmente por WhatsApp.
- Exportar/importar respaldo JSON de jugadores y devoluciones.
- Diseño responsive, foco visible, etiquetas y preferencia de movimiento reducido.

## Persistencia y límites
La primera versión almacena fichas y capturas en localStorage del navegador. No hay cuentas de alumnos, base de datos compartida, sincronización ni carga de videos a un servidor. El video original vive solo durante la sesión del editor y se libera al salir. Un respaldo JSON contiene datos personales e imágenes: guardarlo en un lugar privado. El almacenamiento del navegador tiene límites; la aplicación avisa si un guardado falla. Borrar los datos del navegador elimina el trabajo local. Los perfiles precargados son ficticios y están etiquetados como ejemplos.

Los formatos de video dependen de los códecs del navegador; MP4/H.264 es la alternativa sugerida ante un formato incompatible. Las fuentes de Google son opcionales y tienen fuentes de respaldo del sistema.

## Validación
`npm run check` comprueba sintaxis. Las pruebas DOM se ejecutan con jsdom instalado por separado durante el desarrollo. La vista previa administrada falló por timeout de su relay; la revisión visual y la reproducción real de video no quedaron verificadas en esta sesión.

## Documentación
Ver `docs/PROYECTO.md` para alcance, decisiones, pendientes y hoja de ruta. Las reglas de Obsidian siguen pendientes de incorporación.
