# Leo y Lumi — producción automática

Una tarea programada despierta esta sesión cada 3 días. Cada vez se producen los **3 episodios siguientes**, se suben a vidIQ como borradores y se le piden al dueño del canal en un solo mensaje. Él contesta «sí» y quedan programados.

La aprobación no se puede saltar: vidIQ solo publica borradores que la persona vio y aprobó. Nunca llames a `vidiq_social_post_publish` sin ese «sí» dado en la conversación después de mostrarle los borradores.

## Fin de la serie: 20 episodios
- La serie termina en el **episodio 20** (27 de diciembre de 2026). Sigue el «PLAN DE TEMPORADA» al final de `biblia.md`.
- El lote del 19 y el 20 lleva **solo 2 episodios**. En el 20, `next` es «Fin de la primera temporada» y `ask` es «¡Gracias por acompañarnos! Mira al cielo esta noche.».
- Si `estado.json` ya tiene el episodio 20, **no produzcas nada**. Desactiva la tarea programada con `update_trigger` (`trig_01LxFadz8TjpCLFHQybwhFiw`, `enabled: false`) y avísale al usuario que la temporada terminó. El siguiente proyecto será otra serie, inspirada en el espíritu de *El principito*: no adapta el libro, por derechos de autor y marca; ver la conversación.

## Siguiente serie: biblia para el lote final (aprobado por el usuario)
En el lote del 19 y el 20, después de crear los borradores, escribe `serie2/biblia.md` con la biblia de la serie nueva y preséntasela al usuario en el mismo mensaje.
- **Inspirada en el espíritu de *El principito*, pero 100 % original.** Un pequeño viajero va de planeta en planeta; en cada uno hay un habitante peculiar y una lección sobre la amistad o «lo que de verdad importa».
- **Prohibido:** el nombre «Principito»; el niño de pelo dorado con bufanda; la rosa, el zorro, el aviador, la serpiente, el baobab y el asteroide B 612; el rey, el vanidoso, el bebedor, el hombre de negocios, el farolero y el geógrafo; cualquier frase o ilustración del libro. Tiene derechos de autor en México y EE. UU. y su nombre es marca registrada.
- **Conexión:** empieza en el cielo donde quedó Lumi al final del capítulo 20. Lumi puede aparecer como guía o en cameos.
- **Incluye:**
  - 3 propuestas de nombre;
  - personajes con su diseño descrito;
  - 10 planetas, cada uno con su habitante y su lección;
  - el formato (Shorts de unos 55 s, mismo motor);
  - qué hay que agregar al motor (planetas pequeños, el viaje entre ellos);
  - el guion del episodio 1.
- No produzcas episodios de la serie nueva hasta que el usuario apruebe la biblia.
- En ese mismo mensaje propón **3 nombres para el canal completo** que sirvan para las dos series (tema de cielo y estrellas) y un usuario limpio para cada uno, en lugar de @leoylumi-j5g. Explica que el cambio lo hace él en YouTube Studio → Personalización → Información básica, y que también puede dejar «Leo y Lumi».

## Antes de empezar
1. El código vive en `quiensoy23/-ai-toolkit-lab`, rama `ccr-27df4ec4-tmts9n`, carpeta `leo-y-lumi/`. Si la máquina es nueva, clónala o haz `git pull` y trabaja en una copia, p. ej. `/home/user/canal` (`cp -r leo-y-lumi/* leo-y-lumi/.gitignore /home/user/canal/`).
2. Lee `estado.json`. El siguiente número es el último `n` + 1. Las fechas son los 3 días que siguen a la última `fecha`.
3. **Si la última fecha programada está a más de 6 días de hoy, no produzcas nada:** solo informa del estado y termina.
4. Revisa con `vidiq_user_videos` (canal `UCpQs3mnbl-Urzyv76nSKe9g`) que los episodios anteriores salieron. Anota las vistas del último publicado para el informe.
5. El plan gratis de vidIQ permite **3 subidas a YouTube al día**; el contador se reinicia a medianoche del Pacífico (2:00 am CDMX). Por eso los lotes son de 3.

> **Créditos de vidIQ:** el 11 de diciembre se acabaron los créditos del plan gratis. `vidiq_user_videos` cuesta 5; subir, crear borradores y publicar cuestan 0. Si no hay créditos, no revises vistas: dilo en el mensaje y sigue con el lote.

## Producir cada episodio
1. **Guion.** Agrega una tabla `# GUION N — «Título» (≈52 s)` a `biblia.md`, siguiendo las reglas de la biblia:
   - gancho en el primer segundo, problema, intento gracioso, remate tierno o chistoso, tarjeta final de unos 5 s;
   - líneas de 8 palabras o menos; Lumi solo dice «¡Pip!» y el subtítulo traduce entre paréntesis;
   - **para niños**: nada de violencia, miedo real, marcas, comida chatarra como premio ni retos peligrosos;
   - **no repitas** chistes ni premisas de guiones anteriores. YouTube no monetiza contenido repetitivo: varía situaciones, sonidos, efectos y ángulos de cámara, y cada tanto suma un elemento nuevo al mundo (clima, un objeto, una estación del año, un vecino que solo se oye).
   - El `next` de la tarjeta final anuncia el siguiente episodio del lote. El del último lo inventas tú; el siguiente lote debe cumplirlo.
2. **Animación.** Escribe `epN.html` copiando la estructura de `ep4.html` a `ep6.html`: constantes, `lumiPos`, pistas `PZ`/`EX`/`LEX`, y un `var EP_={...}` con `scene(t)` y `score(K)`, terminando en `boot(EP_)`.
   - Lo que el motor ya tiene está en la «Referencia del motor» de abajo.
   - Si algo nuevo se usará en más de un episodio, agrégalo a `engine.js` sin romper los anteriores.
3. **Revisión.** Corre `node herramientas/hoja.js /ruta/absoluta/epN.html /tmp/.../hoja.png t1 t2 ...` con unos 24 tiempos y mira la imagen. Corrige:
   - textos encimados;
   - subtítulos encima de los personajes (usa `subY`);
   - personajes fuera de cuadro sin querer;
   - momentos clave tapados.
   Repite hasta que se vea bien.
4. **Exportar:** `node exportar.js epN.html`. Tiene que decir «errores JS: ninguno».
5. **Acabado:** `bash acabado.sh epN SEG`, donde SEG es el segundo para la miniatura, el momento más llamativo. Comprueba el volumen con `ffmpeg -i final/epN.mp4 -af ebur128 -f null -`; debe quedar entre −13 y −15,5 LUFS.

## Subir y pedir aprobación
1. Sube con `vidiq_video_upload` y `localFile`. Ejecuta el comando que te devuelve y vuelve a llamar con `uploadId` hasta que diga `ready`.
2. Crea **un borrador por episodio** con `vidiq_social_post_draft_create`:
   - destino YOUTUBE, cuenta `UCpQs3mnbl-Urzyv76nSKe9g`;
   - `privacyStatus` «public», `publishAt` `AAAA-MM-DDT18:00:00-06:00`;
   - `categoryId` 1 y los `tags` de `estado.json`;
   - título de menos de 70 caracteres, terminado en ` | Leo y Lumi #N`;
   - descripción de 2 frases, luego «Leo y Lumi: un episodio nuevo cada día. Animación original para toda la familia.», luego la despedida de la tarjeta final y 5 hashtags (#LeoYLumi #Shorts …);
   - **sin** pedir comentarios: el canal es «para niños» y YouTube los desactiva.
3. Guarda el código: copia los `epN.html`, `biblia.md`, `engine.js` (si cambió) y las miniaturas a `leo-y-lumi/`. Agrega a `estado.json` los nuevos episodios con `postId`, `revision` y `estado: "borrador"`. Haz commit y push a la rama.
4. Actualiza la página de entrega (`pagina_entrega` en `estado.json`) si tienes las herramientas de artefactos: suma las tarjetas, guiones y ficha. Si no las tienes, sáltalo.
5. Escribe **un solo mensaje** en español, tuteando y diciéndole «brother». Incluye:
   - cómo va el canal: vistas del último episodio publicado;
   - una tabla con número, fecha (6 pm CDMX), título y una línea de qué pasa en cada episodio;
   - las 3 descripciones;
   - y que conteste **«sí»** para programarlos.
6. Cuando conteste «sí», publica cada borrador con `vidiq_social_post_publish` (`postId` + `revision`). Revisa con `vidiq_social_post_status` hasta `completed`. Pon `estado: "programado"` y el `videoId` en `estado.json`, y haz push.

Si algo falla (un error de render, el límite de vidIQ, que se desconecte el canal), dilo con claridad en el mensaje, deja hecho todo lo que sí se pudo y no inventes resultados.

## Referencia del motor (`engine.js`)
- **Lienzo** de 1080×1920. Piso de la azotea en `GY=1380`. Coordenadas de mundo.
  - `CAM={x,y,z,sx,sy}` con `keys(t,[[t,x,y,z],...])` para mover la cámara.
  - Planos que funcionan: personajes a cuerpo entero `(560,1150,1.45)`; cielo con Leo abajo `(540,600,1.1)` usando `subY` 1180; plano medio con cielo `(560,1000,1.2)`.
- **Dibujo, en este orden:**
  1. `drawSky(t,{stars,mw,moon,mpos})`, luego `setCam(CAM)`;
  2. `drawCity(t,lit)` y `drawRoof(t,{lights,antenna})`;
  3. los personajes;
  4. `screenSpace()`, `darkness(sx,sy,r,a)` y textos.
  - En escenas oscuras, `skyBehind` deja ver las estrellas.
- **Leo:** `drawLeo(x,GY,pose,{s:1.6,face,expr,look:[dx,dy],mouth:mouthOf('LEO',t),closed,blush,tilt,cap,shades,wind,noScarf},t)`. `noScarf` le quita la bufanda (ep 9).
  - Las poses se mezclan con `poseTrack(t,[[t,'nombre'],...],fase)`: idle, walk, run, jump, sit, sitUp, kneel, give, hold, startle, blown, wave, pray, press, sitPray, scared, shield, point, cool, stretch, sleep, umbrella, think, ready, boo.
  - Expresiones: happy, joy, laugh, sad, worried, surprised, shock, determined, curious, squint, yawn, sleepy, neutral.
  - `leoPts(...).hand` da la posición de la mano.
- **Lumi:** `drawLumi(x,y,{s:1.5,pow,glowMul,expr,look,mouth,rot,sq,sweat,shades,helmet,helmetRot,tint:[r,g,b],tintK},t)`.
  - Con `pow` menor a 0.55 parpadea y se ve gris; con más de 1.4 suma rayos, con `rays()`.
  - Expresiones: happy, surprised, closed, laugh, wink, dizzy, strain, sneeze, sad, worried, determined, neutral.
  - `trail(pts,s,a)` dibuja la estela.
- **Michi:** `drawCat(x,y,{s:1.25,face:-1,curl,paw:0..1,snow:0..1},t)` (`face:1` mira a la izquierda; `paw` estira la patita; `snow` le pone gorro de nieve) y `catEyes(...)`. Episodios con utilería propia: pastel (ep 7), luna grande, nube y cubeta con reflejo (ep 8), nieve que cae y se acumula, bolas y muñeco de nieve (ep 9). Su lugar es el tanque de agua, en `(895,GY-330)`.
- **Cielo:** constelaciones con `makeConst` / `drawConst`. `skyW([x,y])` convierte a la capa del cielo (parallax de 30 %).
- **Texto:**
  - `lines:[[t,'LEO'|'LUMI'|'MICHI'|'VEC'|'VECA','texto',{d,n,sub}]]` crea los subtítulos y las voces de jerigonza;
  - `fxText(txt,x,y,t,t0,dur,{size,col,rot})` para onomatopeyas;
  - `bubble(...)` para los globos de los vecinos.
  - Campos de `EP_`: `num,title,END,endAt,poster,next,ask,lines,subY,scene,score`.
- **Sonido:** en `score(K)` usa `K.add(t,dur,(w,d)=>...)`, `K.groove(t0,t1,bpm,acordes,{kick,clap,hat,uke,bass,drums})`, `K.pads(t0,paso,acordes,g)`, `K.jingle(t,g)` (al inicio y en `endAt`).
  - Instrumentos `I.*`: pad, bell, pluck, uke, bass, kick, snare, hat, clap, tom, trem.
  - Efectos `S.*`: whistle, boom, thud, pop, sparkle, down, whoosh, step, click, inhale, sneeze, bark, meow, purr, powerDown, powerUp, buzz, zip, boing, slideUp, slideDown, yawn, snore, chatter, tada, heart, shimmer, twinkle, crickets, swell, night, hic, thunder, rain, tsss, fump, splash, meteor, tick, drip, scream.
- Un episodio pesa unas 100 líneas. El render tarda unos 2 minutos y el acabado unos 30 s.
