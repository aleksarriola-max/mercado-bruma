# Mercado · La costa de Bruma

Juego web de comercio por turnos para tres o cuatro colonias. Funda puestos, conecta rutas y gana influencia negociando mercancías. Cada compra o venta modifica el precio y los puertos permiten acceder a contratos de embarque.

[Estado del juego, lista de trabajo y Dragón vigía](docs/estado-del-juego.md)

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

**Configurar mesa → Usar reglas de reserva clásica** activa dos dados normales y una reserva de 19 unidades de cada material. La distinción de auditorías se disputa desde la tercera carta de Auditoría jugada. Esta modalidad conserva la isla aleatoria y los objetivos propios de Bruma.

Una vez resuelta la tirada y cualquier intervención del Auditor, la colonia que tiene el turno puede canjear con la reserva y construir. Puede usar el canje para reunir la receta de una obra o usar un puerto recién habilitado para su siguiente canje.

| Tasa | Requisito |
| --- | --- |
| **4:1** | Entrega cuatro unidades iguales y recibe una de otro material disponible. |
| **3:1** | Un puesto o una bolsa propios en un puerto general reduce el coste para cualquier material que entregues. |
| **2:1** | Un puesto o una bolsa propios en un puerto especializado reduce el coste al entregar el material de ese puerto. Hay puertos de madera, grano, fibra, arcilla y metal. |

La pantalla muestra tu mejor tasa para cada material y cuántas unidades quedan. Para comerciar directamente con otra colonia, el jugador activo debe participar en la oferta. Los demás jugadores pueden responder a sus ofertas durante ese turno.

## Cartas de influencia

Comprar una carta cuesta un grano, una fibra y un metal. La carta se revela al comprador con su efecto y cuándo se puede usar. Las demás colonias ven cuántas cartas tienes. Puedes cerrar la revelación y consultar la carta más adelante en **Cartas**.

- **Auditoría** mueve al Auditor y toma al azar un material de un rival elegible en la región.
- **Acaparamiento** recoge de todos los rivales las unidades del material que elijas.
- **Bonanza** da dos unidades, iguales o distintas. En Reserva clásica hacen falta existencias para completar la elección.
- **Infraestructura** permite construir hasta dos tramos gratuitos en ese turno. Para jugarla debe haber al menos una ubicación legal.

Cada colonia puede jugar una carta de acción por turno tras resolver la tirada, a partir de su siguiente turno después de la compra. Las nuevas mesas de Reserva clásica incluyen cartas de prestigio. Cada una suma una influencia privada desde que se compra, incluso si completa los 10 puntos de una partida Normal. Mercado conserva sus objetivos secretos condicionados y las partidas guardadas mantienen las cartas de su mazo.

## Demo de portafolio en GitHub Pages

La demo estática conserva la partida con bots en el navegador. Una primera visita en línea permite guardar la interfaz para jugar sin red. Las salas privadas se ejecutan en el servidor Node.

El workflow `Pruebas y demo` ejecuta las pruebas y publica la demo. En GitHub, activa **Settings → Pages → Build and deployment → GitHub Actions**. Después ejecuta el workflow o sube un cambio a `main`. La URL aparece en el despliegue.

```sh
npm test
node scripts/build-demo.mjs
```

## Diseño

- **Mercado vivo.** Cada orden mueve el precio y los puertos mejoran la cotización. La primera operación de cada mercancía fija su dirección de compra o venta durante esa ronda.
- **Contratos de embarque.** Dos cargas públicas se renuevan por ronda. Las cargas costeras piden cuatro unidades y las insulares, tres. Cada contrato muestra los materiales que faltan y si hace falta habilitar un puerto. Las entregas completadas suman monedas e influencia. Cada colonia puntúa hasta dos entregas.
- **Información privada.** El motor valida las acciones. Las salas devuelven una vista filtrada para cada asiento y el navegador guarda el token de reconexión.
- **Feedback visual.** Los dados anuncian la producción, los tramos se dibujan al construirse y las cotizaciones señalan el cambio. Se respeta la preferencia de movimiento reducido.

## Contratos con ruta

En cada ronda par aparece un contrato que conecta una región con un puerto general específico. El mapa anuncia los dos puntos una ronda antes. **O** marca la región de origen y **P** el puerto de destino.

Necesitas un puesto o una bolsa junto al origen, otro en el puerto marcado y una cadena continua de tramos propios entre ambos. Un puesto rival corta el paso. El encargo pide cuatro mercancías y paga 4 monedas y 1 de influencia. El contrato se renueva al cambiar de ronda como los demás.

## Alcance actual

Las salas multijugador guardan las jugadas y los asientos en el servidor. La mesa local conserva la partida en el navegador. Quedan pendientes las repeticiones y una prueba de cuatro personas con medición de duración. Las pruebas automatizadas cubren partidas completas con bots, restauración local, embarques, recursos de instalación y disparadores de animación. El siguiente paso de diseño está en [la revisión de producto](ROADMAP.md).


### Rivales

Al iniciar una partida, el selector **Dificultad de rivales** ofrece Tranquila, Normal y Experta. La mesa asigna una combinación de rivales con prioridades distintas de comercio, expansión, cartas, embarque y adaptación a la clasificación. En Experta valoran también la diversidad de producción y el efecto del Auditor sobre quienes van en cabeza.

Si un rival propone un intercambio durante su turno, puedes aceptarlo, rechazarlo o enviar una contraoferta. Tiene un plazo de 15 segundos para esperar tu respuesta. Después sigue jugando.

### Tablero 3D

El mapa usa Three.js r183 con geometría generada a partir del tablero de cada partida. Arrastra el océano para orbitar o usa los controles de cámara. Puedes volver al mapa ilustrado con el selector del tablero. Si el navegador no puede abrir WebGL, se muestra el mapa ilustrado. Las animaciones respetan la preferencia de movimiento reducido. La licencia MIT de Three.js está incluida en `vendor/LICENSE`.

### Archipiélago y bolsas especializadas

Las nuevas partidas de Mercado incluyen dos islas sin explorar. La receta **Nave** cuesta 2 de madera y 1 de fibra. Para abrir una ruta necesitas un puesto o una bolsa en el puerto de salida. Al explorar, la isla revela su material y dado, y puedes construir un puesto propio en el desembarcadero. Los contratos de la isla aparecen a partir de la tercera ronda si ya fue explorada.

Al mejorar a bolsa, elige una especialización. Agrícola e Industrial aumentan la producción de materiales concretos. Comercial mejora los precios de compra y venta. Portuaria paga una moneda adicional por embarque si tienes una bolsa especializada en un puerto. Financiera paga una moneda por ronda. Las ventajas Comercial, Portuaria y Financiera no se acumulan.

Al empezar una ronda, la cosecha anterior y los nuevos pedidos pueden mover los precios. El boletín del mercado indica qué materiales cambiaron. Reserva clásica y las partidas guardadas anteriores mantienen su configuración.

### Duración, temporadas y guardado

La partida **Rápida** se gana con 7 puntos de influencia, **Normal** con 10 y **Avanzada** con 13. En Mercado, cada tres rondas llega un evento que se anuncia una ronda antes. Reserva clásica conserva la producción y el intercambio de su modalidad.

Antes de iniciar una mesa puedes elegir tu avatar y color. Si dos personas eligen el mismo color en una sala, la mesa asigna colores distintos. El menú Sonido activa la música y los efectos por separado. Ambos empiezan desactivados.

**Guardar y salir** te devuelve al menú en una partida local. Usa **Continuar partida** para volver al mismo turno. Las partidas terminadas quedan en **Historial**, con estadísticas al cierre y seis logros. El historial, las preferencias y el guardado individual se almacenan en el navegador que estás usando.

### Salas privadas y reconexión

Ejecuta `npm start` con Node.js 22 o posterior. Abre el servidor en el navegador, crea una sala y comparte **Copiar enlace** con quienes pueden acceder a ese servidor. En una red local, abre primero la aplicación con la dirección del servidor en esa red para que la invitación también sea accesible desde otros dispositivos.

El navegador guarda el asiento. Si se corta la conexión, espera a que termine la reconexión. Si pulsaste **Salir**, el menú ofrece **Volver a la sala** desde el mismo navegador. Las salas sin participantes conectados se detienen y tienen siete días de inactividad antes de caducar. El servidor guarda las jugadas y las claves de asiento en `data/`, que no se sube a GitHub. Configura `MERCADO_DATA_DIR` en un disco persistente si alojas el servidor. Usa un solo proceso de Mercado por directorio de datos.

GitHub Pages ofrece la versión instalable para partidas locales contra bots. Para partidas privadas, usa el servidor de este repositorio.


### Copias de seguridad de las salas

Detén el proceso de Node antes de copiar el directorio definido en `MERCADO_DATA_DIR` para obtener una copia coherente de todas las salas. Para restaurarla, usa otro directorio, conserva los permisos de acceso y arranca un solo proceso apuntando a esa copia. Los archivos contienen claves de asiento. Guárdalos en almacenamiento privado, fuera del repositorio y del sitio público.

Si un archivo de sala contiene JSON ilegible o metadatos inválidos, el servidor registra su nombre y conserva el archivo sin cargarlo. Las demás salas arrancan con normalidad. Puedes recuperar esa sala desde una copia válida con el proceso detenido. La caducidad de siete días se sigue aplicando al restaurar salas válidas.
