# Mercado visual alrededor del tablero

Comparación en Chromium a 1440 y 390 px. Las dos versiones reproducen la misma mesa local, con el tablero 3D, una carta en mano, recursos para construir y contratos costeros. La versión base corresponde a `4e05556`.

| Vista | Antes | Después |
| --- | --- | --- |
| Mesa · 1440 px | [Captura](antes-desktop.webp) | [Captura](despues-desktop.webp) |
| Mesa · 390 px | [Captura](antes-390.webp) | [Captura](despues-390.webp) |
| Cartas · 1440 px | [Captura](antes-desktop-cartas.webp) | [Captura](despues-desktop-cartas.webp) |
| Cartas · 390 px | [Captura](antes-390-cartas.webp) | [Captura](despues-390-cartas.webp) |
| Confirmación de ruta · 1440 px | [Captura](antes-desktop-obra.webp) | [Captura](despues-desktop-obra.webp) |
| Confirmación de ruta · 390 px | [Captura](antes-390-obra.webp) | [Captura](despues-390-obra.webp) |

- Construcción. Las cinco opciones muestran una miniatura original, el coste y la disponibilidad. La confirmación reutiliza la miniatura de la obra elegida.
- Cartas. Cada carta de la mano lleva el recorte de su ilustración y conserva su texto de disponibilidad.
- Almacén y jugadores. El almacén muestra su título en móvil y alinea los recuentos. Los asientos señalan el turno con texto y distinguen los colores mediante un borde y un medallón.
- Mercado y contratos. Los encabezados, los movimientos de precio, los requisitos y los paneles de registro comparten el tratamiento visual de un libro de cuentas portuario.
- Blender 5.3.1. [Atlas integrado](../../art/renders-overnight/miniaturas.webp) y [script de render](../../art/renders-overnight/miniaturas.py). Desde la raíz se puede regenerar con `blender -b --python art/renders-overnight/miniaturas.py`.

- Unreal Engine 5.9. [Referencia de iluminación y materiales del almacén](../../art/renders-overnight/unreal-almacen.png) y [script del editor](../../art/renders-overnight/unreal-almacen.py). El render es material de revisión fuera del paquete web.

Pasaron las 35 pruebas de `npm test` y se generó la demo con `node scripts/build-demo.mjs`. En Chromium se comprobó la ausencia de desbordamiento horizontal y de errores de navegador, la apertura de cartas y la selección y cancelación de una ruta en ambos anchos.

## Segunda pasada del PR 51

La columna lateral empieza por Construcción. Los botones disponibles destacan junto a las miniaturas de Blender, la mano muestra ilustraciones más grandes y la influencia de cada jugador se distingue del resto de su ficha. El almacén refuerza la separación de mercancías.

La guía de puertos muestra las ventajas de los puertos visibles de cada modalidad. Contratos separa la próxima ruta, los requisitos y las entregas. Su cabecera usa un [WebP de 9 KB](../../art/renders-overnight/embarque.webp) derivado del [render de Unreal](../../art/renders-overnight/unreal-almacen.png).

| Vista | PR 51 antes de la revisión | Segunda pasada |
| --- | --- | --- |
| Mesa · 1440 px | [Antes](despues-desktop.webp) | [Después](revision-desktop.webp) |
| Mesa · 390 px | [Antes](despues-390.webp) | [Después](revision-390.webp) |
| Cartas · 1440 px | [Antes](despues-desktop-cartas.webp) | [Después](revision-desktop-cartas.webp) |
| Cartas · 390 px | [Antes](despues-390-cartas.webp) | [Después](revision-390-cartas.webp) |
| Confirmación de obra · 1440 px | [Antes](despues-desktop-obra.webp) | [Después](revision-desktop-obra.webp) |
| Confirmación de obra · 390 px | [Antes](despues-390-obra.webp) | [Después](revision-390-obra.webp) |
| Guía nueva de puertos | | [1440 px](revision-desktop-puertos.webp) · [390 px](revision-390-puertos.webp) |
