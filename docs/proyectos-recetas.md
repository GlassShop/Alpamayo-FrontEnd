# Proyectos: qué materiales lleva cada modelo

Documento para revisar **antes de programar**. Sale de las fórmulas del Excel `Vidrieria-Alpamayo-1.xlsm` (hoja oculta **DATA - SERIES**), corregidas donde el Excel tiene errores. Cada corrección o duda está marcada con **⚠️**: hay que confirmarla.

Parte 1: **ventanas** (corredizas, proyectantes y practicables). Ventana sistema, mamparas y puertas van en la parte 2.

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
- **La ficha del taller** usa las **medidas reales** (123.3 × 122 cm): los cortes, el vidrio y los materiales salen de ellas.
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

### Cómo la elige la vendedora (propuesta)

1. Escribe **cuántas hojas** (de 2 a 8) o usa los botones − y +.
2. Aparece un **dibujo con las hojas** de izquierda a derecha, todas corredizas al inicio. Toca una hoja para cambiarla entre **corrediza (→)** y **fija (F)**, como en los dibujos del plano.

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
| Burlete del vidrio | 4A + 2B | 2·n·A + 2B | 14.4 m |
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

### 2.3 Serie 80 (Hermetik)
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

### 2.4 Serie 62 (Hermetik)
Misma estructura que la 80.

| Código | Perfil | Cuánto |
| --- | --- | --- |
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

Aquí **Hm** = hojas que se abren (proyectantes) y **Ht** = paños en total.

### 3.0 Serie 42 ya programada (plan "Ensamble Serie Básica 42")
Decidido con el taller: **de 1 a 8 hojas** una al lado de otra. El vendedor elige cuántas hojas y marca cuáles **abren (proyectantes)**; las demás quedan **fijas**. Vidrio de **5.5 y 6 mm** con burlete cuña 6 mm. B = ancho, A = alto, n = hojas:
- Marco 4209: 2×B + 2×A. Divisor 4204: (n−1) × A.
- Hoja que abre (marco 4202): 2×(B/n − 18) y 2×(A − 18). Lleva manija Fermax, brazo, escuadras 4202 ×4, burlete EPDM burbuja (4×B/n + 4×A) y 10 tornillos 8x1/2".
- Hoja fija: el vidrio va directo al marco, sin 4202, manija ni brazo.
- Todas las hojas: junquillo 4203 2×(B/n − 91) a 90° y 2×(A − 85) a 45°; vidrio (B/n − 101) × (A − 101); burlete cuña y base negro 2×B/n + 2×A.
- Escuadras 4209/4225 ×4 por ventana.
**Brazo por el alto** (el plano solo dice "DA35/14-900"): hasta 60 cm → 40 cm; hasta 100 cm → 60 cm; más → 90 cm.
⚠️ Sin confirmar con el taller: el ancho que ocupa el divisor 4204 en el reparto B/n y el puente sobre 125 cm de alto.

### 3.0.1 Serie 3831 ya programada (plan "Ensamble Serie Básica 3831")
Mismas reglas que la Serie 42 (1 a 8 hojas, divisor, fijas y proyectantes, brazo por el alto), con otros perfiles y descuentos:
- Perfiles: marco **173**, divisor **292**, marco hoja **176**, junquillo **177**.
- Marco hoja: B/n − 22 y A − 22. Junquillo: arriba y abajo B/n − 84, costados A − 78. Vidrio (B/n − 95) × (A − 95), de **5.5 y 6 mm** con burlete cuña p/4mm.
- Burlete base negro (el mismo 03BU00003 de la Serie 42), burlete DC negro 4×B/n + 4×A por hoja que abre, escuadras 173 ×4 por ventana y 176 ×4 por hoja que abre.
- ⚠️ El dibujo del plano pone A como ancho y B como alto (al revés que la 42). Se asumió que los junquillos van igual que en la 42.

### 3.1 Serie 42 (Hermetik) y Serie 3831
Las dos tienen la misma receta con distintos códigos.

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
> - **Los brazos no cubren las hojas de 100 a 200 cm de alto:** el Excel no pone ningún brazo. ¿Qué brazo va ahí? ¿El de 95 cm?
> - **Silicona:** paréntesis mal puesto (`2A + 2H × precio`). Lo corrijo.
> - **Manijas y brazos no se multiplican por la cantidad Q.** Lo corrijo.
> - **La hoja tiene una columna "Puentes" que no se usa en ningún cálculo.** Una nota del Excel dice: "Cuando el alto sobrepasa 125, obligatoriamente debe llevar puente". ¿Qué perfil es el puente y cuánto lleva?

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

## 5. Lo que falta en el Catálogo

Solo **67 de 478** productos tienen precio. Sin precio, un proyecto no se puede calcular. Faltan:

1. **Precios** de los perfiles de las Series 20, 42 y 80 (ya existen, sin precio).
2. **Accesorios de proyecto que no existen:**
   - Felpas (Systral, F10, Hermeti-K).
   - Burletes (U-20, U-25, cuña EPDM, doble contacto).
   - Escuadras (precisión, alineamiento, ensamble).
   - Guías plásticas.
   - Cierres (embutir, multipunto, caracol).
   - Tarugos.
3. **Series 46 y 47** con sus perfiles y accesorios.
4. **Venta por metro:** felpas, burletes y silicona se compran por rollo o tubo, pero en un proyecto se cobran por metro. En el Catálogo debería figurar el **precio por metro** (como hace el Excel: rollo de 250 m a S/ 160 → S/ 0.64 el metro).

---

## 6. Preguntas para decidir

1. **Vidrio:** ¿precio del vidrio elegido (propuesta) o fijo como en el Excel?
2. **Redondeo:** ¿hacia arriba a 5 cm, igual que Cotizar?
3. **Serie 25:** ¿el perfil 2510 lleva H × 1.5 por hoja? ¿Por qué 1.5?
4. **Traslape:** ¿H × Hm (Series 25 y 20) o H × Ht × 1.5 (Series 80 y 62)? ¿Son de verdad distintos?
5. **Serie 62:** ¿lleva los mismos accesorios que la 80?
6. **Proyectantes:** ¿qué brazo va con hojas de 100 a 200 cm de alto? ¿Qué perfil es el **puente** y desde qué alto?
7. **Perfiles "FALTA" o "DEPENDE"** (8004, 8006, 6004, 4225, 4206, 416, 172): ¿cuándo se usa cada uno?
8. **Recargos:** ¿un solo 10/10/15 para todos los modelos, o el CEO puede poner otro por modelo? Por ejemplo, una mampara alta tiene más riesgo que una ventana chica.
