# Mercado · Estado y lista de trabajo

El nivel general es **intermedio**, con una base técnica **avanzada** para un proyecto web personal. La escala es novato, principiante, intermedio, avanzado, profesional y maestro. La evaluación se refiere a lo que se ha construido y comprobado en el juego.

| Área | Nivel actual | Evidencia y comprobación pendiente |
| --- | --- | --- |
| Multijugador privado y local | Intermedio | Dos asientos sin cuenta, recuperación y conservación de la selección al entrar el invitado (ciclos 1, 8–11 y 40). Falta una sesión con amigos en equipos distintos. |
| Aprendizaje | Intermedio | Guía para colocar las primeras piezas, comerciar y resolver un siete (ciclos 2, 3, 21 y 38–40). Falta observar una primera partida sin indicaciones externas. |
| Accesibilidad | Intermedio | Teclado, gestos emulados, movimiento reducido y marcas que se distinguen sin color (ciclos 2, 5, 10–12 y 35–40). Faltan lector de pantalla y táctil en dispositivos físicos. |
| Dirección de arte | Intermedio | Tableros y Dragón vigía con identidad costera propia. Falta comprobar la lectura de regiones y piezas durante una partida en un teléfono. |
| Cámara, animación y sonido | Intermedio | Encuadre manual preservado, gesto de acercamiento y señales sonoras verificadas en Chromium (ciclos 4, 17–20 y 35–37). Falta valorar el aterrizaje, el volumen y el encuadre con jugadores. |
| Reglas, motor y equilibrio | Avanzado | Pruebas de producción, protección y reloj, y medición con semillas comparables (ciclos 6, 13 y 26–27). Falta medir el ritmo con personas en ambas modalidades. |
| Guardado y recuperación | Avanzado | Restauración de copia y reintentos probados en servidor local (ciclos 1, 14–16). Falta un ensayo con amigos que interrumpan la sesión y retomen sus asientos. |
| Pruebas y publicación | Avanzado | El ciclo 40 verificó 50 pruebas, compilación estática y CI en su rama de revisión. El PR #50 contiene los cambios acumulados hasta ese ciclo. |

## Lista para retomar

- [ ] Completar una partida privada o local con dos personas, interrumpir la sesión y recuperar ambos asientos tras reiniciar.
- [ ] Observar a una persona nueva desde el primer puesto hasta el comercio y la resolución de un siete. Registrar dónde se detiene o pide ayuda.
- [ ] Recorrer esas acciones con teclado, lector de pantalla y tacto en teléfonos físicos. Revisar legibilidad, controles y rendimiento con movimiento reducido.
- [ ] Valorar en la misma sesión el aterrizaje del Dragón vigía, las señales sonoras y el control manual de la cámara.
- [ ] Medir duración y turnos sin acción en ambas modalidades. Guardar por separado los resultados humanos y las simulaciones con bots.

Las salas públicas y el aprovisionamiento de Oracle están aplazados.

## Prueba con dos personas · Recuperar una sala privada

Usar dos navegadores en dispositivos de la misma red y una sala de ensayo. El equipo anfitrión arranca el servidor siguiendo las [instrucciones para invitaciones](../README.md#salas-privadas-y-reconexión) y [copias](../README.md#copias-de-seguridad-de-las-salas). La evidencia de este ensayo queda pendiente.

1. Entrar desde ambos dispositivos usando la dirección de red del servidor. Guardar el enlace de invitación y jugar hasta que cada asiento haya colocado al menos un puesto.
2. Anotar el asiento activo, la acción disponible y las piezas ya visibles. Si hay reloj de turno, anotar también el tiempo restante.
3. Detener el servidor, copiar el directorio de datos y arrancar con la copia en la misma dirección y puerto. Mantener abiertas las pestañas mientras vuelve el servidor.
4. Comprobar que cada navegador recupera su asiento y que ambos muestran las piezas ya colocadas. Cada jugador verifica su propia mano en privado.
5. Completar la acción pendiente. Ambos jugadores deben ver la misma jugada aplicada una sola vez. Recargar uno de los dispositivos y comprobar que mantiene su asiento y ve la jugada.
6. Registrar modalidad, navegadores y dispositivos, tiempo hasta poder volver a jugar, cualquier paso confuso y resultado de cada comprobación. Guardar capturas de la mesa sin incluir enlaces de invitación ni datos privados.

## Prueba con jugadores · Primera partida y ritmo

Registrar cada sesión en una ficha. Para comparar Mercado y Reserva clásica, mantener el formato y el número de asientos humanos y bots. Anotar el orden de las modalidades si juega el mismo grupo, porque la segunda partida aprovecha lo aprendido en la primera.

| Campo | Qué anotar |
| --- | --- |
| Configuración | Revisión, modalidad, formato, reglas, asientos humanos y bots, navegador, dispositivo y forma de control. |
| Primera partida | Si la persona nueva logra entrar, reconocer de quién es el turno, fundar un puesto, conectar una ruta, tirar, comerciar y ceder el turno. Si sale un siete, observar también el descarte y el Dragón vigía. |
| Ayuda | Marcar cada paso como realizado por cuenta propia, con la guía del juego o con ayuda de otra persona. Anotar la primera duda y qué texto o control se pasó por alto. |
| Duración | Minutos desde que se abre la mesa hasta la victoria. Si la prueba termina antes, registrar el tiempo y el motivo del corte. Anotar pausas y reconexiones aparte. |
| Turnos sin acción | Contar entre los turnos humanos que se ceden. Marcar como sin acción los que terminaron sin una jugada de comercio o construcción. Registrar los turnos que resolvió el reloj por separado. |
| Cámara y sonido | Anotar si se entendió qué produjo la tirada y dónde aterrizó el dragón. Registrar si el movimiento interrumpió el control de la cámara o si faltó alguna señal visible o audible. |

Usar los ajustes de accesibilidad habituales de cada participante. Registrar si usa teclado, táctil, lector de pantalla o movimiento reducido. Guardar las observaciones de jugadores por separado de los informes de bots de `node scripts/measure-pace.mjs --json`. Esta ficha está pendiente de completar con sesiones reales.

## Dragón vigía

La jugada confirmada conserva su identificador interno `auditor` y las reglas del motor. El tablero 3D usa geometría original de Three.js para el cuerpo, alas, sombra y vuelo. La región custodiada queda identificada en ambos mapas. Si el jugador recarga o usa movimiento reducido, el dragón se muestra posado. El vuelo inicial está pensado para un acabado posterior con mayor detalle y sonido propio.

[Workflow técnico](workflow.md) · [Auditorías visuales](auditoria/) · [Producción visual](produccion/)

## Ciclo 1 · Recuperación de una partida privada

- **Situación inicial.** La prueba HTTP solo restauraba la apertura de la sala. Un archivo con JSON válido y un juego incompleto llegaba a la API y fallaba con un error genérico.
- **Criterio.** Ambos asientos juegan antes de la copia y vuelven a sus posiciones tras restaurarla. El invitado puede repetir la última solicitud sin duplicarla y luego completar su turno. El servidor conserva los archivos incompletos y recupera las salas sanas.
- **Evidencia.** La regresión del archivo incompleto reprodujo un 400 donde se esperaba que el asiento ya no estuviera disponible. Tras el cambio pasó junto con la prueba HTTP. Esta copia se tomó con el proceso detenido y se restauró en otro directorio. Se verificó también que ningún asiento reciba la mano del rival.
- **Pendiente.** Probar la recuperación con dos personas en sus propios dispositivos. El próximo ciclo se centrará en cómo un jugador nuevo identifica la primera acción disponible.
- **Ritmo de referencia.** Con cuatro bots y las semillas 1 a 12, Mercado tuvo 52 de 531 turnos sin acción y una mediana de 44,5 turnos. Reserva clásica tuvo 349 de 1040 y una mediana de 85,5. Coincide con el registro anterior de bots. Estas medidas no representan partidas humanas.

## Ciclo 2 · Del primer puesto a la primera ruta

- **Situación inicial.** El puesto se podía elegir por lista, pero al confirmarlo el foco saltaba a un marcador del mapa. A 320, 390 y 1440 px faltaba un selector equivalente para tramos.
- **Criterio.** La guía lleva al selector durante la colocación inicial. Después de confirmar el puesto, el selector de tramos recibe el foco. Elegir un tramo abre su revisión gratuita. Cancelar devuelve el foco a la lista y confirmar construye la ruta elegida.
- **Evidencia.** Chromium, mapa ilustrado y movimiento reducido. El selector de tramos pasó de 0 a 1 en los tres tamaños. Se seleccionó el tramo, se canceló, se volvió a elegir y se guardó la ruta. Confirmación con teclado a 1440 px y toque emulado a 320 y 390 px. [Captura a 320 px](auditoria/primera-ruta.webp)
- **Pendiente.** Una persona que nunca haya jugado y un teléfono físico permitirán comprobar si las instrucciones se entienden en una partida real. El próximo ciclo revisará las indicaciones durante la primera tirada y el comercio.

## Ciclo 3 · De la tirada al comercio

- **Situación inicial.** Una tirada sin materiales dejaba el aviso vacío incluso si el jugador había ganado una moneda. Desde los dados había acceso a construcción, pero hacía falta buscar el mercado o la reserva más abajo.
- **Criterio.** Tras una tirada observada en directo, el jugador recibe una explicación de su resultado. Un acceso junto a los dados lleva al comercio de su modalidad. El aviso permanece durante las operaciones del mismo turno.
- **Evidencia.** Chromium con movimiento reducido, a 320 y 1440 px en Reserva clásica y a 390 y 1440 px en Mercado. Antes había 0 avisos y 0 accesos directos en los cuatro casos. Después se comprobó el aviso, el foco del panel y un canje o una venta. [Comparativa de modalidades](auditoria/primera-tirada.webp)
- **Pendiente.** Observar dónde mira primero una persona nueva al tirar. El siguiente ciclo puede avanzar con la señal sonora del Dragón vigía.

## Ciclo 4 · Sonido del Dragón vigía

- **Situación inicial.** El vuelo terminaba sin una señal audible. La prueba de audio observó cero tonos al mover el dragón con efectos activos.
- **Criterio.** Dar al aterrizaje un golpe grave de dos tonos. En 3D debe coincidir con el final del vuelo. En el mapa ilustrado y con movimiento reducido debe acompañar la aparición inmediata. Respetar el ajuste de efectos y mantener silencio al recargar.
- **Evidencia.** La prueba automatizada comprueba el momento del sonido, silencio con efectos desactivados o pestaña oculta y ausencia de sonido sin una jugada. Chromium a 390 px registró tonos programados a 1,50 y 1,56 segundos en 3D, y a 0,015 y 0,075 segundos con movimiento reducido. Ambos casos registraron cero tonos al recargar.
- **Pendiente.** Escuchar el volumen y el timbre con jugadores en teléfonos y altavoces físicos. El próximo ciclo puede revisar cómo se indica la región bloqueada sin depender del color.

## Ciclo 5 · Región custodiada sin depender del color

- **Situación inicial.** En el tablero ilustrado el nombre accesible del terreno omitía el bloqueo. El tablero ofrecía 18 destinos durante el turno rival simulado, mientras que el tablero 3D no ofrecía ninguno. Los tres tamaños comprobados carecían de un texto visible persistente fuera del mapa.
- **Criterio.** Identificar la región mediante una marca y un texto persistente en ambos mapas, anunciar el bloqueo en el nombre del terreno y reservar los destinos seleccionables al jugador activo.
- **Evidencia.** Chromium en escala de grises y movimiento reducido a 320, 390 y 1440 px. Se verificó una región con marca × y aviso de producción bloqueada en los tres casos, con cero destinos durante el turno rival. [Captura de ambos mapas](auditoria/region-custodiada.webp)
- **Pendiente.** Probar los avisos con un lector de pantalla y una persona nueva. El próximo ciclo puede revisar las invariantes del Dragón vigía durante la producción y la selección de víctimas.

## Ciclo 6 · Producción y protección del Dragón vigía

- **Situación inicial.** El motor podía incluir una región vacía en la lista que resalta el tablero si otra región del mismo material producía. Se reprodujo en Mercado y Reserva clásica con tres regiones del mismo material y número.
- **Criterio.** Señalar la región libre que produjo y excluir la región vacía y la custodiada. Verificar que el Dragón amistoso pueda posarse sin tomar materiales de un rival protegido.
- **Evidencia.** Las dos regresiones pasaron de dos regiones señaladas a una. También comprobaron las manos y la reserva. La prueba de protección confirmó que el destino cambia y las manos se conservan. Cuatro bots y 12 semillas por modalidad dieron los mismos resultados de referencia. Mercado quedó en 52/531 turnos sin acción y mediana 44,5. Reserva clásica quedó en 349/1040 y mediana 85,5.
- **Pendiente.** Complementar la muestra de bots con partidas humanas. El siguiente ciclo puede verificar que una jugada rechazada se pueda retomar sin perder su selección.

## Ciclo 7 · Reintentar una mejora con especialización

- **Situación inicial.** Si fallaba el guardado y el tablero se volvía a dibujar, se borraba la especialización elegida y el botón Confirmar quedaba desactivado.
- **Criterio.** Mantener la especialización y su explicación en la revisión vigente. Cuando se normalice el guardado, permitir confirmar la misma obra.
- **Evidencia.** Chromium a 390 px con toque emulado y movimiento reducido. En una mesa local en fase de construcción, se eligió mejorar un puesto y se seleccionó la especialización de puerto. Se provocó un fallo de escritura de la partida en `localStorage`, se confirmó y se cambió la cámara tras el aviso. Antes, el selector se vaciaba. Después, conservó la opción y dejó Confirmar habilitado. Al restaurar el guardado, se confirmó con Enter y se comprobó la especialización en la partida guardada. Pasaron las 43 pruebas y la compilación estática.
- **Pendiente.** Probar la misma intención de construcción tras una desconexión real en sala privada y verificar que un turno vencido limpie la revisión.

## Ciclo 8 · Vigencia de una construcción al reconectar

- **Situación inicial.** Si la sala avanzaba dos acciones durante una desconexión, podía volver a la misma fase y al mismo número de turno. En el orden de colocación inicial esto sucede cuando el último asiento coloca dos puestos consecutivos. El navegador seguía mostrando Confirmar para el cruce que se había elegido en el paso anterior.
- **Criterio.** Mantener la revisión si se recupera el mismo paso y retirar la revisión cuando cambia el paso, la fase, el turno o el asiento activo. La siguiente colocación debe poder elegirse y confirmarse.
- **Evidencia.** Sala privada de tres asientos, Chromium a 390 px y red desactivada solo para el navegador. En el último asiento del primer recorrido, seleccionar un cruce y comprobar que una primera reconexión conserva la revisión. Desconectar otra vez y, usando el mismo asiento por HTTP, colocar un puesto en otro cruce y conectar su ruta. Mantener libre el cruce que se había elegido en el navegador. Reconectar cuando ese mismo asiento debe colocar su segundo puesto. Antes seguía visible Confirmar. Después se ocultó y seleccionar el cruce de nuevo permitió confirmar con Enter y avanzar a la ruta.
- **Pendiente.** Repetir el escenario con el avance automático por vencimiento del reloj y evaluar si hace falta explicar en pantalla por qué desapareció la revisión.

## Ciclo 9 · Aviso al perder una revisión sin conexión

- **Situación inicial.** Al reconectar tras vencer el reloj, la selección se retiraba correctamente, pero el jugador solo veía que la acción disponible había cambiado.
- **Criterio.** Anunciar el cierre de la revisión cuando la sala haya avanzado durante el corte. Si se recupera el mismo paso, conservar la selección sin mostrar ese aviso.
- **Evidencia.** En Chromium a 390 px, se seleccionó un cruce de una sala privada de tres asientos y se interrumpió la red del navegador. Una reconexión sin jugadas conservó la revisión. Tras un segundo corte, se adelantó 46 segundos el reloj de prueba del servidor por encima de los 45 disponibles para el puesto inicial. Se comprobó que el servidor aplicó una sola acción automática y pasó a la elección de ruta. Al reconectar se retiró Confirmar y apareció el aviso con `role="status"`. Antes, el mismo escenario dejaba vacío el aviso. Pasaron las 43 pruebas y la compilación estática. [Captura del aviso](auditoria/aviso-reconexion.webp)
- **Pendiente.** Comprobar con lector de pantalla el anuncio y el recorrido de teclado hacia el siguiente tramo.

## Ciclo 10 · Continuar con teclado tras reconectar

- **Situación inicial.** Si el reloj cerraba una revisión con el foco en Confirmar, el navegador lo devolvía al cuerpo de la página. La nueva lista quedaba disponible, pero había que buscarla otra vez con Tab.
- **Criterio.** Si el foco se pierde al cerrar la revisión y hay una lista de colocación disponible, enfocarla al reconectar. Si el foco está en otro control, respetarlo.
- **Evidencia.** Chromium a 390 px, tres asientos privados y reloj de prueba adelantado 46 segundos durante el corte de red. Antes el foco quedaba en `BODY`. Después pasó a «Elegir tramo por lista». Flecha abajo seleccionó un tramo, llevó el foco a Confirmar y Enter guardó la ruta. Se verificó en el árbol de accesibilidad que el aviso tiene rol de estado. [Captura del foco](auditoria/foco-reconexion.webp)
- **Pendiente.** Escuchar el aviso en un lector de pantalla y comprobar el recorrido en un dispositivo físico.

## Ciclo 11 · Mantener el foco al actualizar la mesa

- **Situación inicial.** Al cambiar la presencia de otro asiento, el tablero se redibujaba y el foco del selector de cruces desaparecía aunque la construcción seguía vigente.
- **Criterio.** Conservar el foco del selector que se está usando si sigue disponible después de una actualización. Aplicar el mismo criterio a cruces, tramos y especializaciones.
- **Evidencia.** En una sala privada de tres asientos en Chromium a 390 px, se eligió un cruce y se volvió a enfocar su lista. Se dejó que un invitado pasara a desconectado y se consultó la sala con su asiento para cambiar de nuevo su presencia. Se verificó que el navegador reemplazara el control. El foco pasó de perderse en `BODY` a quedarse en la lista con su selección. Dos pulsaciones de Tab y Enter confirmaron el puesto y abrieron la lista de rutas. Pasaron las 43 pruebas y la compilación estática. [Captura](auditoria/foco-cruce.webp)
- **Pendiente.** Repetir la prueba de presencia con la lista de especializaciones abierta y comprobar el comportamiento de las listas nativas en un teléfono.

## Ciclo 12 · Ayuda accesible de especialización

- **Situación inicial.** El selector incluía el texto de ayuda en su nombre accesible. Pasaba de «Especialización La especialización se mantiene toda la partida» a «Especialización +1 M por embarque…» al elegir Portuaria.
- **Criterio.** Mantener «Especialización» como nombre estable y asociar la ventaja como descripción. Conservar el foco y la elección si cambia la presencia de un invitado.
- **Evidencia.** En Chromium a 390 px y movimiento reducido se cargó una sala privada de tres asientos con el turno de construcción en curso, un puesto propio y materiales para mejorarlo. Se eligió Portuaria y se reactivó la presencia de otro asiento por HTTP. Se comprobó que el selector fue reemplazado, conservó el foco y la opción, y expuso la ventaja como descripción. Tab, Tab y Enter confirmaron la obra y el servidor guardó la especialización. [Captura](auditoria/ayuda-especializacion.webp)
- **Pendiente.** Escuchar el nombre y la descripción con un lector de pantalla y comprobar la apertura del selector en un teléfono físico.

## Ciclo 13 · Vencimiento reproducible de ofertas privadas

- **Situación inicial.** La sala usaba su reloj para los turnos y la automatización, mientras que el motor y la vista consultaban el reloj del sistema para las ofertas. Una prueba con hora fija mostraba una fecha de vencimiento distinta de los 45 segundos que correspondían.
- **Criterio.** Calcular y verificar el vencimiento con la misma hora que usa la sala. Tras reiniciar, la oferta debe aparecer un milisegundo antes del límite y desaparecer en el límite. Intentar aceptarla en ese momento debe dejar intactos la mano y el número de jugadas.
- **Evidencia.** `node --test --test-isolation=none --test-name-pattern='Una oferta restaurada' test/rooms.test.mjs` pasó con un reloj controlado. La prueba crea una oferta, arranca otro servidor a partir de la partida guardada y verifica visibilidad, presencia y rechazo al vencer. Se conservaron los vencimientos absolutos en los archivos de partida.
- **Pendiente.** Verificar el guardado y el reintento ante un fallo de escritura del servidor.

## Ciclo 14 · Reintentar una obra si falla el guardado de la sala

- **Situación inicial.** Al fallar una escritura del servidor, la sala devolvía HTTP 503. El navegador repetía la petición de inmediato y luego indicaba que se había cortado la conexión.
- **Criterio.** Explicar el fallo de guardado y conservar la revisión. Tras recuperar la escritura, guardar la jugada una sola vez, incluso si se vuelve a enviar su identificador después de reiniciar.
- **Evidencia.** En un directorio temporal, se creó un directorio con el nombre del archivo provisional para provocar un fallo real de escritura. La regresión comprueba el error, que la partida en memoria y en disco siga en el mismo paso, que se pueda reintentar y que reenviar el identificador tras reiniciar devuelva la misma secuencia. En Chromium a 390 px, Confirmar conservó el foco y Enter guardó un solo puesto tras retirar el obstáculo. Pasaron las 45 pruebas y la compilación estática. [Captura](auditoria/fallo-guardado.webp)
- **Pendiente.** Probar el caso inverso en el que el guardado sí termina y se pierde la respuesta antes de llegar al navegador.

## Ciclo 15 · Revelar una carta tras perder la respuesta

- **Situación inicial.** Si se perdían la respuesta de una compra guardada y la de su reintento, el servidor cobraba una vez y guardaba la carta, pero al recuperar la sala seguía abierto el diálogo de confirmación sin mostrar la carta.
- **Criterio.** En la misma pestaña, usar el identificador de compra para revelar la carta cuando reaparezca en la mano privada. Mostrarla una sola vez y mantener su identidad fuera de la vista de otros asientos.
- **Evidencia.** Chromium a 390 px con movimiento reducido en una sala privada de tres asientos. Se dejó que el servidor procesara las dos peticiones con el mismo identificador y se descartaron las dos respuestas. Se comprobó un solo cobro, una sola carta y un solo avance de la secuencia. Antes la carta no se revelaba. Después apareció al recuperar la sala. Tras guardarla para después, tres consultas adicionales no volvieron a abrirla. El rival solo recibió el conteo público. Pasaron las 45 pruebas y la compilación estática. [Captura](auditoria/carta-recuperada.webp)
- **Pendiente.** Verificar el recorrido hacia la mano después de recargar la pestaña mientras la respuesta de compra está pendiente.

## Ciclo 16 · Recuperar una carta después de recargar

- **Situación inicial.** Si el comprador recargaba la página antes de recibir la respuesta, la carta quedaba en su mano privada y se perdía la revelación inicial.
- **Criterio.** Recuperar la revelación en la misma pestaña tras recargar. Usar el identificador de compra para encontrar la carta en la vista privada del jugador y borrar el identificador al mostrarla o al recibir un rechazo definitivo.
- **Evidencia.** Chromium a 390 px y movimiento reducido, con tres asientos privados. El servidor guardó la compra y se retuvo su respuesta. Se recargó la página antes de que llegara. Antes se abría el tablero sin revelar la carta. Después se mostró al comprador y quedó disponible en su mano tras una segunda recarga. Se verificó una sola compra y que el rival no recibiera la identidad. Pasaron las 45 pruebas y la compilación estática. [Captura](auditoria/carta-tras-recarga.webp)
- **Pendiente.** Comprobar la reanudación cuando el navegador bloquea el almacenamiento de sesión. En ese caso la recuperación de la revelación se limita a la página abierta.

## Ciclo 17 · Respetar el encuadre manual durante la producción

- **Situación inicial.** Después de girar la cámara 3D, una tirada podía acercar el tablero por su cuenta si la producción se concentraba cerca del centro. La regresión reprodujo el cambio con un ángulo manual y una sola región productiva.
- **Criterio.** Conservar el encuadre tras girar o acercar la cámara manualmente. Al pulsar «Inicio», recuperar el encuadre inicial y permitir el acercamiento de producción cuando corresponda.
- **Evidencia.** `node --test --test-isolation=none test/board3d.test.mjs` reproduce una tirada con un reloj de animación controlado. También se probó una tirada de dos en Chromium a 840 px con una única región productiva. Su marcador se desplazó 0 puntos porcentuales tras girar y 1,24 tras pulsar «Inicio». Al girar con movimiento reducido el marcador también permaneció fijo. Pasaron las 45 pruebas y la compilación estática. [Captura](auditoria/camara-manual.webp)
- **Pendiente.** Probar giro y zoom en un teléfono físico durante una tirada de otra persona.

## Ciclo 18 · Mantener el acercamiento al actualizar el tablero

- **Situación inicial.** Si la mesa redibujaba el tablero 3D durante el acercamiento de producción, la cámara saltaba al encuadre inicial aunque se estuviera mostrando la misma tirada.
- **Criterio.** Continuar desde el momento actual de la animación si la tirada y la fase siguen vigentes. Cancelar el acercamiento al abandonar el mapa 3D o tomar el control de la cámara.
- **Evidencia.** La regresión en `test/board3d.test.mjs` reemplaza el tablero en el punto de máximo acercamiento. Antes se perdía el encuadre. Después se conserva y vuelve a su posición al terminar. También verifica que salir del mapa 3D cancele el efecto. En Chromium a 840 px se provocó el redibujado al ocultar la guía durante una tirada con una sola región productiva. El marcador pasó de 39,55 % a 39,32 % del ancho, siguió moviéndose y volvió a su posición inicial. [Captura](auditoria/continuidad-camara.webp)
- **Pendiente.** Confirmar la transición en una sala entre dos dispositivos reales mientras otro asiento cambia de presencia.

## Ciclo 19 · Distinguir por sonido el resultado de los dados

- **Situación inicial.** Recibir una moneda de compensación y quedarse sin premio activaban los mismos tres golpes de dados. La tirada con mercancías ya tenía un tono propio.
- **Criterio.** Añadir dos notas breves para la moneda y mantener el tono de las mercancías. Las señales siguen a los dados y se adelantan con movimiento reducido. Respetar el ajuste de efectos y evitar que el sonido se repita al recargar.
- **Evidencia.** `node --test --test-isolation=none test/dragon-sound.test.mjs` comprueba los tres resultados con el reloj de audio controlado. Antes la moneda activaba tres notas. Después, los dados solos activan tres, las mercancías cuatro y la moneda cinco. La señal de moneda se programa a 0,84 segundos de la primera nota de los dados y a 0,22 con movimiento reducido. Pasaron las 46 pruebas y la compilación estática.
- **Pendiente.** Escuchar las señales con jugadores en altavoces de teléfono y comprobar que se distinguen con la música activa.

## Ciclo 20 · Cancelar efectos pendientes al silenciar

- **Situación inicial.** El juego bajaba el volumen al ocultar la pestaña o desactivar los efectos, pero las notas programadas seguían pendientes. Al volver a activar el sonido antes de su inicio, podían oírse fuera de contexto.
- **Criterio.** Cancelar efectos que aún no han empezado cuando se desactivan o la pestaña se oculta. Mantener disponible el sonido de las jugadas nuevas al volver.
- **Evidencia.** La regresión con reloj controlado verifica la cancelación de dos tonos de moneda al ocultar la página y de dos tonos del Dragón vigía al silenciar. En Chromium a 390 px, se observó la cancelación de ambos tonos de la moneda con el botón Efectos y al simular un cambio de visibilidad. La música usa su propio canal y conserva su programación.
- **Pendiente.** Comprobar la transición en un teléfono físico al pasar de Mercado a otra aplicación mientras hay un efecto pendiente.

## Ciclo 21 · Guiar el turno después de un siete

- **Situación inicial.** Al confirmar el descarte se perdía el foco. Si otra colonia aún debía descartar, la guía podía sugerir revisar la producción aunque todavía quedaba pendiente mover al Dragón vigía.
- **Criterio.** Explicar la espera tras un siete. Si quedan descartes, llevar el foco al estado de espera. Cuando termine y sea tu turno, enfocar un destino válido del Dragón vigía. Mantener el canje cerrado hasta que se complete ese movimiento.
- **Evidencia.** Chromium a 390 px con movimiento reducido. En una mesa local de Reserva clásica se forzó una tirada de siete con ocho maderas y se descartaron cuatro. El foco pasó al mapa y Enter movió al dragón. El canje quedó habilitado y se verificaron las cuatro maderas en la mano y quince en la reserva. En una sala privada con dos descartes pendientes, el foco pasó de la espera al mapa al recibir el descarte del invitado. Se volvió a comprobar la habilitación del canje tras mover al dragón. [Captura de la espera](auditoria/espera-descartes.webp)
- **Pendiente.** Verificar el anuncio de espera y de destino del Dragón vigía con un lector de pantalla.

## Ciclo 22 · Elegir una colonia al mover al Dragón vigía

- **Situación inicial.** Cuando había dos colonias elegibles, el diálogo decía «¿A quién auditar?» y el foco caía en Cerrar. Después del movimiento, el teclado perdía su posición antes de continuar con el turno.
- **Criterio.** Explicar que la colonia se elige y el material sale al azar. Enfocar la primera opción al abrir el diálogo y el acceso al comercio cuando el movimiento termine. Permitir volver al mapa con Escape antes de confirmar.
- **Evidencia.** En Chromium a 390 px, con movimiento reducido y Reserva clásica, se probó una región con dos colonias elegibles. Escape devolvió el foco al destino sin mover al dragón. Al volver a abrir y elegir a Nico se verificó un único material recibido de ese asiento y se abrió la reserva con Enter. También se verificó el regreso al comercio desde una región sin colonias elegibles. El diálogo expone su encabezado como nombre accesible. [Captura](auditoria/eleccion-dragon.webp)
- **Pendiente.** Probar el anuncio del diálogo con lector de pantalla y en una sala donde se vence el reloj mientras la elección está abierta.

## Ciclo 23 · Cerrar la elección del Dragón vigía al vencer el reloj

- **Situación inicial.** Cuando la sala movía al Dragón vigía por vencimiento del reloj, el diálogo de selección seguía abierto y bloqueaba los controles del siguiente paso.
- **Criterio.** Mantener abierta la elección si solo cambia la presencia. Si la sala ya resolvió el movimiento o avanzó fuera de su contexto, cerrar la elección, explicar lo ocurrido y devolver el foco a un control vigente.
- **Evidencia.** Chromium a 390 px en una sala privada de tres asientos de Reserva clásica. Se abrió la elección entre dos colonias, se reactivó un invitado y se verificó que siguiera abierta. Al adelantar 31 segundos el reloj de una fase de 30, el servidor movió al dragón una vez. Antes el diálogo seguía abierto. Después apareció el aviso, «Ir a la reserva» recibió el foco y Enter abrió el panel sin registrar una jugada adicional. La elección manual también pasó en mesa local con dos colonias elegibles y sin colonias elegibles. [Captura](auditoria/dragon-reloj.webp)
- **Pendiente.** Comprobar con lector de pantalla el aviso del movimiento automático.

## Ciclo 24 · Actualizar el canje con la reserva abierta

- **Situación inicial.** Si otra pestaña del mismo asiento gastaba el último grano, el panel de la reserva mostraba cero unidades, pero el diálogo aún decía que quedaba una y permitía confirmar.
- **Criterio.** Actualizar existencias, mano y tasas sin cerrar el diálogo. Retirar y explicar únicamente la elección que dejó de ser válida. Conservar el foco y las selecciones que sigan disponibles.
- **Evidencia.** Chromium a 390 px en una sala privada de Reserva clásica. Se eligió entregar madera y recibir grano. Se agotó el grano con una jugada HTTP del mismo asiento. Antes seguía seleccionado y Confirmar estaba habilitado. Después se marcó agotado, el navegador avisó y dejó el foco en Recibes. Se eligió fibra y se confirmó el canje. En otra sala se agotó la madera de la mano y se retiró el pago seleccionado, conservando el destino de fibra. Pasaron las 47 pruebas y la compilación estática. [Captura](auditoria/reserva-agotada.webp)
- **Pendiente.** Verificar cómo se anuncia el cambio con lector de pantalla mientras el selector está desplegado.

## Ciclo 25 · Completar una receta con dos canjes

- **Situación inicial.** En tres turnos de la muestra, un bot de Reserva clásica cedió el turno aunque tenía excedentes para pagar los dos canjes necesarios y construir una ruta. La prueba redujo el caso a un puerto general, tres fibras, tres metales y una ruta legal que necesitaba madera y arcilla.
- **Criterio.** Si el bot no encuentra una acción en su búsqueda habitual, considerar dos canjes para completar una receta legal. Verificar ambas existencias, el pago y el margen de decisiones del turno antes de iniciar el plan. Conservar la tasa y los ingredientes de la receta.
- **Evidencia.** La regresión pasó de ceder el turno a cambiar fibra por madera, metal por arcilla y construir. Comprueba además que el bot ceda si falta arcilla en la reserva o si le quedan demasiado pocas decisiones. Se verificó la conservación de los materiales.
- **Ritmo.** `node scripts/measure-pace.mjs` ejecuta cuatro bots con semillas 1 a 12 en ambas modalidades. En Mercado se repitieron 52 turnos sin acción de 531 y una mediana de 44,5. En Reserva clásica se pasó de 349 de 1040 a 347 de 1028. La proporción subió de 33,6 % a 33,8 % y la mediana siguió en 85,5. La corrección resuelve la decisión concreta. La muestra no demuestra una mejora general del ritmo.
- **Pendiente.** Clasificar las causas de los turnos sin acción que quedan y contrastar la muestra con partidas humanas.

## Ciclo 26 · Diagnosticar los turnos sin acción

- **Situación inicial.** El medidor contaba los turnos sin acción, pero no indicaba qué había ocurrido en la tirada ni si el bot podía completar una receta mediante la reserva.
- **Criterio.** Clasificar los turnos por resultado de los dados y los turnos clásicos sin acción por las recetas disponibles, sus costes, las tasas de puerto y las existencias. Mantener comparables las dos modalidades.
- **Método.** `node scripts/measure-pace.mjs` usa cuatro bots y las semillas 1 a 12. Los totales por tirada cuentan los turnos que terminan al ceder. «Sin acción» significa que no hubo jugadas durante la fase de comercio y construcción. El siete se cuenta aparte. Solo cuentan como producción las mercancías entregadas a quien tiró. El diagnóstico de recetas considera canjes con la reserva, sin modelar ofertas entre colonias.
- **Evidencia.** Mercado mantuvo 52 de 531 turnos sin acción, repartidos en 26 tras no producir, 13 tras producir y 13 tras un siete. Reserva clásica mantuvo 347 de 1028. Se repartieron en 175 de 387 tiradas sin producción, 107 de 473 con producción y 65 de 168 sietes. En los 347, la mano no tenía excedentes para completar una receta disponible mediante la reserva. Un canje parcial o un intercambio entre colonias puede seguir siendo posible.
- **Pendiente.** Medir cuánto influye la producción de los dos puestos iniciales y contrastar el patrón con partidas humanas antes de ajustar el equilibrio.

## Ciclo 27 · Medir la producción de los puestos iniciales

- **Situación inicial.** El medidor contaba la producción de una tirada, pero no la relacionaba con la colocación de los dos puestos iniciales.
- **Criterio.** Registrar la cobertura de los puestos al completar la colocación y comparar la producción y los turnos sin acción durante las primeras tres rondas.
- **Método.** `node scripts/measure-pace.mjs` usa cuatro bots y las semillas 1 a 12. Se suman las combinaciones de dos dados para los números distintos adyacentes a cada par de puestos. El umbral separa a los asientos que cubren hasta 18 de 36 combinaciones de los que cubren más. Es una referencia común para comparar mapas. Mercado usa un mazo y reglas de apertura que cambian las frecuencias reales. Lo producido se mide por los aumentos de mercancías al resolver cada tirada, incluso en turnos de otros asientos. Pueden intervenir jugadas, bloqueos y construcciones de las primeras rondas.
- **Evidencia.** En Mercado, la proporción de tiradas que dieron mercancías fue 194 de 468 en el primer grupo y 59 de 108 en el segundo. En Reserva clásica fue 182 de 444 y 65 de 132. En las primeras tres rondas clásicas, los turnos sin acción fueron 42 de 111 y 16 de 33, respectivamente. La asociación con producir más a menudo no se tradujo en una caída de los turnos sin acción en esa muestra.
- **Pendiente.** Medir si las aperturas cubren los materiales que se necesitan juntos, empezando por madera y arcilla para las rutas, y hacer una prueba de colocación con jugadores nuevos.

## Ciclo 28 · Comparar la producción de los dos puestos

- **Situación inicial.** La revisión del segundo puesto mostraba los materiales del cruce nuevo. Para saber qué cubrían los dos puestos, el jugador tenía que recordar la primera ubicación o buscarla en el mapa.
- **Criterio.** Mostrar los materiales vecinos de ambos puestos en la revisión del segundo cruce y señalar si falta cubrir madera o arcilla para las rutas futuras. Mantener la elección libre y asociar el resumen al botón Confirmar.
- **Evidencia.** Chromium a 390 px en Reserva clásica y a 1440 px en Mercado. Se comparó un cruce que no añadía arcilla con otro que sí la añadía. Se canceló la primera opción, se confirmó la segunda por teclado y el foco pasó a la lista de tramos. [Captura](auditoria/segundo-puesto.webp)
- **Ritmo.** `node scripts/measure-pace.mjs` mide también rutas fuera de la colocación inicial en las primeras tres rondas. En Mercado, los 24 asientos que cubrían madera y arcilla construyeron 49 rutas, frente a 40 de los otros 24. En Reserva clásica, 44 asientos cubrían ambos materiales y construyeron 60 rutas. Los cuatro restantes construyeron siete. Los tamaños de los grupos clásicos y el carácter observacional de la comparación impiden atribuirles un efecto sobre el ritmo.
- **Pendiente.** Comprobar con jugadores nuevos si el resumen ayuda a comparar cruces sin alargar la colocación.

## Ciclo 29 · Ver la tasa de un puerto antes de construir

- **Situación inicial.** En Reserva clásica, la revisión del cruce indicaba sus materiales, pero había que inspeccionar el puerto aparte para saber si el puesto mejoraría un canje.
- **Criterio.** Calcular en la revisión las tasas que cambiarían al construir, usando la misma regla que aplica la reserva. Identificar también un puerto que no mejore las tasas actuales. Asociar la información al botón Confirmar.
- **Evidencia.** Chromium a 390 px. Antes, los puestos de puerto general y especializado carecían de una tasa en la revisión. Después, se verificó el 3:1 general, el 2:1 especializado al entregar su material, otro puerto general sin mejora y un cruce interior. Se comprobaron la descripción accesible del botón y las tasas efectivas después de confirmar. [Captura](auditoria/tasa-previa-puerto.webp)
- **Pendiente.** Observar si quienes empiezan a jugar entienden qué material deben entregar en un puerto especializado.

## Ciclo 30 · Comparar la cotización de un puerto antes de construir

- **Situación inicial.** En Mercado, revisar un cruce costero mostraba su producción, pero no cuánto cambiarían los precios de compra y venta al construir el puesto.
- **Criterio.** Mostrar los precios estimados para los materiales afectados, calculados con la cotización actual y la regla real del mercado. Avisar si los precios actuales ya son iguales o mejores. Incluir la información al enfocar Confirmar.
- **Evidencia.** Chromium a 390 px con precios base de 3 M. Un puesto en puerto general anticipó compra a 2 M y venta a 4 M para todos los materiales. Con un puerto general propio, un puesto en puerto especializado anticipó compra a 1 M y venta a 5 M para ese material. Se verificaron esos precios después de construir, otro puerto general sin mejora y un cruce interior. [Captura](auditoria/cotizacion-previa-puerto.webp)
- **Pendiente.** Verificar la lectura con un jugador nuevo cuando solo cambia uno de los dos precios por haber alcanzado un límite de cotización.

## Ciclo 31 · Comparar precios al mejorar un puesto costero

- **Situación inicial.** En Mercado, la revisión de una bolsa costera explicaba la ventaja elegida, pero no mostraba cómo cambiaban los precios por la mejora del puerto y la especialización.
- **Criterio.** Proyectar compra y venta con la bolsa y su especialización, respetando los límites del mercado. Actualizar el resumen al cambiar la ventaja sin perder el foco.
- **Evidencia.** Chromium a 390 px con un puesto en puerto general y precios base de 3 M. Se alternaron las especializaciones Agrícola y Comercial. La primera proyectó compra a 1 M y venta a 5 M. Comercial proyectó compra a 1 M y venta a 6 M. El selector conservó el foco y la descripción accesible de Confirmar reflejó el cambio. Al confirmar, los precios finales coincidieron con la proyección. [Captura](auditoria/cotizacion-previa-bolsa.webp)
- **Pendiente.** Comparar la comprensión de ambas opciones con una persona que esté jugando su primera partida.

## Ciclo 32 · Explicar cuándo se activa Portuaria

- **Situación inicial.** La revisión mostraba una descripción genérica al elegir Portuaria. Había que averiguar si el cruce era un muelle, si la mesa tenía contratos o si otra bolsa ya aportaba la bonificación.
- **Criterio.** Explicar la bonificación antes de confirmar según el cruce, las reglas de la mesa y las bolsas propias. Anunciar el cambio de descripción sin mover el foco.
- **Evidencia.** Chromium a 390 px verificó el aviso en un cruce interior, la bonificación de 1 M en un muelle, una mesa sin contratos y una segunda bolsa Portuaria en un muelle. El selector conservó el foco y la descripción accesible reflejó el contexto. Se confirmó la elección en los cuatro casos. Una prueba del motor verifica que un muelle rival o una bolsa interior no aumentan la recompensa y que dos bolsas propias en muelles suman en total 1 M por embarque. [Captura](auditoria/portuaria-interior.webp)
- **Pendiente.** Probar si una persona nueva puede elegir con confianza entre Portuaria y Comercial para su primer puerto.

## Ciclo 33 · Mostrar los terrenos que aprovechan una especialización

- **Situación inicial.** Agrícola e Industrial enumeraban los materiales aptos en general. La revisión no decía cuáles estaban junto a esta bolsa ni si el Dragón vigía custodiaba alguno.
- **Criterio.** Mostrar el material y el número de cada región vecina que recibe la bonificación. Identificar una región custodiada y orientar al jugador si el cruce no tiene terrenos aptos. Usar la misma regla para la ayuda y la tirada.
- **Evidencia.** En Chromium a 390 px, una bolsa mixta distinguió grano custodiado de terrenos que aprovechan Industrial. En otro cruce, Agrícola explicó qué terreno buscar y la elección Industrial se confirmó con teclado. El selector conservó el foco y su descripción accesible se actualizó. La prueba del motor recorrió los cinco materiales para ambas ventajas y comprobó el bloqueo por el Dragón vigía. [Captura](auditoria/especialidad-productiva.webp)
- **Pendiente.** Comprobar si los nombres de los materiales y sus números bastan para que una persona nueva compare las dos especializaciones.

## Ciclo 34 · Señalar la bonificación de una bolsa en el mapa

- **Situación inicial.** La descripción Agrícola o Industrial nombraba los terrenos, pero el jugador tenía que buscarlos en el mapa para relacionarlos con la bolsa que estaba revisando.
- **Criterio.** Añadir una marca +1 a las regiones que pueden producir la unidad adicional. Actualizarla al elegir especialización y retirarla al cancelar. Mantener la señal de custodia para los terrenos bloqueados.
- **Evidencia.** Chromium a 390 px con movimiento reducido, en mapa ilustrado y 3D. En el cruce de prueba, Agrícola tenía un grano custodiado y el mapa mantuvo la marca de bloqueo. Industrial señaló el metal vecino con +1. Financiera y Cancelar retiraron la marca. El selector mantuvo el foco al cambiar y la ayuda siguió describiendo los terrenos mediante texto. [Mapa ilustrado](auditoria/marca-especialidad-flat.webp) · [Mapa 3D](auditoria/marca-especialidad-3d.webp)
- **Pendiente.** Probar si el marcador se distingue al tocar para acercar y en una pantalla física pequeña.

## Ciclo 35 · Acercar el mapa 3D con dos dedos

- **Situación inicial.** Un segundo dedo reemplazaba al primero en el control de la cámara. Separar los dedos giraba el tablero y podía reducir su ancho aparente.
- **Criterio.** Usar la distancia entre dos dedos para acercar o alejar sin girar. Un dedo sigue permitiendo girar sobre el mapa y el gesto vertical desplaza la página. «Inicio» vuelve al encuadre inicial.
- **Evidencia.** En Chromium con pantalla táctil emulada a 390 px, separar los dedos hizo pasar el ancho proyectado del 78,23 % al 105,41 % del área del mapa. Antes bajaba al 62,68 %. Se verificaron el giro con un dedo, el desplazamiento vertical y el regreso al encuadre con «Inicio». La prueba de cámara simula acercar, alejar y cancelar un contacto para comprobar el ángulo y la transición al giro. [Captura](auditoria/pinza-mapa-3d.webp)
- **Pendiente.** Probar gestos diagonales y cambios entre uno y dos dedos en teléfonos físicos.

## Ciclo 36 · Conservar el gesto al cambiar la presencia

- **Situación inicial.** Cambiar la presencia de un invitado redibujaba el tablero de una partida iniciada. Si alguien estaba acercando la cámara con dos dedos, el mapa perdía el gesto a mitad del movimiento.
- **Criterio.** Conservar el tablero interactivo ante un cambio exclusivo de presencia. Actualizar la partida al recibir una jugada y mostrar nuevas incorporaciones en la sala de espera.
- **Evidencia.** En Chromium con pantalla táctil emulada a 390 px, se inició un acercamiento mientras otro asiento estaba desconectado. Se reactivó su presencia por HTTP sin cambiar la secuencia de jugadas. Antes, el mapa se reemplazaba y el ancho proyectado se detenía en 93,42 %. Después, el mismo gesto continuó hasta 105,41 %. Una compra posterior actualizó el almacén y se verificó la llegada de un nuevo asiento en la sala de espera. [Captura](auditoria/gesto-presencia.webp)
- **Pendiente.** Comprobar entre dos dispositivos físicos qué ocurre si llega una jugada durante el gesto.

## Ciclo 37 · Mantener el gesto al recibir una jugada

- **Situación inicial.** La llegada de una compra redibujaba la mesa y quitaba al tablero la captura de los dedos. Se veía el almacén actualizado, pero el acercamiento se detenía mientras el jugador seguía moviendo los dedos.
- **Criterio.** Mantener la captura ante el redibujado de una misma partida. Mostrar la jugada al recibirla y cancelar el gesto al salir del mapa 3D.
- **Evidencia.** En una sala privada abierta en Chromium táctil emulado a 390 px, se envió una compra por HTTP desde el mismo asiento durante un acercamiento. Antes, el ancho proyectado se detenía en 93,42 %. Después, el almacén reflejó la compra y el gesto continuó hasta 105,41 %. Una prueba automatizada reemplaza la escena durante el gesto y verifica la cancelación al salir. También pasaron el giro con un dedo, «Inicio» y el desplazamiento vertical en navegador. [Captura](auditoria/gesto-durante-jugada.webp)
- **Pendiente.** Comprobar la transición física en un teléfono mientras otro jugador local termina su turno.

## Ciclo 38 · Elegir el destino del Dragón vigía desde una lista

- **Situación inicial.** Para mover al Dragón vigía había que encontrar y activar un marcador en el tablero. En un mapa pequeño o ampliado, el recorrido dependía del encuadre.
- **Criterio.** Ofrecer una lista de regiones válidas con nombre y número de producción. La selección se confirma por separado y sigue las mismas reglas sobre colonias elegibles que el mapa.
- **Evidencia.** En Chromium a 390 px, tras un siete, el foco pasó desde el descarte a la lista. Se escogió el destino con teclado, se movió al dragón y se volvió al comercio. Se verificaron un destino sin víctimas y otro con dos colonias elegibles. Escape devolvió el foco al botón sin mover al dragón. Se verificó además que la carta abre la misma lista y se gasta una sola vez tras confirmar. La región custodiada queda fuera de la lista. [Captura](auditoria/destinos-dragon.webp)
- **Pendiente.** Probar la selección nativa de regiones en móviles físicos y con lectores de pantalla.

## Ciclo 39 · Vincular la lista con el destino en el mapa

- **Situación inicial.** Al elegir una región en la lista del Dragón vigía, el mapa no indicaba cuál se había elegido.
- **Criterio.** Marcar una sola región antes de confirmar, actualizar el indicador al cambiar de región y retirarlo al borrar la selección o completar el movimiento. Exponer la ubicación seleccionada a las tecnologías de asistencia y conservar la marca de custodia.
- **Evidencia.** En Chromium a 390 px con movimiento reducido, se verificaron el mapa ilustrado y el 3D. La región coincidió con la lista y expuso `aria-current="location"`. Al borrar la selección desapareció la marca. Se confirmó el movimiento hacia una región con dos colonias elegibles y se verificaron la posición guardada y el regreso al comercio. La suite pasó 50 de 50 pruebas y la compilación estática pasó. [Ilustrado](auditoria/destino-marcado-flat.webp) · [3D](auditoria/destino-marcado-3d.webp)
- **Pendiente.** Verificar el contorno con zoom alto en teléfono físico y comprobar cómo se anuncia la selección en un lector de pantalla.

## Ciclo 40 · Anticipar qué ocurre al mover el Dragón vigía

- **Situación inicial.** La lista identificaba la región elegida. La persona descubría al confirmar si debía elegir una colonia o si el movimiento se resolvía de inmediato.
- **Criterio.** Explicar antes de confirmar si hay cero, una o varias colonias elegibles. Actualizar el aviso al cambiar o borrar el destino y marcarlo como estado para tecnologías de asistencia.
- **Evidencia.** En Chromium a 390 px con movimiento reducido se verificaron las tres variantes en el mapa ilustrado. Borrar la selección quitó el aviso. Con dos candidatas apareció la elección de colonia y con cero o una el movimiento se resolvió directamente. La suite pasó 50 de 50 pruebas y la compilación estática pasó. [Captura](auditoria/ayuda-destino-dragon.webp)
- **Pendiente.** Escuchar el aviso con un lector de pantalla físico durante la selección de destinos.

### Verificación adicional en sala privada

En un servidor local con una sala privada de prueba, se abrió la mesa en dos sesiones de Chromium sin cuentas. El primer asiento eligió una región y dejó el foco en la lista. Al conectarse el segundo asiento, el primero conservó la región, el foco y el aviso. Se confirmó el movimiento con teclado y la custodia se actualizó en ambos asientos. Esta comprobación cubre el cambio de presencia durante la selección. El anuncio del aviso con un lector de pantalla en un dispositivo físico queda pendiente.


## Ciclo 41 · Poner al día el tablero de seguimiento

- **Situación inicial.** La lista principal aún pedía abrir una sala pública y la evaluación de pruebas citaba el PR #9 como referencia de las mejoras recientes.
- **Criterio.** Enlazar el estado por área con los ciclos que lo respaldan y concentrar la lista principal en comprobaciones pendientes dentro del alcance.
- **Evidencia.** El README ya enlaza a este tablero. Se revisaron `main` y los PR abiertos #9, #10 y #50. La lista ahora recoge comprobaciones de salas privadas y mesa local, y las entradas distinguen evidencia automatizada de observaciones pendientes con jugadores.
- **Pendiente.** Ejecutar la sesión privada con dos personas y registrar la recuperación. Las pruebas humanas siguen abiertas. Pasaron las 50 pruebas automatizadas y la compilación estática del ciclo 41.

## Ciclo 42 · Comprobar la primera jugada tras restaurar una sala

- **Situación inicial.** La prueba HTTP comprobaba los dos asientos tras restaurar la copia, pero solo comprobaba la respuesta inmediata a la siguiente jugada del invitado.
- **Criterio.** Tras colocar la ruta, ambos asientos deben recuperar la misma revisión, ruta, fase y asiento activo. Cada asiento conserva su identidad y la mano del otro permanece privada.
- **Evidencia.** La prueba HTTP de recuperación verifica ambas vistas después de la ruta del invitado. Pasaron las 50 pruebas automatizadas y la compilación estática.
- **Pendiente.** Repetir la recuperación en los navegadores de dos personas y observar la indicación para retomar la jugada.

## Ciclo 43 · Orientar al jugador desde la demo hacia una sala privada

- **Situación inicial.** La demo ocultaba el formulario de salas sin explicar dónde jugar con amigos. La mesa local abierta en el servidor tampoco ofrecía un regreso directo al formulario.
- **Criterio.** Explicar la diferencia en la pantalla inicial y dar acceso a las instrucciones de sala desde la demo. En el servidor, ofrecer un enlace directo al formulario que conserve el código de invitación si existe.
- **Evidencia.** Chromium a 390 px con movimiento reducido. Se abrió la compilación estática con un código y se comprobó el aviso y el enlace de ayuda. En la mesa local del servidor, se siguió «Ir a las salas privadas» y se verificó que el código aparecía en el formulario y que se podía elegir «Crear sala privada». [Captura de la demo](auditoria/menu-sala-privada.webp)
- **Pendiente.** Observar si una persona que recibe una invitación identifica qué enlace abrir.

## Ciclo 44 · Unirse a una sala con Enter

- **Situación inicial.** Al pulsar Enter en el código, el navegador enviaba el formulario mediante su primer botón y abría una partida con bots.
- **Criterio.** Enter en el campo de código debe ejecutar la misma acción que «Unirme». El campo ofrece la indicación «Ir» a los teclados compatibles.
- **Evidencia.** En Chromium a 320 px con movimiento reducido, se creó una sala de ensayo y se escribió el código en otro navegador. Antes, Enter enviaba una solicitud de creación. Después, envió la solicitud de entrada y mostró la sala a la espera del anfitrión. Pasaron 50 pruebas y la compilación estática.
- **Pendiente.** Repetir la entrada con el teclado virtual de un teléfono físico.

## Ciclo 45 · Corregir un código de sala rechazado

- **Situación inicial.** El error aparecía en un aviso temporal de 3,6 segundos, separado del campo donde se escribe el código.
- **Criterio.** Mostrar un aviso persistente junto al código y asociarlo al campo. Al corregir el código, retirar el aviso y permitir reintentar conservando el nombre.
- **Evidencia.** En Chromium a 320 px, un código inválido mantuvo el aviso visible después de 3,7 segundos y el foco permaneció en el campo al enviar con Enter. Se conservó el nombre y, al introducir el código correcto, se limpió el aviso y se abrió la sala. [Captura](auditoria/error-invitacion.webp)
- **Pendiente.** Escuchar el anuncio y la descripción del campo con un lector de pantalla en un dispositivo físico.

## Ciclo 46 · Conservar la orientación al abrir la mesa privada

- **Situación inicial.** Cuando el anfitrión abría la mesa, el invitado que estaba en la pantalla de espera perdía el foco. El lector de pantalla quedaba sin un destino específico desde el que anunciar el estado.
- **Criterio.** Cuando desaparece la pantalla de espera, llevar el foco al estado del turno si estaba en la sala o en el documento. Respetar el foco en la cabecera o en un diálogo.
- **Evidencia.** Dos sesiones independientes de Chromium en una sala local. El invitado, a 320 px con movimiento reducido, dejó el foco en el botón de invitación. Antes de la corrección, al abrir la mesa el foco acababa en el documento. Después pasó al estado del turno y se mantuvo al actualizar la sala. Pasaron las 50 pruebas y la compilación.
- **Pendiente.** Escuchar el anuncio con un lector de pantalla y comprobar si el invitado entiende a quién le toca empezar.

## Ciclo 47 · Mantener el foco en el estado del turno

- **Situación inicial.** Una actualización posterior a la apertura podía redibujar el estado del turno y devolver el foco al documento.
- **Criterio.** Si el estado del turno estaba enfocado, conservar el foco después de redibujarlo. En el árbol de accesibilidad, cada asiento debe recibir su texto de turno o de espera.
- **Evidencia.** En dos sesiones de Chromium, el árbol de accesibilidad expuso «Turno de Luz» para el invitado y «Selecciona un cruce para fundar tu puesto» para la persona activa. Tras colocar el primer puesto y recibir la jugada en la otra sesión, el foco permaneció en el estado del turno. Se repitió la comprobación dos veces.
- **Pendiente.** Escuchar el resultado con un lector de pantalla. La prueba del árbol verifica el texto y el rol expuestos por el navegador.

## Ciclo 48 · Actualizar la demo que se puede jugar sin red

- **Situación inicial.** La demo y el servidor compartían un nombre fijo de caché. Una publicación que cambiaba la interfaz sin modificar el service worker podía dejar el contenido anterior para cuando se cortara la conexión. En un alojamiento estático distinto de GitHub Pages, entrar a la raíz sin red mostraba la pantalla de desconexión.
- **Criterio.** Cambiar la versión de la caché cuando cambie el contenido publicado. Una demo ya visitada debe poder abrir su mesa con bots desde la raíz sin red y conservar la partida guardada al actualizar.
- **Evidencia.** Chromium a 390 px. Se guardó una partida en la compilación anterior, se publicó la nueva en la misma dirección, se cerró la pestaña anterior y se comprobó que se activó una caché nueva. Tras cortar la red, se abrió de nuevo la raíz y se recuperó la mesa de la misma persona. Pasaron las 50 pruebas y la compilación.
- **Pendiente.** Repetir el cambio de versión en una instalación de la demo en un teléfono físico después de publicar.

## Ciclo 49 · Comparar el ritmo semilla por semilla

- **Situación inicial.** El medidor solo mostraba totales por modalidad. Dos cambios podían producir un total parecido aunque afectaran a partidas distintas.
- **Criterio.** Exportar el resumen y las doce partidas por modalidad para comparar la misma semilla entre revisiones. Conservar la salida habitualmente usada.
- **Evidencia.** `node scripts/measure-pace.mjs --json` devolvió dos informes idénticos byte por byte al repetirse. Las dos modalidades usaron las semillas 1 a 12 y la suma de cada grupo coincide con su resumen. La salida habitual coincide con la anterior al cambio. Mercado tuvo 52 de 531 turnos sin acción y mediana de 44,5 turnos. Reserva clásica tuvo 347 de 1028 y mediana de 85,5.
- **Pendiente.** Recoger tiempos y turnos sin acción durante partidas humanas y conservarlos por separado de la simulación.

## Ciclo 50 · Leer el total de la tirada sin contar puntos

- **Situación inicial.** El total estaba en el nombre accesible del grupo de dados. En pantalla había que contar los puntos para conocer el número que determina la producción.
- **Criterio.** Mostrar el total junto a las dos caras de los dados. Mantener el mismo valor accesible y mostrarlo con el sonido desactivado y el movimiento reducido.
- **Evidencia.** Chromium en Mercado a 390 px y Reserva clásica a 320 px. Se tiró con Enter y se comprobó que el total visible coincidía con ambos dados y el nombre accesible. El valor se mantuvo al recargar. Ambos tamaños evitaron el desplazamiento horizontal. Pasaron las 50 pruebas y la compilación. [Mercado](auditoria/total-dados-mercado.webp) · [Reserva clásica](auditoria/total-dados-reserva.webp)
- **Pendiente.** Observar si una persona nueva identifica el resultado y lo relaciona con la producción.

## Ciclo 51 · Mantener las marcas de producción durante el turno

- **Situación inicial.** El efecto visual de la tirada marcaba las regiones que produjeron. Las marcas se perdían cuando se volvía a dibujar el mapa o se recargaba.
- **Criterio.** Mostrar las marcas a partir de la tirada guardada hasta que se ceda el turno. Conservarlas al recargar o cambiar de mapa y describirlas en el nombre accesible de cada región.
- **Evidencia.** En Chromium a 390 px con movimiento reducido, se abrieron partidas de ensayo guardadas después de una tirada en ambas modalidades. Los mapas 3D e ilustrado señalaron exactamente las dos regiones registradas por el motor. Al cargar el estado de inicio del siguiente turno, quedaron cero marcas. Pasaron las 50 pruebas y la compilación. [Ilustrado](auditoria/produccion-persistente-ilustrado.webp) · [3D](auditoria/produccion-persistente-3d.webp)
- **Pendiente.** Observar si una persona nueva conecta las marcas con el total de los dados y los materiales recibidos.

## Ciclo 52 · Continuar con teclado después de tirar los dados

- **Situación inicial.** Al activar «Tirar dados» con Enter, el botón desaparecía y el foco regresaba al documento. La vista mostraba el número en el grupo de dados, separado del estado del turno.
- **Criterio.** Llevar el foco del botón al estado del turno y asociar el total como descripción accesible. En un resultado que permite comerciar, Tab debe llevar a la siguiente acción disponible.
- **Evidencia.** Chromium con movimiento reducido a 390 px en Mercado y 320 px en Reserva clásica. Se comprobó que Enter mueve el foco al estado, que su descripción coincide con el total y que Tab lleva a «Ir al mercado» o «Ir a la reserva». Pasaron las 50 pruebas y la compilación.
- **Pendiente.** Escuchar el estado y el total con un lector de pantalla durante una partida.

## Ciclo 53 · Mantener la orientación al aterrizar

- **Situación inicial.** El Dragón vigía giraba de golpe hacia el destino al despegar y recuperaba su orientación inicial un fotograma después de posar.
- **Criterio.** Girar hacia el destino al comienzo del vuelo, conservar el ángulo tras aterrizar y respetar el ajuste de movimiento reducido.
- **Evidencia.** La prueba de Three.js compara el ángulo al despegar, al llegar y en el fotograma siguiente. También verifica la pose tras actualizar el mapa con movimiento reducido y conserva la duración de 1,5 segundos. Chromium confirmó la llegada y la marca de custodia con ambos ajustes de movimiento. Pasaron las 50 pruebas y la compilación. [Captura del tablero](auditoria/dragon-aterrizaje.webp)
- **Pendiente.** Revisar la lectura de la silueta en teléfono físico. En el mapa general, la ficha de la región puede tapar parte del dragón posado.

## Ciclo 54 · Dar espacio al dragón posado

- **Situación inicial.** En el mapa 3D, la ficha de custodia cubría parte de la silueta del dragón al aterrizar. En una región de número frecuente, el color del número también podía quedar oscuro sobre la ficha.
- **Criterio.** Aumentar el tamaño de la criatura, desplazar la ficha dentro del encuadre y mantener legibles el número y la marca ×.
- **Evidencia.** En Chromium se movió al dragón a una región periférica a 840 px con movimiento normal y a 390 px con movimiento reducido. La ficha quedó dentro del tablero y conservó el número, la marca y el nombre accesible. Las capturas muestran más silueta por encima de la ficha. Pasaron las 50 pruebas y la compilación. [840 px](auditoria/dragon-posado-840.webp) · [390 px](auditoria/dragon-posado-390.webp)
- **Pendiente.** Revisar en un teléfono físico cuánto se reconoce la figura a escala general y con distintos ángulos manuales.

## Ciclo 55 · Actualizar las acciones que preparan las pruebas

- **Situación inicial.** GitHub Actions avisaba que forzaba Node.js 24 para ejecutar las versiones antiguas de `checkout` y `setup-node`.
- **Criterio.** Usar versiones oficiales preparadas para Node.js 24 y conservar Node.js 22 como versión de prueba del proyecto. Verificar que el PR ejecute las pruebas y la compilación.
- **Evidencia.** Los manifiestos de `checkout@v7.0.1` y `setup-node@v7.2.0` declaran Node.js 24. GitHub Actions aprobó las 50 pruebas y la compilación sin emitir el aviso de Node.js 20. [Ejecución de CI](https://github.com/aleksarriola-max/mercado-bruma/actions/runs/50682772600/job/156391897092)
- **Pendiente.** El despliegue de Pages se verifica al publicar desde `main`.

## Ciclo 56 · Actualizar las cartas mientras la mano está abierta

- **Situación inicial.** La mano solo evaluaba las cartas al abrirse. Una actualización de la sala podía cambiar el turno o retirar una carta, mientras el diálogo conservaba los botones anteriores.
- **Criterio.** Actualizar las cartas y su disponibilidad a partir del último estado del asiento. Si una actualización reemplaza el botón enfocado, llevar el foco al cierre del diálogo. Conservar el foco cuando la mano sigue igual.
- **Evidencia.** En Chromium a 390 px se simularon respuestas sucesivas de una sala con estados generados por el motor. Al jugar Bonanza, desapareció de la mano abierta, Acaparamiento quedó bloqueada y el foco pasó a Cerrar. En el siguiente turno, el mismo diálogo volvió a habilitar Acaparamiento. Pasaron las 50 pruebas y la compilación. [Captura](auditoria/cartas-mano-vigente.webp)
- **Pendiente.** Repetir el cambio de turno con dos personas en sala privada y observar si se entiende el aviso de disponibilidad.

### Verificación adicional de privacidad y recuperación

Con un servidor local y dos sesiones independientes de Chromium a 390 px, se cargó una sala de ensayo preparada para comprar Bonanza. El comprador vio la carta y el aviso de que solo podría jugarla en el próximo turno. El invitado recibió únicamente el recuento de cartas del comprador, también en la respuesta HTTP. Tras guardar la carta, reiniciar el servidor y recargar ambos navegadores, Bonanza seguía en la mano privada del comprador. La prueba cubre el flujo con el servidor real y asientos automatizados. Sigue pendiente observarlo con dos personas.

## Ciclo 57 · Pausar el dibujo del mapa 3D fuera de pantalla

- **Situación inicial.** Al bajar hasta el comercio, el mapa 3D seguía dibujándose aunque quedara fuera del área visible.
- **Criterio.** Suspender el ciclo de dibujo mientras el mapa esté fuera de pantalla y reanudarlo al volver. El estado de la partida sigue recibiendo actualizaciones.
- **Evidencia.** En Chromium a 390 px se contaron llamadas de dibujo de WebGL durante 600 ms por posición del navegador. Antes hubo 5652 fuera de pantalla. Después hubo cero en esa posición y 5652 al volver al mapa. La prueba de Three.js verifica la pausa y la reanudación. Pasaron las 50 pruebas y la compilación.
- **Pendiente.** Medir el comportamiento en un teléfono físico. El conteo de Chromium describe el trabajo de dibujo en la prueba, sin medir consumo o autonomía.
