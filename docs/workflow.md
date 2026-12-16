# Desarrollo y verificación de Mercado

## Fase 1 · Casos y fuerza de la evidencia

| Caso | Evidencia primaria | Aplicación a Mercado |
| --- | --- | --- |
| Prototipo Tetris o1 | El autor atribuye la generación a ChatGPT o1 y publica el código. Esa atribución es un testimonio del autor. El README no acredita una evaluación independiente ni un proceso de producción. [Repositorio](https://github.com/jaywhy/tetris-o1) | Usar IA para explorar una idea pequeña. Tratar un prototipo jugable como evidencia de viabilidad y comprobar las reglas aparte. |
| Sudoku de Batiskaaaf | El README atribuye a ChatGPT el solucionador y describe por separado el generador. La atribución permite identificar una tarea concreta. La descripción no demuestra exhaustividad ni una mejora de productividad. [Repositorio](https://github.com/Batiskaaaf/Sudoku) | Pedir cambios acotados del motor y contrastarlos con estados conocidos y casos límite. |
| boardgame.io | El proyecto publica su código, documentación y workflow de pruebas. Su arquitectura distingue estado, movimientos y sincronización. Los bots descritos en el proyecto son agentes de juego. [Repositorio](https://github.com/boardgameio/boardgame.io) · [Documentación](https://boardgame.io/documentation/) | Mantener el motor de Mercado comprobable al margen de la interfaz y verificar el estado público y privado por asiento. |
| Lichess | El código del servidor y sus instrucciones de desarrollo son públicos. Su README identifica una infraestructura de pruebas de navegador. [Repositorio](https://github.com/lichess-org/lila) | Ejercitar también el flujo completo de jugadores independientes. La infraestructura de Lichess corresponde a otra escala. |

## Fase 2 · Flujo propuesto

1. Formular la regla como una transición observable y registrar actor, estado anterior, acción y resultado esperado. Para una simulación, fijar reloj y semilla. Para un fallo de guardado, usar un directorio temporal y una copia de prueba.
2. Reproducir el fallo con una prueba pequeña. Al pedir ayuda a IA, aportar reglas, contratos relevantes y límites del cambio. Revisar la diferencia y ejecutar la prueba antes y después. La aceptación depende del comportamiento observado.
3. Comprobar por separado el motor y el recorrido de los jugadores. Las pruebas rápidas pueden llamar al servidor sin abrir un puerto. Para guardar y reconectar, arrancar un servidor en loopback y usar sesiones separadas. Si cambia la interfaz, complementar con contextos de navegador independientes. [Contextos de Playwright](https://playwright.dev/docs/browser-contexts)
4. Abrir un PR con la reproducción, el resultado y el impacto en partidas anteriores. GitHub Actions ejecuta las pruebas y compila la demo. La publicación de Pages se realiza desde main y solo el trabajo de despliegue recibe sus permisos. [Sintaxis de GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
5. Al publicar, comprobar la URL y una partida nueva. Para revertir, crear un revert del cambio y repetir CI antes de publicar. En un servidor con salas, conservar una copia privada del directorio de datos y comprobar compatibilidad con la versión que se restaura. Registrar los fallos de guardado con el código de sala y conservar los archivos ilegibles para recuperación.

Las pruebas del motor tienen poco coste y son la primera opción para cambios de reglas. Un recorrido HTTP local añade poco tiempo y comprueba el límite entre cliente y servidor. La verificación de navegador tiene más mantenimiento y se reserva para cambios que dependan de la interfaz. Una base de datos o telemetría externa se reevaluarán si las mediciones muestran que el almacenamiento actual ya no cubre la operación.

## Fase 3 · Diagnóstico y cambios

| Estado de partida | Prioridad y decisión |
| --- | --- |
| main ya separaba el motor, la vista por asiento y el guardado, con pruebas de partidas completas y de recuperación. El PR #8 añade validación previa al despliegue y permite arrancar con una sala ilegible. | Conservar esa arquitectura. Este PR incluye el trabajo de #8 para que la ejecución de CI valide los cambios juntos. |
| El limpiador periódico aplicaba los siete días de inactividad, pero una solicitud podía reactivar la sala antes de que el limpiador pasara. La prueba observó una unión exitosa donde correspondía un rechazo. | Aplicar la misma regla al recibir solicitudes de unión, lectura y acción. Conservar el formato del disco y la caducidad existente. |
| La recuperación ya se probaba invocando manejadores, con las solicitudes representadas por streams. | Añadir una prueba HTTP con dos asientos, puertos efímeros y directorio temporal. Cerrar el servidor, abrir otro con los mismos datos y verificar asientos, fase y que repetir la acción no altera su revisión. |

Ejecutar `npm test` y `node scripts/build-demo.mjs`. La prueba HTTP requiere poder escuchar en loopback. La demo estática se valida en CI. En Oracle sigue pendiente comprobar arranque del proceso, persistencia en el volumen de la VM y acceso público a las salas. [PR #8](https://github.com/aleksarriola-max/mercado-bruma/pull/8)
