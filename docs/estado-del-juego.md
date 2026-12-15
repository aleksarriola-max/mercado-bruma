# Mercado · Estado y lista de trabajo

El nivel general es **intermedio**, con una base técnica **avanzada** para un proyecto web personal. La escala es novato, principiante, intermedio, avanzado, profesional y maestro. La evaluación se refiere a lo que se ha construido y comprobado en el juego.

| Área | Nivel actual | Qué existe y qué falta comprobar |
| --- | --- | --- |
| Identidad y dirección de arte | Intermedio | Costa, puertos y cartas reconocibles. Falta consolidar el estilo de criaturas, personajes y efectos. |
| Reglas y decisiones | Avanzado | Motor, dos modalidades, contratos, cartas y bots. Falta observar qué estrategias eligen jugadores humanos. |
| Ritmo y equilibrio | Intermedio | Simulaciones repetibles. Falta medir duración y turnos inactivos con el grupo. |
| Aprendizaje | Intermedio | Guía contextual y ayudas de construcción. Falta observar la primera partida de una persona nueva. |
| Controles y accesibilidad | Intermedio | Teclado, lista de cruces, mapa ilustrado y movimiento reducido. Faltan pruebas con lectores de pantalla y teléfonos físicos. |
| Cámara, animación y sonido | Intermedio | Dados, producción, cartas, embarques y controles de cámara. El Dragón vigía es el primer personaje animado de esta revisión. Falta evaluar el acabado y la lectura en una partida real. |
| Multijugador | Intermedio | Invitaciones y reconexión verificadas en pruebas locales. Falta una URL pública para jugar con amigos. |
| Guardado y recuperación | Avanzado | Pruebas de recuperación, caducidad y dos asientos por HTTP. Falta verificar el disco y restaurar una copia en el alojamiento real. |
| Rendimiento | Intermedio | Mapa alternativo y suspensión de animaciones con movimiento reducido. Faltan datos en equipos físicos modestos. |
| Pruebas y publicación | Avanzado | Pruebas automatizadas, compilación y Pages pública. Las mejoras técnicas recientes se revisan en el PR #9. |
| Operación y mantenimiento | Principiante | Repositorio y workflow documentados. Queda pendiente operar la primera instancia pública de salas. |

## Lista para retomar

- [ ] Alojar y verificar una sala pública con dos amigos.
- [ ] Probar el Dragón vigía con gente y ajustar escala, aterrizaje y lectura de la región.
- [ ] Observar una primera partida completa y registrar dudas.
- [ ] Medir ritmo, equilibrio y rendimiento en teléfonos físicos.
- [ ] Ensayar la restauración de una copia en el alojamiento de salas.

## Dragón vigía

La jugada confirmada conserva su identificador interno `auditor` y las reglas del motor. El tablero 3D usa geometría original de Three.js para el cuerpo, alas, sombra y vuelo. La región custodiada queda identificada en ambos mapas. Si el jugador recarga o usa movimiento reducido, el dragón se muestra posado. El vuelo inicial está pensado para un acabado posterior con mayor detalle y sonido propio.

[Workflow técnico](workflow.md) · [Auditorías visuales](auditoria/) · [Producción visual](produccion/)

## Ciclo 1 · Recuperación de una partida privada

- **Situación inicial.** La prueba HTTP solo restauraba la apertura de la sala. Un archivo con JSON válido y un juego incompleto llegaba a la API y fallaba con un error genérico.
- **Criterio.** Ambos asientos juegan antes de la copia y vuelven a sus posiciones tras restaurarla. El invitado puede repetir la última solicitud sin duplicarla y luego completar su turno. El servidor conserva los archivos incompletos y recupera las salas sanas.
- **Evidencia.** La regresión del archivo incompleto reprodujo un 400 donde se esperaba que el asiento ya no estuviera disponible. Tras el cambio pasó junto con la prueba HTTP. Esta copia se tomó con el proceso detenido y se restauró en otro directorio. Se verificó también que ningún asiento reciba la mano del rival.
- **Pendiente.** Probar la recuperación con dos personas en sus propios dispositivos. El próximo ciclo se centrará en cómo un jugador nuevo identifica la primera acción disponible.
- **Ritmo de referencia.** Con cuatro bots y las semillas 1 a 12, Mercado tuvo 52 de 531 turnos sin acción y una mediana de 44,5 turnos. Reserva clásica tuvo 349 de 1040 y una mediana de 85,5. Coincide con el registro anterior de bots. Estas medidas no representan partidas humanas.
