# Animales (modelos de Meshy)

Los animales del mundo, hechos por el autor con Meshy (2026-12-09). Los coloca
`src/sistemas/mundo/mundo.ts`, con las medidas de `src/arte/sueltos.ts` (`SUELTOS`).

| Archivo | Qué es | Dónde sale | Animación |
| --- | --- | --- | --- |
| `cabra.glb` | Cabra majorera | En las casillas `A` (Fuerteventura y Tenerife) | `fawn_idle01`, comiendo, desfasada en cada una |
| `gallotia.glb` | Lagarto canario (gallotia) | Encima de uno de cada 9 muros de piedra seca y al pie de uno de cada 29 riscos sin plantas | Ninguna: Meshy no anima lagartos |
| `camello.glb` | Dromedario con su manta | En las casillas `$`: dos en el mirador de las Montañas del Fuego (Lanzarote) | `fox_mon_xiaohuli_01_xiuwen`, comiendo; del GLB «girando izquierda», que las trae todas |
| `buey.glb` | Buey de la romería, con el yugo de flores | Dos en cada yunta (`y`) de Tegueste, delante de su carreta | Ninguna: su postura de reposo, de pie y con las cuatro patas rectas (más rectas que en cualquier fotograma de `cattle_Fwalk`, el paso, que es lo único que trae; medido el 2026-12-11) |

- **Aligerados** con `herramientas/aligerar-glb.py`: solo la textura de color, a 1K.
- La cabra trae también `cat_walk`, `cattle_Fwalk` y `dog_walk`, sin usar: las cabras están quietas.
- Vienen centrados en su caja: el juego los sube para que pisen el suelo.
