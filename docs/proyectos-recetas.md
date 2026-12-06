# Proyectos: qué materiales lleva cada modelo

Documento para revisar **antes de programar**. Sale de las fórmulas del Excel `Vidrieria-Alpamayo-1.xlsm` (hoja oculta **DATA - SERIES**), corregidas donde el Excel tiene errores. Cada corrección o duda está marcada con **⚠️**: hay que confirmarla.

Parte 1: **ventanas** (corredizas, proyectantes y practicables). Ventana sistema, mamparas y puertas van en la parte 2.

## Estado: qué ya está programado (5 dic 2026)

Las recetas ya salen de los **planos del proveedor** (PDF *Plano-Alpamayo*), no del Excel. Cada serie muestra solo los tipos que tienen receta.

| Serie | Qué se cotiza | Hojas | Sección |
| --- | --- | --- | --- |
| Serie 20 | Ventana corrediza | 2 a 8, fijas o corredizas | 2.2 |
| Serie 25 | Ventana corrediza y mampara corrediza | 2 a 8, fijas o corredizas | 1.1 y 2.1 |
| Serie 80 | Mampara corrediza | 2 a 8, fijas o corredizas | 2.3 |
| Serie 35 | Puerta batiente | 1 | 4.3 |
| Serie 42 | Ventana proyectante | 1 a 8, fijas o proyectantes | 3.1 |
| Serie 3831 | Ventana proyectante | 1 a 8, fijas o proyectantes | 3.2 |
| Serie 62 | Ventana corrediza | 2 a 8, fijas o corredizas | 2.4 |
| Serie 71 | Puerta batiente | 1 a 8, fijas o batientes (una fija puede tener otro ancho) | 4.4 |
| Serie 45 | Muro cortina (columnas × filas de celdas, fijas o proyectantes) | hasta 10 × 10 | 4.5 |

**Cómo funciona en la app** (Proyectos → Cotizar):
- El vendedor elige la serie y el tipo, escribe las medidas (en **cm** por defecto, con cambio a mm), el número de hojas, cuáles son fijas o corredizas/proyectantes, la cantidad y el vidrio.
- Debajo de las medidas hay un **resumen** como el de Cotizar vidrios, siempre visible y en 0 al empezar: m² del vano (no de los materiales), hojas, precio por m², precio unitario, subtotal, IGV (18 %) y **total en rojo**.
- **Lista de proyectos:** se agregan uno por uno; se pueden **corregir** (vuelven al formulario) o quitar; al terminar pasan todos juntos a la cotización.
- **Costos y recargos:** solo los ve el CEO (desglose de materiales, riesgo, mano de obra, utilidad y redondeo). El vendedor solo ve el precio.
- **Ficha del proyecto** (contrato): para el taller. Se puede **descargar en Excel**, **guardar en PDF** o **imprimir**. **No lleva datos personales ni precios**: solo número de contrato, fecha, medidas, qué hoja es fija o corre/abre, materiales y lista de cortes. En pantalla los materiales y los cortes salen **plegados**; al imprimir siempre salen abiertos.
- **Materiales** por ventana y en total de todas las ventanas, con las **varillas** que hay que sacar (de 5.95 m, con 4 mm de disco por corte) y los **metros exactos** de corte. La **silicona** se cobra a S/ 15 el tubo de 280 ml (7.78 m de cordón de 6×6 mm).

---

## 1. Reglas que valen para todos los modelos

### Lo que pone la vendedora
| Dato | Símbolo | Ejemplo |
| --- | --- | --- |
| Ancho de la ventana (cm) | **A** | 200 |
| Alto de la ventana (cm) | **H** | 220 |
| Cantidad de ventanas iguales | **Q** | 1 |
| Número de hojas en total | **Ht** | 2 |
| Hojas que se mueven (corredizas o proyectantes) | **Hm** | 2 |
| Tipo de vidrio | — | Incoloro 6 mm |
| Opciones del modelo (cierre, insulado…) | — | Cierre embutir |

El sistema calcula solo el **ancho de cada hoja**: **Wh = A ÷ Ht**.

Todas las cantidades de abajo son **por ventana**; al final se multiplican por **Q**.

### De dónde sale cada precio (todo lo fija el CEO en el Catálogo)
| Material | Cómo se cobra |
| --- | --- |
| **Perfil de aluminio** | Por **metro lineal**: precio público de la varilla ÷ **5.95 m** × metros que lleva |
| **Accesorio por unidad** (garrucha, escuadra, manija…) | Precio público × unidades |
| **Accesorio por metro** (felpa, burlete, silicona) | Precio público del metro × metros |
| **Vidrio** | Pie² × precio público por pie² del **vidrio que elija el cliente** |

**Varillas en la Ficha del proyecto:** el aluminio se cobra por metro, pero la ficha dice cuántas varillas de 5.95 m hay que sacar para todas las ventanas. Las piezas se acomodan de la más larga a la más corta, nunca se unen dos pedazos, y cada corte gasta **4 mm de disco**.

> ⚠️ El Excel cobra el vidrio a **S/ 10 el pie² fijo** para cualquier vidrio. Propongo usar el precio del vidrio elegido, igual que en Cotizar.

### Recargos (los ajusta el CEO)
**Total = materiales + 10 % riesgo + 10 % mano de obra + 15 % utilidad = materiales × 1.35**

- **Riesgo:** imprevistos al ir a la obra o al instalar.
- **Mano de obra:** el trabajo del técnico.
- **Utilidad:** la ganancia de la vidriería.

### Medidas y precio (decidido el 5 dic 2026)
- **Para el precio**, el ancho y el alto se redondean **hacia arriba al siguiente múltiplo de 5 cm**, igual que en Cotizar vidrios: 123.3 × 122 cm se cobra como **125 × 125 cm**.
- **La ficha del taller** usa las **medidas reales** (123.3 × 122 cm): los cortes, el vidrio y los materiales salen de ellas. Esto vale para todas las series.
- **El precio de cada ventana** se redondea **hacia arriba a los 10 céntimos**, así que siempre termina en un solo decimal: 1,223.23 → 1,223.30; 3,451.29 → 3,451.30; 403.12 → 403.20. El total es ese precio por la cantidad. El CEO ve en el desglose cuánto subió por el redondeo.

---

## 1.1 Corredizas: cuántas hojas y cuáles son fijas

> Esta sección ya sigue los **planos del proveedor** (EDÚ, *Catálogo de Aluminio*): **B = ancho** y **A = alto** del vano, en **mm**. Lo que está más abajo sale del Excel y se irá rehaciendo con los planos.

Una ventana o mampara corrediza puede tener **de 2 a 8 hojas**, y cada hoja puede ser **fija (F)** o **corrediza (C)**. La vendedora escribe cuántas hojas y luego marca cuáles son fijas. Abajo están todas las combinaciones de 2, 3 y 4 hojas como ejemplo; con más hojas las reglas son las mismas.

Las hojas se nombran **de izquierda a derecha, mirando desde adentro**. Ejemplo: **F/F/F/C** = 4 hojas; las 3 de la izquierda fijas y solo la de la derecha corre.

### Todas las combinaciones posibles

También se puede hacer **con todas las hojas fijas** si el cliente lo pide (F/F, F/F/F, F/F/F/F): se arma igual, solo que ninguna hoja lleva garruchas, guías ni cierre. Siempre es **doble riel** (2501/2502); el triple riel es de otras series. Con **2 rieles** las hojas se alternan de riel, así que cada hoja corrediza siempre puede pasar por delante o por detrás de su vecina.

Las marcadas con ★ son las que dibuja el plano (Hermeti-K: C/C, F/C, F/C/C/F y C/C/C). Las que están en la misma fila con "↔" son **la misma ventana vista al revés**: llevan los mismos materiales; solo cambia de qué lado queda la hoja que corre.

**2 hojas: 4 combinaciones**

| Combinación | Corredizas | Fijas | Igual a |
| --- | --- | --- | --- |
| ★ C/C | 2 | 0 | — |
| ★ F/C | 1 | 1 | ↔ C/F |
| C/F | 1 | 1 | ↔ F/C |
| F/F | 0 | 2 | — (todas fijas) |

**3 hojas: 8 combinaciones**

| Combinación | Corredizas | Fijas | Igual a |
| --- | --- | --- | --- |
| ★ C/C/C | 3 | 0 | — |
| F/C/C | 2 | 1 | ↔ C/C/F |
| C/C/F | 2 | 1 | ↔ F/C/C |
| C/F/C | 2 | 1 | — (las dos de los costados corren hacia el centro) |
| F/C/F | 1 | 2 | — (corre solo la del centro) |
| F/F/C | 1 | 2 | ↔ C/F/F |
| C/F/F | 1 | 2 | ↔ F/F/C |
| F/F/F | 0 | 3 | — (todas fijas) |

**4 hojas: 16 combinaciones**

| Combinación | Corredizas | Fijas | Igual a |
| --- | --- | --- | --- |
| C/C/C/C | 4 | 0 | — |
| F/C/C/C | 3 | 1 | ↔ C/C/C/F |
| C/F/C/C | 3 | 1 | ↔ C/C/F/C |
| C/C/F/C | 3 | 1 | ↔ C/F/C/C |
| C/C/C/F | 3 | 1 | ↔ F/C/C/C |
| ★ F/C/C/F | 2 | 2 | — (corren las dos del centro) |
| C/F/F/C | 2 | 2 | — (corren las dos de los costados) |
| F/F/C/C | 2 | 2 | ↔ C/C/F/F |
| C/C/F/F | 2 | 2 | ↔ F/F/C/C |
| F/C/F/C | 2 | 2 | ↔ C/F/C/F |
| C/F/C/F | 2 | 2 | ↔ F/C/F/C |
| F/F/F/C | 1 | 3 | ↔ C/F/F/F |
| C/F/F/F | 1 | 3 | ↔ F/F/F/C |
| F/F/C/F | 1 | 3 | ↔ F/C/F/F |
| F/C/F/F | 1 | 3 | ↔ F/F/C/F |
| F/F/F/F | 0 | 4 | — (todas fijas) |

Con 2, 3 y 4 hojas son **28 combinaciones**. Cada hoja más duplica las posibilidades (**2 elevado al número de hojas**): 32 con 5 hojas, 64 con 6, 128 con 7 y 256 con 8; de 2 a 8 hojas son **508** en total. La vendedora puede elegir cualquiera. De 2 a 4 hojas, sin contar las que son la misma vista al revés, quedan **19 distintas**: 3 de 2 hojas, 6 de 3 hojas y 10 de 4 hojas.

### Cómo la elige la vendedora

1. Escribe **cuántas hojas** (de 2 a 8) o usa los botones − y +.
2. Aparece un **dibujo con las hojas** de izquierda a derecha, todas fijas al inicio. Toca una hoja para cambiarla entre **corrediza (→)** y **fija (F)**, como en los dibujos del plano.

### Qué cambia en los materiales (confirmado el 5 dic 2026)

El plano solo trae las fórmulas de **2 hojas corredizas**. Para 3 y 4 hojas, y para las fijas, se usan estas reglas. Con 2 hojas C/C dan **exactamente** lo mismo que el plano. Se usan estas letras:

- **n** = hojas en total.
- **c** = hojas corredizas.
- **f** = hojas fijas.
- **e** = encuentros entre hojas: **n − 1**.

Ejemplo: **Serie 25**, 4 hojas F/C/C/F, **B = 2400**, **A = 1200**.

| Pieza | Plano (2 hojas) | Regla para n hojas | Ejemplo 4 hojas F/C/C/F |
| --- | --- | --- | --- |
| 2501 Doble riel superior | 1 × (B − 16) | Igual | 1 × 2384 |
| 2502 Doble riel inferior | 1 × (B − 16) | Igual | 1 × 2384 |
| 2509 Jamba | 2 × A | Igual | 2 × 1200 |
| 2504 Cabezal | 2 × (B/2 + 5) | n × (B + 10·e) ÷ n | 4 × 607.5 |
| 2505 Zócalo | 2 × (B/2 + 3) | n × (B + 6·e) ÷ n | 4 × 604.5 |
| 2510 Parante (lado de la hoja contra la jamba) | 2 × (A − 34) | Igual: solo hay 2, uno en cada costado | 2 × 1166 |
| 2507 Traslapo (donde se cruzan dos hojas) | 2 × (A − 34) | 2·e × (A − 34) | 6 × 1166 |
| Vidrio | 2 × (B/2 − 65) × (A − 127) | n paños de (cabezal − 70) × (A − 127) | 4 × 537.5 × 1073 |
| Burlete del vidrio | 4A + 2B | 2·n·A + 2B | 15.6 m |
| Felpa Systral | 6A + 4B | 3·n·A + 4B | 24 m |
| Garrucha serie 25 | 4 | 2 × c | 4 |
| Guía sup/inf 04 | 4 | 2 × c | 4 |
| Cierre automático MR625 | 2 | 1 × c | 2 |
| Tornillo flat 8x1" (marco) | 8 | Igual | 8 |
| Tornillo pan 8x1" (hojas) | 8 | 4 × n | 16 |

Por qué cada regla:

- **Cabezal y zócalo:** con 2 hojas, las hojas suman B + 10 mm; ese "+10" es lo que se montan en el encuentro. Con más hojas hay más encuentros, así que cada uno suma lo mismo. El zócalo usa +6 por la misma razón (B/2 + 3).
- **Vidrio:** en el plano, el paño mide 70 mm menos que el cabezal (B/2 + 5 − 70 = B/2 − 65). Uso esa misma diferencia.
- **Parante y traslapo:** cada hoja tiene 2 laterales. Los 2 que van contra las jambas son parante; todos los demás van en un encuentro y son traslapo.
- **Garrucha, guía y cierre:** solo para las hojas que **corren**, como hacía el Excel (garrucha 2 × Hm, cierre 1 × Hm).

### Decisiones sobre las hojas (5 dic 2026)

1. **Cortes de 3 y 4 hojas:** se usan las reglas de la tabla de arriba.
2. **Ancho:** todas las hojas son **del mismo ancho**.
3. **Hoja fija:** **no lleva garruchas, guías ni cierre**. Se sostiene con su cabezal, zócalo, parante o traslapo y sus tornillos; no lleva nada extra.
4. **Dos fijas juntas:** entre ellas también va **traslapo 2507**.
5. **Rieles:** la Serie 25 es siempre **doble riel**; el triple riel es de otras series.
6. **Combinaciones:** la vendedora puede elegir cualquiera, incluida la de todas fijas si el cliente la pide.
7. **Número de hojas:** lo pone la vendedora, **de 2 a 8**; las reglas de arriba sirven para cualquier número de hojas.
8. **Al empezar:** todas las hojas salen **fijas**; la vendedora toca las que corren. Las hojas que se agregan también salen fijas.
9. **Medidas:** la vendedora las escribe en **cm** (lo normal) o cambia a **mm**; el sistema las guarda y corta en mm.

---

## 2. Ventanas corredizas

### 2.1 Serie 25

Ejemplo del Excel para comprobar: **A 200, H 220, Q 1, Ht 2, Hm 2**. Da materiales S/ 1,033.98 + 35 % = **S/ 1,395.87** (con el vidrio a S/ 10 el pie²).

**Aluminio** (metros = cm ÷ 100)
| Código | Perfil | Cuánto | Por qué |
| --- | --- | --- | --- |
| 2501 | Doble riel superior | A | Va arriba, de lado a lado |
| 2502 | Doble riel inferior | A | Va abajo, de lado a lado |
| 2504 | Cabezal corrediza | A | Parte superior de las hojas |
| 2505 | Zócalo | A | Parte inferior de las hojas |
| 2507 | Traslape | H × Hm | Donde se cruzan las hojas que corren |
| 2509 | Jamba | H × 2 | Los dos costados del marco |
| 2510 | Cabezal lateral (en el Catálogo: "Parante") | H × 1.5 × Ht | ⚠️ ¿Por qué 1.5 por hoja? Una hoja tiene 2 laterales; habría que confirmar si no es H × 2 × Ht menos los traslapes |

**Accesorios**
| Accesorio | Cuánto | Por qué |
| --- | --- | --- |
| Burlete U-25 | 2A + 2·H·Ht (cm) | Sella el vidrio en cada hoja |
| Garrucha regulable 25 | 2 × Hm | 2 ruedas por hoja que corre |
| Guía plástica | 2 × Hm | Guía arriba de cada hoja que corre |
| Felpa Systral | 4A + 3·H·Ht (cm) | Cierra el paso de aire y polvo |
| Cierre embutir 25-20 | 1 × Hm | Seguro de cada hoja que corre |
| Tornillos | (A + H) ÷ 100 + 8 × Ht | ⚠️ Fórmula distinta a las otras series (allí es (A + H) ÷ 100 × 4 + 7 × Hm) |
| Tarugos | (A + H) ÷ 100 | ⚠️ En las otras series es × 4 |
| Silicona | 2A + 2H (cm) | Sellado del marco a la pared |

> ⚠️ **Error del Excel:** las garruchas, las guías y los cierres **no se multiplican por la cantidad Q**. Si cotizas 3 ventanas iguales, cobra garruchas para una sola. Lo corrijo.

### 2.2 Serie 20

Sale del plano **"Ensamble Serie Básica 20"** (página 11 del PDF; los perfiles están en la 10), que trae **2 hojas corredizas**. Para más hojas y para las fijas se usan las mismas reglas que la Serie 25 (sección 1.1).

**Decidido el 5 dic 2026:**
- **Solo ventana:** la Serie 20 no se usa para mamparas.
- **Vidrio de 4, 5.5 o 6 mm:** el de 4 mm va con burlete negro p/4mm; el de 5.5 y el de 6 mm, con burlete p/6mm.
- **Hojas:** de 2 a 8, cada una fija o corrediza, igual que la 25. Siempre doble riel.

| Pieza | Plano (2 hojas) | Regla para n hojas | Ejemplo 2 hojas, B = 1500, A = 1200 |
| --- | --- | --- | --- |
| 2001 Riel superior | 1 × (B − 12) | Igual | 1 × 1488 |
| 2002 Riel inferior | 1 × (B − 12) | Igual | 1 × 1488 |
| 2009 Jamba | 2 × A | Igual | 2 × 1200 |
| 2004 Zócalo sup. hoja (en el Catálogo: "Cabezal") | 2 × (B/2 − 1) | n × (B − 2·e) ÷ n | 2 × 749 |
| 2005 Zócalo inf. hoja | 2 × (B/2 − 2) | n × (B − 4·e) ÷ n | 2 × 748 |
| 2010 Parante hoja | 2 × (A − 28) | Igual: uno contra cada jamba | 2 × 1172 |
| 2011 Traslapo | 2 × (A − 28) | 2·e × (A − 28) | 2 × 1172 |
| Vidrio | 2 × (B/2 − 53) × (A − 102) | n paños de (zócalo sup. − 52) × (A − 102) | 2 × 697 × 1098 |
| Burlete del vidrio | 4A + 2B | 2·n·A + 2B | 7.8 m |
| Felpa F-10 China | 6A + 4B | 3·n·A + 4B | 13.2 m |
| Guía superior 03 (Serie 20) | 4 | 2 × c | 4 |
| Garrucha serie 20 | 4 | 2 × c | 4 |
| Cierre automático MR625 | 2 | 1 × c | 2 |
| Tornillo flat 8x1" (marco) | 8 | Igual | 8 |
| Tornillo pan 8x1" (hojas) | 8 | 4 × n | 8 |

- **Zócalos de la hoja:** con 2 hojas suman B − 2 (arriba) y B − 4 (abajo); como en la 25, esa diferencia se reparte en cada encuentro entre hojas.
- **Vidrio:** en el plano, el paño mide 52 mm menos que el zócalo superior de su hoja (B/2 − 1 − 52 = B/2 − 53).
- **Precios de prueba** (los cambia el CEO en el Catálogo): garrucha serie 20 S/ 5, guía superior 03 S/ 1.20 y felpa F-10 S/ 150 el rollo de 250 m.

### 2.3 Serie 80 (plano "Mampara Corredora Serie Europea MP 80", Hermeti-K, ya programada)

> Los planos Hermeti-K se llaman así: **MP 80** = mampara corrediza (Serie 80), **VT 62** = ventana doble corredera (Serie 62) y **PB 71** = puerta batiente (Serie 71).

**Decidido el 6 dic 2026:**
- **Solo mampara.** De **2 a 8 hojas**, fijas o corredizas, como la Serie 25.
- **Vidrio de 6, 8 y 10 mm, e insulado de 24 mm.** Se agregó el tipo "Insulado 24 mm incoloro" al Catálogo con precio de prueba por pie² (Pública S/ 16, Vidriero S/ 12). Las medidas del vidrio son las del plano, que dice "vidrio insulado".
- **Cuña EPDM según el vidrio** (tabla del plano): 6 mm → cuña de 4 mm; 8 mm → 3 mm; 10 mm y el insulado → 2 mm. En el Catálogo hay ahora "Burlete cuña EPDM 2mm / 3mm / 4mm".
- **Marco:** doble corredizo **8001** hasta 2 hojas que corren; triple corredizo **8002** desde 3 (regla del Excel).
- **Marco de hoja:** monolítico **8005** con vidrio de hasta 10 mm; **insulado 8006** con el vidrio insulado.
- **Cierre a elección:** el vendedor elige **uno** de tres (cierre de embutir español, STAC multipunto 600 mm o STAC multipunto con llave 1.8 m) o ninguno. Se cobra **uno por cada hoja que corre**.

| Pieza | Plano (2 hojas) | Regla para n hojas | Ejemplo 2 hojas, B = 2400, A = 2200 |
| --- | --- | --- | --- |
| 8001 / 8002 Marco | 2 × B y 2 × A | Igual | 2 × 2400 y 2 × 2200 |
| 8005 / 8006 Marco hoja, arriba y abajo | 4 × (B/2 + 11) | n × 2 × (B + 22·e) ÷ n | 4 × 1211 |
| 8005 / 8006 Marco hoja, costados | 4 × (A − 56) | 2 × n × (A − 56) | 4 × 2144 |
| 8003 Traslape | 2 × (A − 56) | 2·e × (A − 56) | 2 × 2144 |
| Vidrio | 2 × (B/2 − 124) × (A − 190) | n paños de ((B + 22·e)/n − 135) × (A − 190) | 2 × 1076 × 2010 |
| Burlete cuña EPDM | 4B + 4A por hoja | 4B + 4·n·A | 27.2 m |
| Garrucha regulable | 2 por hoja que corre | 2 × c | 4 |
| Guía plástica Hermeti-K | 2 por hoja que corre | 2 × c | 4 |
| Escuadra de precisión | 4 | 4 por mampara | 4 |
| Escuadra de alineamiento | 8 por hoja | 8 × n | 16 |
| Escuadra de ensamble italiana | 4 por hoja | 4 × n | 8 |
| Felpa Hermeti-K con barrera | (4B + 4A) por hoja | n × (4B + 4A) | 36.8 m |
| Tornillos 8x1" | 8 en el marco y 4 por hoja | 8 + 4 × n | 16 |

Los accesorios salen del Excel, porque el plano no trae cantidades. Letras: **n** hojas, **c** hojas que corren, **e** = n − 1.

**Para confirmar con el taller:**
- ⚠️ **Felpa:** la fórmula del Excel cuenta el contorno completo (4B + 4A) en cada hoja, y da más felpa de la que parece necesaria (36.8 m en el ejemplo). Puede que sea B/n por hoja.
- ⚠️ **Traslape:** el Excel usa 1.5 × A × n; se usó el plano (2 por encuentro).
- ⚠️ **Adaptador de hoja 8004, cortaviento y adaptador del cierre multipunto:** aparecen en los dibujos pero el plano no da cantidades; no están en la receta.
- ⚠️ **Vidrio insulado:** se cobra como un vidrio más de 24 mm; ¿cuánto cuesta de verdad y qué medidas tiene el marco hoja 8006?
- ⚠️ El Excel pone la **silicona**; en la app es la opción "Lleva silicona" de siempre.

**Precios de prueba** (los cambia el CEO en el Catálogo): garrucha S/ 6, guía S/ 2, escuadra de precisión S/ 4, de alineamiento S/ 1.50 y de ensamble S/ 10, felpa S/ 120 el rollo de 250 m, cuñas EPDM de 2, 3 y 4 mm a S/ 100, 110 y 120 el rollo de 100 m, y cierres S/ 60 (embutir), S/ 200 (STAC 600) y S/ 380 (STAC con llave).

<details><summary>Referencia del Excel antiguo (Serie 80)</summary>

| Código | Perfil | Cuánto | Cuándo |
| --- | --- | --- | --- |
| 8001 | Marco doble corredizo | 2A + 2H | Si Hm ≤ 2 |
| 8002 | Marco triple corredizo | 2A + 2H | Si Hm ≥ 3 (necesita un tercer riel) |
| 8003 | Traslape | H × Ht × 1.5 | ⚠️ En la 25 y la 20 el traslape es H × Hm |
| 8005 | Marco de vidrio (hoja) | 2A + 2·H·Ht | Contorno de cada hoja |
| 8004 | Adaptador | ⚠️ sin fórmula en el Excel | ¿Cuándo se usa? |
| 8006 | Marco insulado | ⚠️ "FALTA" en el Excel | ¿Reemplaza al 8005 cuando el vidrio es insulado? |

**Accesorios**
| Accesorio | Cuánto |
| --- | --- |
| Burlete cuña EPDM 3 mm | 4A + 4·H·Ht (cm) |
| Garrucha regulable 802 | 2 × Hm |
| Escuadra de precisión | 4 por ventana |
| Escuadra de alineamiento | 8 × Ht |
| Felpa Hermeti-K con barrera | 4·A·Ht + 4·H·Ht (cm) |
| Escuadra de ensamble Monticelli | 4 × Ht |
| Guía plástica Hermeti-K | 2 × Hm |
| Tornillos | (A + H) ÷ 100 × 4 + 7 × Hm |
| Tarugos | (A + H) ÷ 100 × 4 |
| Silicona | 2A + 2H (cm) |

**Opciones de cierre** (una, por cada hoja que corre): multipunto Roto, multipunto con llave 1.8 m, o cierre embutir Giesse.

> ⚠️ **Error del Excel:** en los tarugos el paréntesis está mal (`A/100 + H/100*4`). Lo corrijo a `(A + H) ÷ 100 × 4`.

</details>

### 2.4 Serie 62 (plano "Ensamble Serie Europea VT 62", Hermeti-K, ya programada)

Es la **ventana corrediza** Hermeti-K: misma estructura que la mampara de la Serie 80 (sección 2.3) con otros perfiles y descuentos.

**Decidido el 6 dic 2026:**
- **Solo ventana**, de 2 a 8 hojas, fijas o corredizas. Vidrio de **6, 8 y 10 mm e insulado de 24 mm**, con la misma cuña EPDM según el vidrio que la 80.
- **Perfiles:** marco doble **6001** hasta 2 hojas que corren y triple **6005** desde 3; marco de hoja monolítico **6003** (o insulado **6004** con vidrio insulado); traslape **6002**.
- **Cierre a elegir** (uno por hoja que corre, o ninguno): cierre de embutir español o STAC multipunto 600 mm.
- Accesorios y cantidades: los mismos de la 80, con la felpa del Excel de la 62.

| Pieza | Plano (2 hojas) | Regla para n hojas | Ejemplo 2 hojas, B = 1500, A = 1200 |
| --- | --- | --- | --- |
| 6001 / 6005 Marco | 2 × B y 2 × A | Igual | 2 × 1500 y 2 × 1200 |
| 6003 / 6004 Marco hoja, arriba y abajo | 4 × (B/2 + 7) | n × 2 × (B + 14·e) ÷ n | 4 × 757 |
| 6003 / 6004 Marco hoja, costados | 4 × (A − 48) | 2 × n × (A − 48) | 4 × 1152 |
| 6002 Traslape | 2 × (A − 48) | 2·e × (A − 48) | 2 × 1152 |
| Vidrio | 2 × (B/2 − 94) × (A − 149) | n paños de ((B + 14·e)/n − 101) × (A − 149) | 2 × 656 × 1051 |
| Burlete cuña EPDM | 4B + 4A por hoja | 4B + 4·n·A | 14.4 m |
| Felpa Hermeti-K con barrera | (4B + 3A) por hoja | n × (4B + 3A) | 19.2 m |
| Garrucha, guía, escuadras y tornillos | Como la Serie 80 | Como la Serie 80 | — |

**Para confirmar con el taller:** las mismas dudas de la Serie 80 (traslape, adaptador de hoja 8004, cortaviento, vidrio insulado y su marco 6004) y que la felpa sea 4B + 3A en cada hoja.

<details><summary>Referencia del Excel antiguo (Serie 62)</summary>

| Código | Perfil | Cuánto |
| --- | --- | --- |
| 6001 | Marco doble corredizo | 2A + 2H |
| 6002 | Traslape de hoja | H × Ht × 1.5 |
| 6003 | Marco de hoja monolítico | 2A + 2·H·Ht |
| 6004 | Marco de hoja insulado | "FALTA" en el Excel |

Accesorios: los de la Serie 80, salvo la felpa **4·A·Ht + 3·H·Ht**.

> ⚠️ Una columna del Excel decía "8004P" pero tomaba el precio del doble riel 2502 de la Serie 25.

</details>

--- | --- | --- |
| 6001 | Marco doble corredizo | 2A + 2H |
| 6002 | Traslape de hoja | H × Ht × 1.5 |
| 6003 | Marco de hoja monolítico | 2A + 2·H·Ht |
| 6004 | Marco de hoja insulado | ⚠️ "FALTA" en el Excel (¿con vidrio insulado, en vez del 6003?) |

**Accesorios:** los mismos de la Serie 80, salvo la felpa: **4·A·Ht + 3·H·Ht**. **Opciones de cierre:** multipunto Roto o cierre embutir.

> ⚠️ **Errores del Excel:**
> - Una columna dice "8004P" pero toma el precio del **doble riel 2502 de la Serie 25**. Lo quito.
> - Los accesorios son los de la Serie 80. ¿Son los mismos de verdad, o la 62 lleva otros (otra garrucha, otra felpa)?

---

## 3. Ventanas proyectantes

En la parte del Excel, **Hm** = hojas que se abren (proyectantes) y **Ht** = paños en total.

### 3.1 Serie 42 (plano "Ensamble Serie Básica 42", ya programada)

**Decidido el 5 dic 2026:**
- **De 1 a 8 hojas** una al lado de otra. El vendedor elige cuántas y marca cuáles **abren (proyectantes)**; las demás son **fijas**. Todas salen fijas al empezar.
- **Hoja fija:** el vidrio va directo al marco con sus junquillos: **no lleva** marco hoja 4202, manija, brazo ni burlete EPDM.
- **Ancho:** cada hoja mide **B ÷ n**, con un divisor 4204 entre hojas.
- **Vidrio** de **5.5 y 6 mm**, con burlete cuña 6 mm.
- **Brazo según el alto** (el plano solo dice "DA35/14-900"): hasta 60 cm → brazo de 40; hasta 100 cm → 60; más de 100 cm → 90. Se pone uno por cada hoja que abre.

Letras: **B** ancho, **A** alto (como el plano), **n** hojas, **p** hojas que abren, **e** = n − 1.

| Pieza | Plano (1 hoja) | Regla para n hojas | Ejemplo 1 hoja, B = 900, A = 1200 |
| --- | --- | --- | --- |
| 4209 Marco | 2 × B y 2 × A | Igual | 2 × 900 y 2 × 1200 |
| 4204 Divisor | — | e × A | — |
| 4202 Marco hoja (solo las que abren) | 2 × (B − 18) y 2 × (A − 18) | p × [2 × (B/n − 18) y 2 × (A − 18)] | 2 × 882 y 2 × 1182 |
| 4203 Junquillo (todas las hojas) | 2 × (B − 91) a 90° y 2 × (A − 85) a 45° | n × [2 × (B/n − 91) y 2 × (A − 85)] | 2 × 809 y 2 × 1115 |
| Vidrio | 1 × (B − 101) × (A − 101) | n paños de (B/n − 101) × (A − 101) | 799 × 1099 |
| Burlete cuña 6 mm | 2B + 2A | 2B + 2·n·A | 4.2 m |
| Burlete base negro | 2B + 2A | 2B + 2·n·A | 4.2 m |
| Burlete EPDM burbuja (solo las que abren) | 4B + 4A | p × (4·B/n + 4A) | 8.4 m |
| Manija Fermax | 1 | p | 1 |
| Brazo proyectante | 1 | p, por el alto | 1 |
| Escuadra expansiva 4202 | 4 | 4 × p | 4 |
| Escuadra expansiva 4209/4225 | 4 | 4 por ventana | 4 |
| Tornillo flat 8x1/2" | 10 | 10 × p | 10 |

**Para confirmar con el taller:**
- ⚠️ Si el ancho del divisor 4204 se descuenta del reparto B ÷ n (hoy no se descuenta).
- ⚠️ **Puente:** el Excel dice que sobre 125 cm de alto "obligatoriamente debe llevar puente". No se sabe qué perfil es ni cuánto lleva; no está programado.
- ⚠️ Los perfiles 4225 (nave) y 4206 (junquillo insulado) no se usan: el Excel los marca "DEPENDE" y "FALTA".

**Precios de prueba** (los cambia el CEO en el Catálogo): brazos S/ 18 (40 cm), S/ 22 (60 cm) y S/ 30 (90 cm), manija S/ 25, escuadras S/ 3.50, burlete cuña 6 mm S/ 120, EPDM burbuja S/ 130 y base negro S/ 110 (los tres por rollo de 100 m).

### 3.2 Serie 3831 (plano "Ensamble Serie Básica 3831", ya programada)

Mismas reglas que la Serie 42 (1 a 8 hojas, fijas y proyectantes, divisor, brazo por el alto), con otros perfiles y descuentos:

| Pieza | Plano (1 hoja) | Regla para n hojas |
| --- | --- | --- |
| 173 Marco | 2 × B y 2 × A | Igual |
| 292 Divisor | — | e × A |
| 176 Marco hoja (solo las que abren) | 2 × (B − 22) y 2 × (A − 22) | p × [2 × (B/n − 22) y 2 × (A − 22)] |
| 177 Junquillo (todas) | 2 × (B − 84) a 90° y 2 × (A − 78) a 45° | n × [2 × (B/n − 84) y 2 × (A − 78)] |
| Vidrio | (B − 95) × (A − 95) | n paños de (B/n − 95) × (A − 95), de **5.5 y 6 mm** |
| Burlete cuña p/4mm | 2B + 2A | 2B + 2·n·A |
| Burlete base negro (el mismo 03BU00003 de la 42) | 2B + 2A | 2B + 2·n·A |
| Burlete DC negro (solo las que abren) | 4B + 4A | p × (4·B/n + 4A) |
| Escuadra expansiva int. 34.5x10 (173) | 4 | 4 por ventana |
| Escuadra expansiva ext. 35x9.5 (176) | 4 | 4 × p |
| Manija, brazo y tornillos | 1, 1 y 10 | Igual que la 42 |

**Para confirmar con el taller:**
- ⚠️ **Ejes del dibujo:** el plano de la 3831 pone **A como ancho y B como alto** (al revés que la 42). Se asumió que el junquillo corto (B − 84) va arriba y abajo, igual que en la 42.
- ⚠️ Lo mismo que la 42 sobre el divisor y el puente. Los perfiles 416 (nave) y 172 (marco) no se usan.

**Precios de prueba:** burlete cuña p/4mm S/ 100 y DC negro S/ 130 (por rollo de 100 m) y escuadras S/ 3.50.

### 3.3 Referencia del Excel antiguo (Series 42 y 3831)
Lo de arriba ya sigue los planos; esta tabla es del Excel y queda solo como referencia. Las dos series tenían la misma receta con distintos códigos.

| Serie 42 | Serie 3831 | Perfil | Cuánto | Por qué |
| --- | --- | --- | --- | --- |
| 4209 | 173 | Marco | 2A + 2H | Contorno de la ventana |
| 4202 | 176 | Marco de hoja (nave) | 2·Wh·Hm + 2·H·Hm | Contorno de cada hoja que abre |
| 4203 | 177 | Junquillo | 2A + 2·H·Ht | Sujeta el vidrio de cada paño |
| 4204 | 292 | Divisor | (Ht − 1) × H | Separa los paños entre sí |
| 4225 | 416 | Nave | ⚠️ "DEPENDE", sin fórmula | ¿Cuándo va? |
| 4206 | 172 | Junquillo insulado / marco | ⚠️ "FALTA" | ¿Con vidrio insulado? |

**Accesorios**
| Accesorio | Cuánto |
| --- | --- |
| Burlete doble contacto | Sin hojas que abren: (4A + 4H) × Ht. Con hojas: 4A + 8·H·Hm (cm) |
| Manija para proyectante | 1 × Hm |
| Brazo proyectante (par) | 1 × Hm, según el alto: **hasta 60 cm → brazo 40 cm**; **hasta 100 cm → 60 cm**; **200 cm o más → 95 cm** |
| Tarugos | (A + H) ÷ 100 × 4 |
| Tornillos | (A + H) ÷ 100 × 4 + 4 × Ht + 4 × Hm |
| Silicona | 2A + 2H (cm) |

> ⚠️ **Errores del Excel:**
> - **Los brazos no cubren las hojas de 100 a 200 cm de alto:** el Excel no pone ningún brazo. En la app se decidió: más de 100 cm → brazo de 90 cm.
> - **Silicona:** paréntesis mal puesto (`2A + 2H × precio`). Lo corrijo.
> - **Manijas y brazos no se multiplican por la cantidad Q.** Lo corrijo.
> - **La hoja tiene una columna "Puentes" que no se usa en ningún cálculo.** Una nota del Excel dice: "Cuando el alto sobrepasa 125, obligatoriamente debe llevar puente". Sigue sin definir (ver 3.1).

---

## 4. Ventanas practicables (VLP46) y puerta plegadiza (VLE47)

Hoy no existen las Series 46 y 47 en el Catálogo. En el Excel, el total de la VLP46 da **#REF!** y los precios de la VLE47 están en **0**: **no funcionan**.

### 4.1 VLP46: seis tipos
Batiente, oscilante u oscilobatiente, cada uno **normal** (junquillo para vidrio de 6–8 mm) o **insulado** (junquillo hasta 22 mm).

| Código | Perfil | Cuánto | Cuándo |
| --- | --- | --- | --- |
| 4601 | Marco ventana | 2A + 2H | Siempre |
| 4603 | Hoja apertura interior | 2A + 2·H·Ht | Siempre |
| 4708 | Junquillo vidrio 6–8 mm | 2A + 2·H·Ht | Tipos normales |
| 4709 | Junquillo insulado hasta 22 mm | 2A + 2·H·Ht | Tipos insulados |
| 4605 | Travesaño | A | Opcional |
| 4609 | Inversor | H × (hojas ÷ 2, redondeado abajo) | Donde se juntan dos hojas |

**Accesorios:** escuadras de marco y hoja, burletes EPDM, pletina, tapas de inversor y manija van **siempre**. Además, según el tipo:
- **Batiente:** kit de cierre y pasador de 2.ª hoja.
- **Oscilante:** su manija y su seguro.
- **Oscilobatiente:** kit de bisagras y manija (S/ 550), y el **compás según el ancho de la hoja** (38–55 cm, 55–90 cm, 90–120 cm o más de 120 cm).

Son unos 20 accesorios; el detalle lo armo cuando confirmemos los precios.

### 4.2 VLE47: puerta plegadiza
- **Perfiles:** marco de puerta, zócalo, hoja, junquillos, rieles superior e inferior y el inversor 4609 entre hojas.
- **Accesorios:** bisagras plegables (marco-hoja y hoja-inversor), garruchas plegables (normal, hoja final e inversor final), picaporte con contraseguro, escuadras, tapas y burletes.
- En el Excel hay columnas marcadas como "DUDE": pendientes de definir.

> ⚠️ **Para VLP46 y VLE47 necesito:**
> - Crear las **Series 46 y 47** en el Catálogo, con sus perfiles.
> - Que el CEO ponga los precios.
> - Confirmar las columnas "DUDE".

---

## 4.3 Puerta batiente Serie 35

Sale del plano **"Ensamble Serie Básica 35"** (página 15 del PDF; los perfiles están en la 14): una **puerta batiente de 1 hoja** con **2 paños**, uno arriba y otro abajo de un travesaño.

> ⚠️ En este plano la **A es el ancho y la B el alto** (al revés que en las otras series). En la app se usa siempre **B = ancho, A = alto**, así que las fórmulas de abajo ya están traducidas.

**Decidido el 5 dic 2026:**
- La Serie 35 **solo es puerta**, de **1 hoja**: no se eligen hojas fijas o corredizas.
- **Bastidor:** el plano pone todo por el ancho; los 2 costados de la hoja van por el **alto**.
- **Vidrio:** los 2 paños son **iguales**, cada uno la mitad del alto que da el plano.
- **Vidrio de 4 mm** con burlete cuña negro p/4mm (Serie 35); **5.5 y 6 mm** con burlete cuña EPDM; **8 mm** solo con silicona.

| Pieza | Plano (A = ancho, B = alto) | En la app (B = ancho, A = alto) | Corte | Ejemplo 90 × 210 cm |
| --- | --- | --- | --- | --- |
| 3502 Marco (arriba) | 1 × (A − 1.4) | 1 × (B − 1.4) | 45° - 135° | 898.6 |
| 3502 Marco (costados) | 1 × B y 1 × B | 2 × A | 45° - 90° y 90° - 135° | 2100 |
| 3501 Bastidor (costados de la hoja) | 2 × (A − 13) | 2 × (A − 13) ✱ | 90° - 90° | 2087 |
| 3501 Bastidor (travesaños) | 3 × (A − 22) | 3 × (B − 22) | 90° - 90° | 878 |
| 3503 Junquillo | 8 × (A − 90) | 8 × (B − 90) | 90° - 90° | 810 |
| 3503 Junquillo | 2 + 2 × (B − 81) | 4 × (A − 81) ⚠️ | 45° - 135° y 135° - 45° | 2019 |
| 3509 Tope con portafelpa | 1 × (B − 13) | 1 × (A − 13) | 90° - 90° | 2087 |
| 3506 Tapa | 2 × (B − 84) | 2 × (A − 84) | 90° - 90° | 2016 |
| 3511 Escuadra | 6 × 31.4 | 6 × 31.4 | 90° - 90° | 31.4 |
| Vidrio | 2 × (A − 182) × (B − 172) | 2 × (B − 182) × (A − 172) ÷ 2 ✱ | — | 718 × 964 |
| Burlete cuña (o silicona) | 8A + 4A ⚠️ | 8B + 4A | — | 15.6 m |
| Felpa F-15 | 1A + 3B | 1B + 3A | — | 7.2 m |
| Bisagra serie 35 | 4 | 4 | — | 4 |
| Conj. manilla 6625/90 | 1 | 1 | — | 1 |

✱ Corregido con la tienda (el plano no cuadra con el dibujo).

**Para confirmar con el taller:**
- ⚠️ **Junquillos de los costados:** el plano pone 4 piezas casi de todo el alto (A − 81), pero hay 2 paños de la mitad del alto cada uno. Puede que sean más piezas y más cortas.
- ⚠️ **Burlete:** el plano dice "8A + 4A"; se tomó como 8 anchos + 4 altos.

**Precios de prueba** (los cambia el CEO en el Catálogo): bisagra S/ 8, manilla S/ 45, cuña Serie 35 S/ 110 el rollo de 100 m, cuña EPDM S/ 120 el rollo de 100 m y felpa F-15 S/ 150 el rollo de 250 m.

---

## 4.4 Puerta batiente Serie 71

Sale del plano **"Puerta Batiente Serie Europea PB 71"** (Hermeti-K, páginas 28 a 30 del PDF). Cada hoja lleva **el vidrio completo** (sin travesaño en el centro, a diferencia de la Serie 35). B = ancho y A = alto, como en el plano.

**Decidido el 6 dic 2026:**
- **De 1 a 8 hojas** una al lado de otra. El plano dibuja B, F/B, F/B/F y F/B/B/F. Al empezar queda **1 hoja batiente**; al agregar hojas salen **fijas** y el vendedor toca las que **abren (batientes)**. Con 1 sola hoja siempre es batiente.
- **Ancho:** cada hoja mide **B ÷ n**, con un marco fijo 7111 entre hojas. **Una hoja fija puede tener otro ancho** si el cliente lo pide: el vendedor lo escribe y las demás hojas se reparten lo que queda por igual.
- **Hoja fija:** el vidrio va directo al marco con sus junquillos; **no lleva** montante 7110, bisagras, manija ni cerradura. Su vidrio se calcula como el de la hoja que abre (⚠️ por confirmar).
- **Vidrio de 6 y 8 mm**, con cuña EPDM según la tabla del plano: 6 mm → cuña de 3 mm; 8 mm → 2 mm.
- **Junquillo:** el plano no lo da; se usa el largo de cada lado del vidrio (⚠️ por confirmar).
- **Accesorios:** cantidades propuestas, porque el plano solo dibuja las piezas.

Letras: **n** hojas, **w** = ancho de cada hoja (B ÷ n, o el que se le dio), **b** hojas batientes.

| Pieza | Plano (1 hoja) | Regla para n hojas | Ejemplo 1 hoja, 100 × 210 cm |
| --- | --- | --- | --- |
| 7171 Marco lateral (arriba) | 1 × B | Igual | 1000 |
| 7171 Marco lateral (costados) | 2 × A | Igual | 2 × 2100 |
| 7111 Marco fijo entre hojas | — | (n − 1) × A | — |
| 7110 Montante de hoja 100 (arriba y abajo) | 2 × (B − 61) | b × 2 × (w − 61) | 2 × 939 |
| 7110 Montante de hoja 100 (costados) | 2 × (A − 38.4) | b × 2 × (A − 38.4) | 2 × 2061.6 |
| 7168 Junquillo (arriba y abajo) | 2 × (B − 230) ⚠️ | n × 2 × (w − 230) | 2 × 770 |
| 7168 Junquillo (costados) | 2 × (A − 207) ⚠️ | n × 2 × (A − 207) | 2 × 1893 |
| Vidrio | 1 × (B − 230) × (A − 207) | n paños de (w − 230) × (A − 207) | 770 × 1893 |
| Burlete cuña EPDM | 2 × el contorno del vidrio ⚠️ | Suma de todos los paños | 10.5 m |
| Burlete base junquillo EPDM | 2 × el contorno del vidrio ⚠️ | Suma de todos los paños | 10.5 m |
| Burlete honguito EPDM | B + 2A ⚠️ | b × (w + 2A) | 5.2 m |
| Bisagra Herratek 71 | 3 ⚠️ | 3 × b | 3 |
| Manija Herratek 71 | 1 | b | 1 |
| Cerradura Hermeti-K i71 | 1 | b | 1 |

En la ficha del taller, si una hoja fija tiene ancho propio, salen **paños de dos tamaños** (cada uno con su cantidad) y una línea "Ancho de hojas fijas".

El montante de hoja **7180** (80 mm), el junquillo insulado **7169** (24 mm) y el marco lateral fijo en los bordes no se usan.

**Para confirmar con el taller:**
- ⚠️ El largo de los junquillos y los metros de burlete (cuña, base y honguito).
- ⚠️ El vidrio de una hoja fija (hoy igual al de la batiente de su ancho) y si el marco 7111 va también en los bordes.
- ⚠️ Si lleva 3 o 4 bisagras (la Serie 35 lleva 4).
- ⚠️ En el dibujo vertical aparece el perfil 4220 (ángulo de 50.8) arriba y abajo de la hoja; no está en la tabla del plano y no se incluyó.

**Precios de prueba** (los cambia el CEO en el Catálogo): bisagra S/ 25, manija S/ 60, cerradura S/ 90, burlete honguito y base junquillo S/ 100 el rollo de 100 m.

## 4.5 Muro cortina Serie 45

Sale del plano **"Muro Cortina Serie Básica 45"** (páginas 18 a 20 del PDF). A diferencia de las otras series, el cliente da el **tamaño general del muro** (ancho B y alto A) y el vendedor elige **cuántas columnas y filas** de celdas lleva, como una tabla (3 × 2, 7 × 5…), y **cuáles celdas son proyectantes**; las demás quedan fijas. Empieza como 2 × 2 todo fijo, hasta **10 columnas × 10 filas**.

El plano trae los perfiles y los cortes de montaje, pero **no una tabla de fórmulas**. Se acordó que no hace falta: se **cuenta según la medida** de cada celda y se suman los perfiles, siliconas y vidrios. Las reglas de abajo son una **primera propuesta**, todas por confirmar con el taller.

Letras: **c** columnas, **r** filas, **w** = B ÷ c y **h** = A ÷ r (ancho y alto de una celda), **p** celdas proyectantes. Todas las celdas son iguales.

| Pieza | Cuánto | Ejemplo 3 × 2 en 450 × 300 cm (w = 1500, h = 1500) |
| --- | --- | --- |
| 4501 Mullion (montante vertical) | (c + 1) × A, uno en cada línea de columnas | 4 × 3000 |
| 4502 Mullion (travesaño) | (r + 1) × c piezas de (w − 44.45) | 9 × 1455.6 |
| 4503 Clip de sujeción vertical | (c + 1) × A | 4 × 3000 |
| 4504 Clip de sujeción horizontal | (r + 1) × c piezas de (w − 44.45) | 9 × 1455.6 |
| 4505 Marco (por celda) | 2 × (w − 12) y 2 × (h − 12) | 6 × 2 × 1488 |
| 4506 Anclaje | 2 por montante, de 100 mm | 8 × 100 |
| 4209 Marco y 4225 Nave (Serie 42), por celda que abre | 2 × (w − 12) y 2 × (h − 12) el marco; 2 × (w − 30) y 2 × (h − 30) la nave | por cada celda proyectante |
| Vidrio de 6 u 8 mm | un paño por celda de (w − 12) × (h − 12): la junta de silicona de 12 mm del plano | 6 × 1488 × 1488 |
| Cinta Norton | contorno de cada paño: 2 × (w − 12) + 2 × (h − 12) | 6 × 5.95 m |
| Silicona estructural | contorno de cada paño | 6 × 5.95 m |
| Burlete DC negro | el doble del contorno de cada paño (los dos lados) | 6 × 11.9 m |
| Silicona de sello y backer rod | (c + 1) × A + (r + 1) × B, todas las juntas | 25.5 m cada uno |
| Perno expansivo y perno hexagonal | 4 de cada uno por montante | 16 de cada uno |
| Manija proyectante | 1 por celda que abre | p |
| Brazo proyectante | 1 por celda que abre, **por el alto de una fila** (h): hasta 60 cm → 40; hasta 100 cm → 60; más → 90 | p |
| Escuadra expansiva 4209/4225 | 4 por celda que abre | 4 × p |

En el Catálogo se agregaron "Cinta Norton (cinta estructural)", "Backer rod", "Silicona estructural", "Perno expansivo" y "Perno hexagonal" con precios de prueba (cinta S/ 45 el rollo de 33 m, backer rod S/ 40 el rollo de 100 m, silicona estructural S/ 35 el tubo de 8 m, pernos S/ 4 y S/ 3).

En la ficha del taller el muro sale como "3 × 2 celdas", con una línea por fila (por ejemplo "Fila 2: fija · proyectante · fija"), el dibujo de la cuadrícula y la lista de materiales y cortes.

**Para confirmar con el taller (todo):**
- ⚠️ Cuántos montantes y travesaños lleva (con o sin los del borde) y su largo exacto; si los clips 4503 y 4504 van por toda la longitud.
- ⚠️ El tamaño del vidrio (12 mm menos que la celda) y del marco 4505.
- ⚠️ La celda proyectante: sus medidas con 4209 y 4225 (hoy 12 y 30 mm menos), si el vidrio de la proyectante es más chico, y el perfil 4220 (ángulo) que aparece en su dibujo y no se incluyó.
- ⚠️ Los metros de cinta, silicona estructural, burlete, silicona de sello y backer rod, y las cantidades de anclajes y pernos (el 4507, anclaje pesado, tampoco se usa).
- ⚠️ La nota del plano: el perfil 4225 no se recomienda en muro cortina con pintura electrostática.
- ⚠️ Si el cliente puede pedir celdas de distinto tamaño (hoy todas iguales).

---

## 5. Lo que falta en el Catálogo

Los precios de las series ya programadas (20, 25, 35, 42 y 3831) son **de prueba**: el CEO los cambia en el Catálogo. Falta, para el resto:

1. **Precios** de los perfiles de las Series 45, 62, 71 y 80 (ya existen, sin precio) y de los accesorios que aún no tienen.
2. **Accesorios de proyecto** que todavía faltan: cierres (embutir, multipunto, caracol), tarugos y los de las Series 62, 71 y 80.
3. **Series 46 y 47** con sus perfiles y accesorios.
4. **Silicona:** en el Catálogo debe estar a **S/ 15 el tubo** y **7.78 m** por tubo (280 ml).
5. **Venta por metro:** felpas, burletes y silicona se compran por rollo o tubo, pero en un proyecto se cobran por metro (rollo de 250 m a S/ 160 → S/ 0.64 el metro).

---

## 6. Preguntas

**Ya decididas** (5 dic 2026):
1. **Vidrio:** se cobra el precio del vidrio elegido, no un precio fijo.
2. **Redondeo:** medidas hacia arriba a 5 cm; precio de cada ventana hacia arriba a 10 céntimos.
3. **Traslape y parante de las corredizas:** reglas de la sección 1.1 (también en la Serie 20).
4. **Brazo proyectante:** por el alto de la ventana.

**Pendientes con el taller:**
1. **Serie 25:** ¿el perfil 2510 lleva H × 1.5 por hoja? ¿Por qué 1.5? (La receta ya sigue el plano.)
2. **Series 80 y 62:** ¿el traslape es H × Ht × 1.5 como en el Excel? ¿La 62 lleva los mismos accesorios que la 80?
3. **Proyectantes (42 y 3831):** ¿el divisor se descuenta del ancho de cada hoja? ¿Qué perfil es el **puente** sobre 125 cm de alto?
4. **Serie 3831:** ¿los ejes A/B del dibujo están al revés, o el junquillo corto va por el alto?
5. **Serie 35:** los junquillos de los costados (4 × (A − 81) con 2 paños de la mitad del alto) y el burlete "8A + 4A".
6. **Perfiles "FALTA" o "DEPENDE"** (8004, 8006, 6004, 4225, 4206, 416, 172): ¿cuándo se usa cada uno?
7. **Recargos:** ¿un solo 10/10/15 para todos los modelos, o el CEO puede poner otro por modelo? Por ejemplo, una mampara alta tiene más riesgo que una ventana chica.
