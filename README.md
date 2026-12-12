# Mercado · La costa de Bruma

Juego web de comercio por turnos para tres o cuatro colonias. Funda puestos, conecta rutas y gana influencia negociando mercancías. Cada compra o venta modifica el precio y los puertos permiten acceder a contratos de embarque.

## Jugar

Requiere Node.js 22 o posterior. No hay dependencias que instalar.

```sh
npm start
```

Abre [http://localhost:4173](http://localhost:4173). Puedes jugar con bots o abrir una sala privada. La opción **Configurar mesa** permite elegir plazas y reglas. Una partida con bots guardada en el navegador está disponible en [la mesa local](http://localhost:4173/?local=1).

Desde un navegador compatible puedes instalar Mercado como aplicación web. La instalación desde internet requiere HTTPS. Los navegadores compatibles también permiten instalar desde localhost.

Para jugar en la misma red, abre la dirección de red del equipo anfitrión con el puerto 4173 y comparte el enlace de sala desde esa dirección. Para redes distintas, ejecuta el servidor en un alojamiento Node accesible por todos. La variable `PORT` cambia el puerto.

## Construcción y reserva clásica

Las recetas se comparten entre ambas modalidades. Una ruta cuesta madera y arcilla. Un puesto cuesta madera, arcilla, fibra y grano. Mejorar un puesto a bolsa cuesta 2 de grano y 3 de metal. Una carta cuesta grano, fibra y metal. La colocación inicial es gratuita. Los materiales se descuentan al construir en una ubicación válida o al confirmar la compra de una carta.

**Configurar mesa → Usar reglas de reserva clásica** activa dos dados normales, una reserva de 19 unidades por material y canjes de cuatro iguales por uno, tres desde un puerto general o dos desde un puerto del material. La distinción de auditorías se disputa desde la tercera carta de Auditoría jugada. Esta modalidad conserva la isla aleatoria y los objetivos propios de Bruma.

## Demo de portafolio en GitHub Pages

La demo estática conserva la partida con bots en el navegador. Una primera visita en línea permite guardar la interfaz para jugar sin red. Las salas privadas se ejecutan en el servidor Node.

El workflow `Pruebas y demo` ejecuta las pruebas y publica la demo. En GitHub, activa **Settings → Pages → Build and deployment → GitHub Actions**. Después ejecuta el workflow o sube un cambio a `main`. La URL aparece en el despliegue.

```sh
npm test
node scripts/build-demo.mjs
```

## Diseño

- **Mercado vivo.** Cada orden mueve el precio y los puertos mejoran la cotización. La primera operación de cada mercancía fija su dirección de compra o venta durante esa ronda.
- **Contratos de embarque.** Dos cargas públicas se renuevan por ronda. Un puerto habilitado, cuatro unidades y una entrega disputada se convierten en monedas e influencia. Cada colonia puntúa hasta dos entregas.
- **Información privada.** El motor valida las acciones. Las salas devuelven una vista filtrada para cada asiento y el navegador guarda el token de reconexión.
- **Feedback visual.** Los dados anuncian la producción, los tramos se dibujan al construirse y las cotizaciones señalan el cambio. Se respeta la preferencia de movimiento reducido.

## Alcance actual

Las salas multijugador viven en memoria del servidor. La mesa local conserva la partida en el navegador. Quedan pendientes persistencia de salas, repeticiones y una prueba de cuatro personas con medición de duración. Las pruebas automatizadas cubren partidas completas con bots, restauración local, embarques, recursos de instalación y disparadores de animación. El siguiente paso de diseño está en [la revisión de producto](ROADMAP.md).
