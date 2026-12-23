# Personas (modelos de Meshy)

Los personajes del juego, hechos por el autor con Meshy a partir de un dibujo (2026-11-11).
Cada amigo tendrá el suyo: por eso no hace falta personalizar al protagonista. Cada modelo va con
su imagen 2D al lado, con el mismo nombre en `.webp`.

| Archivo | Quién | Esqueleto y animaciones |
| --- | --- | --- |
| `dani.glb` | El jugador (el autor) | Sí: `Running`, `Walking` y `Acariciar_perro` (2026-12-09: se arrodilla y ofrece la mano; para la escena de la inicial) |
| `hector.glb`, `jorge.glb`, `aaron.glb` | Los otros tres amigos, jugables (2026-12-09) | Sí: `Running`, `Walking` y `Acariciar_perro` |
| `tendero.glb`, `enfermera.glb`, `marinero.glb` | Todos los «tendero-…», «enfermera-…» y «marinero-…» | Sí: `Walking` (parados, su fotograma 0) |
| `estudiante.glb`, `excursionista.glb` | Los entrenadores de ese oficio | Sí: `Walking` |
| `banista.glb`, `pastor.glb` (el nuevo, también cabreros, ganaderos y el sabinero), `surfista.glb` | Los entrenadores de ese oficio | No (andando salían mal): respiran |
| `sabio.glb` (de `Pastor quieto.glb`) | Don Tanausú, también antes de saber quién es (2026-12-22) | No: respira |
| `policia.glb` | Algunos guardas y entrenadores del campo (2026-12-21) | No: respira |
| `lider-roca.glb`, `lider-aire.glb` | Líderes de Roca y Aire | Sí: `Walking` |
| `lider-electrico.glb` | Líder Eléctrico | Sí: espera hablando por el móvil (`Phone_Conversation`) |
| `lider-agua.glb` | Líder de Agua (también en Las Cañadas) | Sí: espera mirando al horizonte |
| `lider-lucha.glb` | Líder de Lucha | Sí: espera haciendo flexiones (`push_up`) |
| `bailarin.glb`, `bailarina.glb`, `pito.glb`, `tambor.glb` | La Bajada de El Hierro (2026-12-21): bailarines en parejas, delante; detrás, el pito y el tambor | No: respiran |
| `romero.glb`, `romera.glb` | Romeros (El Hierro) y la romería de Tegueste | No: respiran |
| `puestero.glb`, `cocinero.glb`, `trabajador.glb`, `electricista.glb`, `marino.glb`, `paisana.glb` | Bodegueros y guachinchero, el camarero, obreros y operarios, aprendices del gimnasio Eléctrico, pescadores, y las mujeres del campo y la mar | No: respiran |
| `pescador.glb` | Entrenador que pesca en Famara | No: respira por código |
| `informatico.glb` | El informático del museo | No: respira por código |

- **Quién lleva cada uno:** `PERSONA_DE` (por id) y los oficios (por el principio del id), en
  `src/arte/personas.ts`. Todos los personajes tienen una (2026-12-22); siluetas, quemados y uniformes, con su material teñido.
- **Los que no llevan esqueleto** salen de Meshy con los brazos en cruz: `python3 -I herramientas/bajar-brazos.py` se los baja, una vez
  (2026-12-23). `tests/personas-meshy.test.ts` no deja entrar a nadie con los brazos abiertos.
- **Las animaciones que sobran** se quitan al aligerar (`--clips=Running,Walking,Acariciar_perro`).
- **Aligerados** con `herramientas/aligerar-glb.py`: solo la textura de color, a 1K. Pasan de
  unos 7 MB a entre 0,5 y 1,3 MB. Los originales siguen en el historial de git.
- **De Meshy:** unos 15.000 triángulos en los personajes que se manejan y unos 8.000 a 11.000 en
  los que solo están.
- **Parado:** Dani no trae una animación de parado (el `Dani quieto.glb` de `conceptos/personajes/` no tiene esqueleto). Mientras tanto se usa el fotograma 0 de su
  andar, que tiene los pies juntos. Si se exporta con `Idle` en el mismo GLB, se cambia en
  `src/arte/personas.ts`.
- **Correr:** el jugador va a paso de carrera. `Running` se acelera para que los pies no patinen.
