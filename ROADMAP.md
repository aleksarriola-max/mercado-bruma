# Revisión de producto

La pregunta que hace propio a Mercado es cuándo conviene construir, liquidar inventario o comprometer una carga. Los precios ya se mueven y los contratos dan un uso visible a la red de puertos. La carrera de construcción y las tiradas todavía ocupan gran parte de cada turno.

1. **Rutas con destino.** El contrato actual comprueba acceso a un puerto. La siguiente versión puede exigir una conexión entre dos puntos o una salida por un puerto específico. Esto convierte la ruta en infraestructura económica. Probar primero en tres mesas con contratos y tres sin ellos. Registrar en cuántas partidas la carga cambia la ruta que habría construido cada persona.
2. **Precios que se puedan anticipar.** Introducir un pronóstico público de demanda para el siguiente ciclo, por ejemplo un convoy que compre metal. Un pronóstico junto a la cotización permite planear inventario y negociar antes de la subida. Medir si los jugadores saben explicar la razón de su compra o venta.
3. **Un final en el que el mercado importe.** Comparar victorias de construcción, comercio y estrategia mixta. El volumen de mercado premia operar mucho. Probar un premio por valor de contratos o variedad de puertos y observar si se disputan los objetivos hasta el cierre.
4. **Estabilidad y ritmo.** Probar una mesa humana desde invitación hasta victoria, incluyendo una desconexión. Medir tiempo de entrada, duración total y segundos por oferta. Priorizar un objetivo de 45 minutos y una oferta típica de menos de 10 segundos.
5. **Profundidad después de validar las entregas.** Probar un préstamo simple con vencimiento público. Añadir ventas en corto o desgaste del terreno en experimentos independientes una vez que la mesa base tenga decisiones claras y un ritmo estable.

## Prueba de ritmo para Reserva clásica

Con las mismas 40 semillas de cuatro bots, la proporción de turnos que cerraron sin acciones de construcción, comercio ni cartas bajó del 41,4 % al 37,9 %. La mediana de duración pasó de 91 a 94 turnos. Los bots diversifican la producción al fundar puestos y buscan intercambios que permitan completar una receta en ese turno. Los 40 juegos de Mercado reprodujeron su referencia del 8,8 %. Queda pendiente medir el ritmo con personas.

## Validación de la versión 1.0

Se repitieron 40 semillas por modalidad con cuatro rivales en cada mesa. Un turno cuenta como inactivo si la fase de construcción termina sin comprar, vender, intercambiar, construir, embarcar ni jugar cartas.

| Modalidad | Referencia inicial | Candidata 1 | Versión 1.0 | Mediana de turnos en 1.0 |
| --- | ---: | ---: | ---: | ---: |
| Mercado | 8,8 % | 14,6 % | 9,8 % | 44 |
| Reserva clásica | 41,4 % | 40,6 % | 34,1 % | 91 |

Los rivales priorizan puestos y bolsas productivas antes de invertir en tramos que aportan poco. En Reserva clásica pueden intercambiar excedentes entre sí cuando a ambos les convienen los materiales. En otras 48 partidas de Mercado ganaron los cinco perfiles. Hubo 15 exportaciones insulares y nueve ganadores abrieron alguna ruta marítima.

La revisión del flujo completo incluyó una partida rápida desde la primera colocación hasta el cierre en la ronda 25, con estadísticas e historial tras recargar. También se verificaron la compra de faltantes, la cancelación y el gasto final con un ancho de 390 px y con teclado. Una prueba de sala cubre una partida hasta la victoria y la recuperación después de reiniciar el servidor. La prueba de escritorio con dos navegadores verificó la invitación y la reconexión. El juego con personas ajenas al desarrollo queda como seguimiento de equilibrio.
