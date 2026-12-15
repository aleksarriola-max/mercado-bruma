# Producción y presentación de Mercado

La tirada confirmada por el motor alimenta la bandeja de dados. Después se resaltan las regiones que distribuyeron material. El aviso y las fichas animadas se calculan con el cambio real en el almacén del asiento. El sonido depende de la preferencia del jugador. En 3D, las regiones agrupadas y centradas reciben un acercamiento breve. El control manual cancela el acercamiento y el movimiento reducido lo omite.

La carta conserva su identidad privada y tiene un destello en la ilustración. Un embarque activa un carguero con cajas que sale del puerto sin desplazar a los barcos de fondo. Los cruces conservan su lista accesible y admiten confirmación desde el tablero ilustrado o en 3D.

## Comprobaciones

- Chromium a 390 y 1440 px. La bandeja mostró las dos caras del motor y el aviso de producción coincidió con el almacén en Mercado y Reserva clásica.
- En la prueba de cámara, la posición proyectada de un marcador cambió durante el acercamiento a ambos anchos. Con movimiento reducido, permaneció en una sola posición. Las capturas muestran el estado estable tras la tirada, no miden fotogramas por segundo.
- Sala de prueba con dos asientos. Ambos vieron la misma tirada y región productiva. El aviso personal apareció solo para el asiento que recibió material.
- Pasaron 35 pruebas y se generó la demo estática. Chromium arrancó una partida contra bots desde GitHub Pages sin credenciales.

| Móvil | Escritorio | Móvil con movimiento reducido |
| --- | --- | --- |
| [Captura](movil.webp) | [Captura](escritorio.webp) | [Captura](movimiento-reducido.webp) |

## Elección de herramientas

Se reutilizaron Three.js, CSS, Web Animations y Web Audio. Three.js se distribuye con su [licencia MIT](../../vendor/LICENSE). La carta y el carguero usan ilustración y geometría del proyecto. Esta entrega no añadió modelos, texturas ni sprites de terceros.

- **Rapier.** La tirada programada permitió comprobar el resultado final en ambas modalidades y tamaños. Queda como candidato para comparar el contacto de los dados con la bandeja en una prueba futura.
- **GSAP y Rive.** Se revisó su encaje para secuencias de cámara y animaciones interactivas. La secuencia publicada aprovecha el ciclo de render y las transiciones existentes. Se comprobó el encuadre y el comportamiento con movimiento reducido con esa implementación.
- **Blender y Poly Haven.** Son opciones para futuros modelos y materiales. La geometría del barco se construyó con las piezas que ya usa el tablero. Poly Haven publica recursos con [licencia CC0](https://polyhaven.com/license).
- **SpriteCook.** Genera sprites 2D. La prueba de esta entrega se centró en un barco 3D del propio tablero. Queda como candidato para un personaje o un retrato animado. No se hizo una comparación ejecutable de las herramientas externas.

## Acceso público y salas

[GitHub Pages](https://aleksarriola-max.github.io/mercado-bruma/) sirve partidas contra bots. Las salas requieren ejecutar `npm start` en un servicio Node.js con HTTPS y asignar `MERCADO_DATA_DIR` a un volumen persistente para recuperar las partidas al reiniciar. Render y Railway ofrecen volúmenes. Aprovisionar un servicio público queda pendiente de contar con una cuenta de alojamiento autorizada y confirmar su coste. [Discos de Render](https://render.com/docs/disks) · [Volúmenes de Railway](https://docs.railway.com/guides/volumes)
