# Contexto del proyecto para Antigravity

## Módulo web para estimar el desarrollo fenológico mediante Grados Día de Crecimiento (GDD)

**Proyecto:** Prototipo complementario a una plataforma IoT simulada de monitoreo agroclimático  
**Institución:** Universidad Nacional de Loja (UNL) - Carrera de Computación  
**Actividad:** 2.3 - Implementación de una experiencia piloto en la UNL  
**Proyecto institucional:** 32-DI-FEIRNR-2025  
**Marco:** IA593  
**Responsable:** Gerardo Israel Herrera Campoverde  
**Documento de referencia:** Especificación del proyecto, versión 1.1, 26 de noviembre de 2026.

---

# 1. Instrucciones para el agente Antigravity

Este archivo describe el contexto funcional y los requisitos del prototipo GDD. Utilízalo como fuente principal para comprender qué debe ofrecer el sistema y para diseñar sus pantallas, flujos y comportamiento.

## 1.1 Objetivo del trabajo del agente

Construir el prototipo web del módulo GDD a partir de los requisitos descritos en este documento. El prototipo debe permitir representar el flujo principal del producto:

1. Registrar un cultivo.
2. Crear una configuración de ciclo para ese cultivo.
3. Definir los parámetros térmicos y las etapas fenológicas de la configuración.
4. Generar o cargar una serie de temperaturas sintéticas para esa configuración.
5. Calcular y consultar los GDD diarios y acumulados, conforme a la regla que se confirme.
6. Mostrar la etapa fenológica estimada y la evolución de la acumulación térmica.

## 1.2 Reglas de trabajo

- Antes de modificar o crear archivos, inspecciona el proyecto y la estructura existente. Reutiliza las tecnologías y convenciones que ya estén presentes cuando sea razonable.
- No presupongas un framework, una base de datos, una biblioteca gráfica, endpoints ni contratos de API que no estén definidos en el proyecto. La especificación funcional no fija esas decisiones técnicas.
- Prioriza primero la experiencia de prototipo web y sus flujos. No integres sensores físicos, MQTT ni mediciones reales: no forman parte del piloto.
- Cuando una función todavía no tenga una decisión cerrada, no inventes su comportamiento. Represéntala como pendiente, utiliza un estado provisional claramente identificado o solicita la decisión antes de implementarla.
- Si empleas datos de demostración, identifícalos visiblemente como **datos simulados**. No los presentes como mediciones reales.
- No inventes parámetros agronómicos, temperaturas, umbrales ni etapas predeterminadas como si fueran valores oficiales. El usuario debe proporcionarlos.
- Mantén separadas las responsabilidades de la fuente de temperaturas, el cálculo GDD y la presentación de resultados. La fuente deberá poder sustituirse en el futuro sin cambiar la semántica del cálculo ni la visualización.
- No agregues autenticación, roles, IA para predicción fenológica, alertas, recomendaciones agrícolas ni otras funciones fuera del MVP, salvo que el responsable lo solicite expresamente.
- No consideres terminada la implementación del cálculo hasta que se confirme la decisión P-01 y se puedan reproducir los casos de referencia.

## 1.3 Qué debe quedar claro en el prototipo

El producto es una herramienta académica y experimental para explorar la acumulación térmica. La etapa que presenta es una **estimación orientativa** basada en los parámetros y umbrales ingresados por el usuario. No es una observación directa del cultivo ni una predicción agronómica validada.

---

# 2. Propósito y contexto del producto

La visualización de mediciones agroclimáticas aisladas no expresa por sí misma el avance térmico de un cultivo. El módulo permitirá registrar cultivos y asociarles configuraciones de cálculo. Cada configuración tendrá parámetros térmicos y etapas fenológicas con umbrales GDD.

A partir de temperaturas sintéticas, el sistema presentará:

- Temperaturas utilizadas en el cálculo.
- GDD diarios.
- GDD acumulados desde la fecha de inicio de la configuración.
- Umbrales GDD definidos para las etapas.
- Etapa fenológica estimada según el acumulado.

**Objetivo del producto:** desarrollar y desplegar en el servidor institucional un prototipo web cuyo cálculo GDD pueda contrastarse con resultados de referencia independientes.

## 2.1 Usuarios objetivo

Estudiantes, docentes e investigadores de la Carrera de Computación de la UNL que necesiten explorar el cálculo GDD con datos sintéticos para actividades académicas o experimentales.

El documento no define acceso público ni una población formal de usuarios evaluadores.

## 2.2 Conceptos fundamentales

- **Cultivo:** identifica una especie o tipo vegetal, por ejemplo, maíz. Puede incluir variedad/cultivar y descripción.
- **Configuración de cultivo:** representa un ciclo o conjunto de parámetros de cálculo asociado a un cultivo, por ejemplo, una siembra concreta. Incluye fecha de inicio, temperatura base y etapas GDD.
- **Etapa fenológica configurada:** etapa que pertenece a una configuración concreta y tiene un umbral de GDD acumulados.
- **GDD:** medida de acumulación térmica calculada a partir de temperaturas y una temperatura base, de acuerdo con una fórmula definida.
- **Etapa estimada:** resultado orientativo de comparar el GDD acumulado con los umbrales definidos por el usuario.
- **Dato sintético/simulado:** valor generado por software que no procede de una medición directa de un sensor o estación meteorológica.

---

# 3. Alcance del MVP

El prototipo debe contemplar las siguientes capacidades:

1. Crear y mantener cultivos.
2. Asociar una o más configuraciones de ciclo a cada cultivo.
3. Registrar en cada configuración la fecha de inicio, temperatura base y una o más etapas fenológicas con umbrales GDD.
4. Generar temperaturas sintéticas y obtener valores máximos y mínimos diarios.
5. Identificar todos los datos generados como simulados, tanto en almacenamiento como en la interfaz.
6. Calcular GDD diarios y acumulados de acuerdo con una regla documentada y confirmada.
7. Mostrar la serie de acumulación térmica, los umbrales y el progreso estimado por etapa.
8. Permitir contrastar los cálculos con series de referencia conocidas.
9. Mantener una arquitectura que permita reemplazar en el futuro la fuente de temperaturas.
10. Desplegar el prototipo en infraestructura institucional autorizada.

## 3.1 Fuera del alcance del piloto

No implementar como parte del MVP:

- Lectura de sensores físicos, broker MQTT o integración con mediciones reales.
- Validación agronómica de etapas o predicciones con datos de campo.
- Inferencia automática de parámetros o umbrales agronómicos.
- Modelos de inteligencia artificial para inferir fenología. El cálculo GDD es determinista; la IA generativa solo puede utilizarse como apoyo supervisado al desarrollo y documentación, de acuerdo con el Marco IA593.
- Cuentas, autenticación, roles diferenciados, consentimiento o tratamiento de datos personales, salvo ampliación aprobada.
- Aplicación móvil, alertas, recomendaciones de riego o fertilización, pagos, exportaciones avanzadas u operación multiinstitucional.

---

# 4. Actores y responsabilidades

| Actor | Responsabilidad | Límites de acceso |
|---|---|---|
| Usuario académico (estudiante, docente o investigador) | Configurar cultivos y parámetros, iniciar o consultar simulaciones y revisar resultados orientativos. | Uso previsto mediante navegador. La propuesta no establece cuentas ni permisos diferenciados. |
| Responsable del proyecto / desarrollador | Implementar el prototipo, documentar parámetros y regla GDD, verificar cálculos y registrar el uso de IA generativa. | Acceso de desarrollo y despliegue conforme a autorización institucional. |
| Administrador del servidor institucional | Autorizar recursos, red, HTTPS, credenciales, contenedores y puesta en servicio. | Administra la infraestructura; sus políticas gobiernan el despliegue. |

---

# 5. Reglas de negocio

| ID | Regla |
|---|---|
| RB-01 | Cada cultivo tendrá un identificador, nombre obligatorio y tipo o especie obligatorio. La variedad/cultivar y la descripción son opcionales. |
| RB-02 | Un cultivo puede tener una o más configuraciones. Cada configuración pertenece a un solo cultivo y contiene nombre, fecha de inicio, temperatura base y una o más etapas con umbrales GDD. |
| RB-03 | Las etapas fenológicas pertenecen a una configuración específica. Cada etapa tiene nombre y umbral de GDD acumulados. |
| RB-04 | Los parámetros agronómicos y umbrales son ingresados por el usuario. El sistema no los infiere ni los presenta como validados. |
| RB-05 | La etapa estimada se determina comparando el GDD acumulado con los umbrales de la configuración seleccionada. La inclusión de los límites y los rangos exactos están pendientes de P-02. |
| RB-06 | Los datos producidos por el generador se etiquetan como simulados en el almacenamiento y en todas las vistas que los presenten. |
| RB-07 | La regla general del documento menciona temperaturas máximas y mínimas diarias obtenidas por el generador. El apartado 10, sin embargo, define un método horario principal y uno diario alternativo. Esta diferencia debe resolverse junto con P-01 antes de cerrar la implementación del cálculo. |
| RB-08 | El resultado es una estimación térmica orientativa. No equivale a observación de campo ni permite inferir directamente altura, biomasa o rendimiento. |
| RB-09 | La instalación inicial parte sin cultivos, configuraciones ni mediciones precargadas. El usuario podrá crear cultivos y configuraciones durante el uso. La persistencia de series simuladas depende de P-04. |
| RB-10 | La fuente de temperatura debe estar encapsulada para poder sustituirse en una evolución futura. La integración con esa futura fuente no forma parte del piloto. |

---

# 6. Requisitos funcionales

Prioridades:

- **MVP:** imprescindible para el piloto.
- **Futuro:** fuera del alcance actual.

| ID | Capacidad | Prioridad | Requisito | Criterio |
|---|---|---|---|---|
| RF-01 | Crear cultivo | MVP | Registrar un cultivo con nombre y tipo/especie obligatorios. Variedad/cultivar y descripción son opcionales. | CA-01 |
| RF-02 | Crear configuración de cultivo | MVP | Crear una configuración asociada a un cultivo existente, con nombre, fecha de inicio y temperatura base. | CA-02 |
| RF-03 | Validar datos de cultivo y configuración | MVP | Rechazar campos obligatorios vacíos o tipos/formatos inválidos e indicar qué dato debe corregirse. | CA-03 |
| RF-04 | Configurar etapas | MVP | Asociar una o más etapas a una configuración y asignar a cada una nombre y umbral GDD. | CA-04 |
| RF-05 | Validar umbrales y orden | MVP | Rechazar umbrales no numéricos, negativos o duplicados. Exigir orden ascendente o aplicar una ordenación explícita y documentada. | CA-04 |
| RF-06 | Consultar y editar cultivos y configuraciones | MVP | Consultar los cultivos, ver sus configuraciones y modificar datos del cultivo o de una configuración. | CA-05 |
| RF-07 | Eliminar configuración | MVP | Permitir eliminar una configuración y solicitar confirmación antes de ejecutar la acción. | CA-06 |
| RF-08 | Generar temperaturas sintéticas | MVP | Generar una serie de temperaturas simuladas asociada a una configuración, obtener máximas y mínimas diarias y marcar cada registro como sintético. | CA-07 |
| RF-09 | Calcular GDD diario | MVP | Calcular los GDD de cada día con temperaturas válidas conforme a la fórmula confirmada en P-01 y conservar precisión suficiente. | CA-08 |
| RF-10 | Calcular GDD acumulado | MVP | Acumular GDD desde la fecha de inicio de la configuración y presentar el valor acumulado por día. | CA-08 |
| RF-11 | Estimar etapa orientativa | MVP | Comparar el acumulado con los umbrales de la configuración seleccionada y mostrar la etapa estimada, conforme a RB-05. | CA-09 |
| RF-12 | Visualizar resultados | MVP | Mostrar una gráfica de acumulación térmica, umbrales y progreso estimado por etapa, con unidades y fechas identificables. | CA-09 |
| RF-13 | Identificar datos simulados | MVP | Toda pantalla o resultado que use temperaturas generadas debe mostrar una etiqueta visible que indique que los datos son simulados. | CA-07, CA-09 |
| RF-14 | Mostrar limitación interpretativa | MVP | Indicar que el resultado es orientativo y que su validez agronómica depende de parámetros sustentados y validación de campo. | CA-09 |
| RF-15 | Persistir cultivos y configuraciones | MVP | Conservar cultivos y configuraciones creados o modificados después de finalizar y reiniciar una sesión, según la política de persistencia aprobada. | CA-05 |
| RF-16 | Verificar cálculo con serie conocida | MVP | Permitir ejecutar o reproducir series de referencia con resultados GDD diarios y acumulados esperados para documentar la verificación. | CA-08 |
| RF-17 | Autenticación y roles | Futuro | Si se incorporan cuentas, autenticar usuarios y aplicar permisos definidos antes de habilitar el acceso multiusuario. | Fuera del MVP; requiere P-05 |
| RF-18 | Importar mediciones IoT reales | Futuro | Si se habilita una fuente IoT futura, distinguir su procedencia y no mezclarla silenciosamente con datos simulados. | Fuera del MVP |

---

# 7. Criterios de aceptación del MVP

| ID | Condición verificable |
|---|---|
| CA-01 | Dado el formulario de cultivo, cuando se ingresan nombre y tipo/especie válidos y se guarda, el cultivo se registra y aparece en el listado. |
| CA-02 | Dado un cultivo existente, cuando se ingresan nombre de configuración, fecha válida y temperatura base y se guarda, la configuración queda asociada a ese cultivo y aparece bajo él. |
| CA-03 | Dado un campo obligatorio vacío o un dato/formato inválido, cuando se intenta guardar un cultivo o configuración, no se crea ni modifica el registro y se identifica el campo con error. |
| CA-04 | Dada una configuración con etapas, cuando se intenta guardar un umbral negativo, duplicado o no numérico, se rechaza. Con umbrales válidos, las etapas quedan asociadas a la configuración en el orden definido. |
| CA-05 | Dado un cultivo con configuraciones guardadas, cuando se consulta, edita y reinicia la aplicación, se conservan los datos y la relación cultivo-configuraciones, conforme a la política de persistencia acordada. |
| CA-06 | Dada una configuración existente, si el usuario cancela el diálogo de eliminación, la configuración permanece. Si confirma, deja de aparecer y no se utiliza en nuevos cálculos. |
| CA-07 | Dada una solicitud de simulación válida, el sistema genera la serie para una configuración, produce máximas y mínimas diarias y cada dato aparece etiquetado como simulado. |
| CA-08 | Dada una serie de referencia acordada, al ejecutar el cálculo con la temperatura base de la configuración, los GDD diarios y acumulados coinciden con los valores de referencia dentro de la tolerancia de redondeo establecida en P-01. |
| CA-09 | Dada una serie cuyo acumulado cruza un umbral de la configuración seleccionada, la gráfica muestra acumulación, umbral y etapa correspondiente, junto con el aviso de carácter orientativo. |
| CA-10 | Dado el despliegue institucional operativo, cuando un usuario accede por la dirección autorizada, la interfaz carga mediante HTTPS y el cálculo se ejecuta desde la aplicación desplegada. |

---

# 8. Requisitos no funcionales

| ID | Atributo | Prioridad | Requisito y verificación |
|---|---|---|---|
| RNF-01 | Seguridad de transporte | MVP | El acceso de navegador al despliegue institucional utiliza HTTPS por el puerto 443. Si se habilita HTTP, el puerto 80 se usa únicamente para redirigir a HTTPS. Verificar URL, certificado y redirección. |
| RNF-02 | Aislamiento de servicios | MVP | Los puertos de API y base de datos permanecen internos y restringidos según la política institucional; no se exponen directamente a Internet. Verificar reglas de red y escaneo autorizado. |
| RNF-03 | Gestión de secretos | MVP | Las credenciales no se incorporan al código fuente ni a la interfaz. Su almacenamiento y acceso siguen el mecanismo autorizado por la Carrera. |
| RNF-04 | Datos sintéticos | MVP | Los datos generados se identifican como simulados y el despliegue inicial comienza sin cultivos, configuraciones ni mediciones precargadas. |
| RNF-05 | Privacidad | MVP | El piloto no solicita ni almacena datos personales. Si se amplía para tratarlos, se deben definir base, finalidad, controles y obligaciones conforme a la LOPDP antes de habilitarlo. |
| RNF-06 | Capacidad de infraestructura | MVP | La solución debe poder desplegarse en Linux equivalente a Ubuntu Server 24.04 LTS, con 2 vCPU, 4 GB RAM y 20 GB de almacenamiento, sin GPU, sujeto a disponibilidad institucional. |
| RNF-07 | Compatibilidad de acceso | MVP | La aplicación es accesible por navegador web en la dirección institucional autorizada. Navegadores y versiones quedan pendientes de P-07. |
| RNF-08 | Mantenibilidad de la fuente de datos | MVP | El componente que suministra temperatura puede sustituirse sin cambiar la semántica del cálculo GDD ni la visualización. |
| RNF-09 | Observabilidad operativa | MVP | La administración puede identificar fallos de inicio y errores de cálculo mediante registros que no incluyan credenciales. |
| RNF-10 | Rendimiento | Por definir | Los tiempos de respuesta y de generación/cálculo deben cumplir los límites de carga que se acuerden en P-06. No inventar métricas. |
| RNF-11 | Disponibilidad y recuperación | Por definir | Disponibilidad, respaldo y recuperación de configuraciones deben definirse con la administración del servidor en P-08. |
| RNF-12 | Usabilidad | MVP | Los errores de validación identifican el dato que requiere corrección. La interfaz identifica unidades, fechas y naturaleza simulada de los datos. |
| RNF-13 | Uso de IA generativa | MVP | El uso de IA como apoyo está supervisado por una persona y los prompts se registran conforme al protocolo del Marco IA593. No ingresar credenciales ni información institucional confidencial en servicios no autorizados. |

---

# 9. Pantallas y flujos previstos

La especificación identifica las siguientes vistas y sus responsabilidades. No establece un diseño visual final, endpoints ni navegación detallada; esos aspectos deben definirse en el diseño técnico sin alterar los comportamientos requeridos.

| Pantalla o flujo | Contenido y acciones | Resultado esperado |
|---|---|---|
| Listado de cultivos | Ver cultivos registrados, crear uno nuevo y abrir sus configuraciones. | Cada elemento identifica nombre y tipo/especie y permite acceder a sus configuraciones. |
| Detalle de cultivo | Mostrar nombre, tipo/especie y, si existen, variedad/cultivar y descripción. Listar configuraciones asociadas. | El usuario distingue el cultivo y sus diferentes ciclos o configuraciones. |
| Formulario de cultivo | Nombre y tipo/especie obligatorios; variedad/cultivar y descripción opcionales. | Validación antes de guardar y errores asociados a campos concretos. |
| Formulario de configuración | Identificar el cultivo asociado, ingresar nombre de configuración, fecha de inicio, temperatura base y una lista editable de etapas con nombre y umbral GDD. | La configuración queda vinculada a un único cultivo y sus etapas a esa configuración. |
| Generación de datos | Seleccionar una configuración e introducir o seleccionar los parámetros de simulación que se definan. | Serie sintética asociada a la configuración, con máximas/mínimas diarias, fechas y procedencia marcada. |
| Resultados GDD | Identificar cultivo y configuración. Mostrar gráfica acumulada, umbrales, etapa estimada, unidades, fechas y aviso interpretativo. | Vista coherente con los valores calculados y claramente identificada como simulación. |
| Acceso institucional | Acceder desde navegador a la URL autorizada mediante HTTPS. | La aplicación carga desde el servidor de la UNL. |

## 9.1 Flujo funcional principal

```text
Listado de cultivos
       |
       +--> Crear cultivo
       |       - Nombre
       |       - Tipo/especie
       |       - Variedad/cultivar (opcional)
       |       - Descripción (opcional)
       |
       +--> Detalle del cultivo
               |
               +--> Crear configuración
               |       - Nombre de configuración
               |       - Fecha de inicio
               |       - Temperatura base
               |       - Temperatura superior (opcional; según regla GDD)
               |       - Etapas y umbrales GDD
               |
               +--> Consultar/editar configuración
                       |
                       +--> Generar temperaturas sintéticas
                       |
                       +--> Calcular GDD
                       |
                       +--> Consultar resultados
                               - GDD diarios y acumulados
                               - Gráfica y umbrales
                               - Etapa estimada
                               - Método y cobertura de datos
                               - Aviso de datos simulados y carácter orientativo
```

---

# 10. Modelo conceptual de datos

El siguiente modelo es conceptual. Los nombres finales de tablas, colecciones, campos, tipos y relaciones físicas pertenecen al diseño técnico.

| Entidad | Atributos relevantes | Relaciones y restricciones |
|---|---|---|
| Cultivo | Identificador, nombre común, tipo/especie, variedad/cultivar opcional, descripción opcional y fechas de creación/actualización si se requieren. | Puede tener una o más configuraciones. Nombre y tipo/especie son obligatorios. |
| Configuración de cultivo | Identificador, cultivo asociado, nombre de configuración, fecha de inicio, temperatura base y fechas de creación/actualización si se requieren. | Pertenece a un solo cultivo. Representa un ciclo o conjunto de parámetros. Tiene una o más etapas. Sus parámetros no se consideran agronómicamente validados. |
| Etapa fenológica configurada | Identificador, nombre, umbral de GDD acumulados y posición/orden. | Pertenece a una configuración concreta. Umbral numérico y no negativo; unicidad y orden deben formalizarse conforme a P-02. |
| Registro diario simulado | Fecha, temperatura mínima, temperatura máxima e indicador de procedencia sintética. | Pertenece a una ejecución/configuración. Debe conservar la marca de simulación. Persistencia pendiente de P-04. |
| Resultado GDD diario | Fecha, GDD diario, GDD acumulado y versión/regla aplicada si es necesario. | Se deriva de registros térmicos y parámetros de la configuración seleccionada. No sustituye los datos de origen. |
| Etapa estimada | Etapa asociada, acumulado evaluado y fecha de evaluación. | Se deriva de comparar el GDD acumulado con los umbrales de la configuración. Es orientativa. |
| Ejecución de simulación | Identificador, configuración asociada, intervalo/semilla/parámetros usados por el generador y momento de ejecución. | Agrupa registros y resultados de una configuración para reproducibilidad, si el diseño acordado conserva ejecuciones. Parámetros exactos pendientes de P-03/P-04. |

## 10.1 Relación entre entidades

- Un **Cultivo** puede tener varias **Configuraciones de cultivo**.
- Una **Configuración de cultivo** pertenece a un solo **Cultivo**.
- Una **Configuración de cultivo** tiene una o más **Etapas fenológicas configuradas**.
- Una **Configuración de cultivo** puede tener una o más **Ejecuciones de simulación**, según la política que se defina.
- Una ejecución puede agrupar **Registros diarios simulados** y sus **Resultados GDD diarios**.
- La **Etapa estimada** se obtiene a partir del acumulado y los umbrales de la configuración seleccionada.

---

# 11. Proceso de cálculo GDD descrito en la especificación

> **Estado importante:** la sección 10 describe dos métodos de cálculo, pero P-01 todavía figura como pregunta abierta. Además, RB-07 menciona máximas y mínimas diarias, mientras que la sección 10 establece el método horario como principal. Antigravity debe conservar esta observación y no declarar cerrada la fórmula hasta que el responsable confirme la decisión.

## 11.1 Parámetros térmicos

Cada configuración necesita:

- **Temperatura base (`Tbase`):** obligatoria. Es el valor de referencia a partir del cual se considera acumulación térmica. Cuando la temperatura sea inferior o igual a este valor, no se acumulan GDD.
- **Temperatura superior (`Tsuperior`):** opcional. Limita las temperaturas que se consideran en el cálculo. Si se configura, debe ser mayor que `Tbase` y estar respaldada por una referencia apropiada para el cultivo.

Los parámetros son proporcionados por el usuario; el sistema no debe inferirlos ni presentarlos como agronómicamente validados.

## 11.2 Método principal descrito: temperaturas horarias

El método principal utiliza las temperaturas registradas durante las 24 horas del día.

1. **Ajustar lecturas.** Si existe `Tsuperior`, cualquier lectura que la supere se reemplaza por ese límite. Si no existe, se utiliza la lectura original.
2. **Calcular promedio horario.** Para cada hora se obtiene el promedio de las lecturas disponibles, después del ajuste cuando corresponda.
3. **Calcular aporte horario.** Se resta `Tbase` al promedio de esa hora. Si el resultado es menor o igual a cero, el aporte es cero. En caso contrario, se divide entre 24.
4. **Obtener GDD diario.** Se suman los aportes de las 24 horas.

Expresión conceptual:

```text
Para cada hora h:
    promedio_h = promedio(lecturas ajustadas de la hora h)
    aporte_h = max(0, promedio_h - Tbase) / 24

GDD_diario = suma(aporte_h para las 24 horas)
```

### Ejemplo del método horario

Parámetros:

- `Tbase = 10 °C`
- `Tsuperior = 30 °C`
- Lecturas en una hora: `28 °C`, `32 °C` y `34 °C`

Ajuste de lecturas: `28 °C`, `30 °C` y `30 °C`.  
Promedio horario: `(28 + 30 + 30) / 3 = 29,33 °C`.  
Aporte de esa hora: `(29,33 - 10) / 24 = 0,806 GDD` aproximadamente.

Este procedimiento se repite para las 24 horas y se suman sus aportes.

## 11.3 Método alternativo descrito: temperaturas mínima y máxima

Se utiliza cuando no existan suficientes datos horarios para completar el cálculo de un día. Se trabaja con las temperaturas mínima y máxima registradas para ese día.

1. **Ajustar temperatura máxima.** Si hay `Tsuperior` y la máxima diaria la supera, utilizar `Tsuperior`; de lo contrario, conservar la máxima registrada.
2. **Ajustar temperatura mínima.** Cuando se haya configurado `Tsuperior`, ajustar la mínima para que no sea inferior a `Tbase`. Si no se configuró `Tsuperior`, conservar la mínima registrada.
3. **Calcular promedio diario.** Sumar la mínima y máxima ajustadas y dividir entre dos.
4. **Calcular GDD diario.** Restar `Tbase` al promedio. Si el resultado es negativo, el GDD del día es cero.

Expresión conceptual:

```text
Tmax_ajustada = min(Tmax, Tsuperior)  // cuando Tsuperior está configurada
Tmin_ajustada = max(Tmin, Tbase)      // cuando Tsuperior está configurada
promedio_diario = (Tmax_ajustada + Tmin_ajustada) / 2
GDD_diario = max(0, promedio_diario - Tbase)
```

Cuando no se configura `Tsuperior`, la especificación indica conservar las temperaturas mínima y máxima originales. La implementación deberá reflejar esa condición.

### Ejemplo del método alternativo

Parámetros y datos:

- `Tbase = 10 °C`
- `Tsuperior = 30 °C`
- Temperatura máxima registrada: `34 °C`
- Temperatura mínima registrada: `8 °C`

Ajustes:

- Máxima ajustada: `30 °C`.
- Mínima ajustada: `10 °C`.
- Promedio diario: `(30 + 10) / 2 = 20 °C`.
- GDD diario: `20 - 10 = 10 GDD`.

## 11.4 Reglas generales del cálculo

- `Tbase` es obligatoria para cada configuración.
- `Tsuperior` es opcional. Si no está definida, no se aplica límite superior.
- Se utiliza un solo método por día. No se mezclan aportes horarios con el cálculo basado en temperaturas mínima y máxima.
- Cuando se utilice el método alternativo, el resultado debe identificarse como tal.
- Cada resultado debe indicar el método aplicado y la disponibilidad/cobertura de los datos utilizados.
- Los GDD diarios se acumulan desde la fecha de inicio de la configuración.
- Los umbrales de etapas deben corresponder al método y parámetros utilizados en esa configuración.
- La frecuencia de generación o registro de temperaturas (mencionada inicialmente como `X` segundos) y la cantidad mínima de datos para considerar completo un día están pendientes de definición.
- Durante el piloto se usan temperaturas sintéticas generadas por software. Nunca deben presentarse como mediciones reales de sensores.

## 11.5 Puntos del cálculo que no se deben asumir

Están pendientes de definición:

- Qué cantidad y distribución de lecturas horarias permite considerar completo un día.
- Qué hacer con días sin lecturas, series incompletas o fechas discontinuas.
- La unidad definitiva de temperatura y la precisión interna.
- La política de redondeo visible.
- Si la fecha de inicio se incluye en el primer día de acumulación.
- Cómo tratar fechas futuras.
- Qué convención aplicar cuando el acumulado es exactamente igual a un umbral.
- Qué mostrar antes del primer umbral y después del último.

---

# 12. Casos límite y manejo de errores

| Caso | Comportamiento requerido o decisión pendiente |
|---|---|
| Nombre de cultivo o tipo/especie vacío | Rechazar el guardado e indicar el campo obligatorio. |
| Nombre de configuración vacío, fecha inválida o temperatura base ausente/no numérica | Rechazar sin crear ni modificar la configuración. Conservar los datos válidos ingresados para facilitar la corrección. |
| Configuración asociada a un cultivo inexistente | Rechazar o informar que el cultivo no existe. No guardar la configuración ni ejecutar cálculos asociados. |
| Eliminación de cultivo con configuraciones asociadas | No dejar configuraciones huérfanas. La política de impedir la eliminación, eliminar configuraciones relacionadas o archivar el cultivo está pendiente de P-13. No implementar eliminación de cultivos sin cerrar esa decisión. |
| Etapa sin nombre, umbral negativo, duplicado o no numérico | Rechazar e identificar la etapa y el campo. La política de duplicados y orden debe seguir P-02. |
| Configuración inexistente al abrir resultados | Informar que el recurso no existe, volver a una vista segura y no ejecutar el cálculo. |
| Sin etapas configuradas | Impedir generar resultados fenológicos o mostrar claramente que faltan umbrales. El flujo exacto depende de P-02. |
| Temperatura mínima mayor que máxima | No calcular ese día e informar del registro inválido. La recuperación u omisión depende de P-03. |
| Serie vacía, fechas discontinuas o valores incompletos | No presentar una acumulación como completa. Informar cobertura; la política de omisión o rechazo depende de P-03. |
| Valores térmicos extremos o no finitos | Validar el dominio permitido según P-03. Nunca aceptar `NaN` o infinito como temperatura válida. |
| Acumulado exactamente igual a un umbral | Aplicar la convención de límites acordada en P-01/P-02, de forma consistente en texto y gráfica. |
| Acumulado inferior al primer umbral o superior al último | Mostrar el estado previo a la primera etapa o posterior a la última según la regla acordada. No extrapolar una etapa inexistente. |
| Error al guardar o servicio/base de datos no disponible | Informar que la operación no se completó. No mostrar éxito si no existe persistencia confirmada. |
| Repetición de solicitud tras pérdida de conexión | Evitar duplicar configuraciones o ejecuciones cuando sea posible. La estrategia de idempotencia se define en el plan técnico. |
| Fallo de un servicio externo de IA | No debe impedir el uso del prototipo; la IA no es una dependencia funcional de ejecución. |
| Despliegue sin certificado o con URL no autorizada | No considerar cumplido el despliegue seguro hasta disponer de HTTPS y acceso institucional aprobados. |

---

# 13. Restricciones técnicas y despliegue

## 13.1 Restricciones conocidas

- Despliegue en servidores de la Carrera de Computación de la UNL, sujeto a autorización y disponibilidad.
- Infraestructura piloto estimada: Linux equivalente a Ubuntu Server 24.04 LTS, 2 vCPU, 4 GB RAM y 20 GB de almacenamiento, sin GPU.
- Acceso web mediante HTTPS por el puerto 443. El puerto 80, si está habilitado, se utiliza solo para redirigir a HTTPS.
- Los puertos de API y base de datos deben permanecer internos y restringidos según la política institucional.
- Node.js LTS/NestJS para el servicio de cálculo; interfaz web y base de datos para configuraciones y, si se decide, datos simulados.
- Docker/Compose solo si la administración del servidor lo autoriza.
- No se requiere broker MQTT ni sensores conectados.
- La actividad de Prácticas Laborales 2 contempla 120 horas para análisis, diseño, construcción, despliegue, verificación y documentación.
- La evaluación se limita a la verificación computacional de GDD y a la ejecución en servidor; no contempla pruebas funcionales estructuradas ni evaluación de usuarios.

## 13.2 Dependencias institucionales

- La Carrera debe asignar acceso, recursos, dominio/subdominio y certificado HTTPS, o indicar el procedimiento institucional correspondiente.
- La administración debe autorizar runtime Node.js, persistencia, puertos, mecanismo de despliegue y eventual uso de contenedores.
- Las políticas institucionales determinan los servicios de IA autorizados y cómo conservar el registro de prompts.
- Los datos personales no forman parte del piloto. Una ampliación que incluya autenticación o analítica de usuarios requiere revisar privacidad y cumplimiento antes de implementarse.

---

# 14. Preguntas abiertas que requieren decisión

Estas preguntas aparecen en la especificación original y deben resolverse antes de implementar el componente afectado. El agente no debe inventar respuestas ni presentar supuestos como decisiones aprobadas.

| ID | Decisión pendiente | Cuándo debe resolverse |
|---|---|---|
| P-01 | Confirmar fórmula GDD, uso o no de límite superior, unidades, precisión y redondeo. También resolver la diferencia entre RB-07 y la sección 10. | Antes de implementar el cálculo y diseñar casos de referencia. |
| P-02 | Definir relación entre umbrales y etapas: acumulación desde fecha de inicio, límite inclusivo, estado anterior a la primera etapa y posterior a la última, etapas obligatorias, duplicados y ordenamiento. Confirmar pertenencia de cada etapa a una configuración concreta. | Antes del modelo de configuración y visualización. |
| P-03 | Definir rango admitido por el generador, generación de mínimas/máximas, duración, frecuencia, semilla reproducible y tratamiento de días faltantes o valores inválidos. | Antes del generador y la verificación. |
| P-04 | Decidir si se persisten series y ejecuciones simuladas o solo configuraciones; definir retención, reinicio y eliminación de datos. | Antes del diseño de persistencia. |
| P-05 | Definir si el piloto es accesible sin inicio de sesión en una red controlada o requiere autenticación institucional. Definir quién puede editar/eliminar configuraciones. | Antes de habilitar acceso en el servidor. |
| P-06 | Definir límites de rendimiento: tamaño máximo de serie, usuarios/solicitudes concurrentes y tiempo p95 para guardar, calcular y cargar gráficos. | Antes de aceptar rendimiento. |
| P-07 | Definir navegadores/versiones y tamaños de pantalla admitidos. | Antes de cerrar compatibilidad de interfaz. |
| P-08 | Definir disponibilidad, respaldo, recuperación, monitoreo y responsable operativo para el piloto de 120 horas. | Antes de poner en servicio. |
| P-09 | Confirmar base de datos y versión aprobadas y disponibles en el servidor. | Antes de implementar persistencia/despliegue. |
| P-10 | Definir quién autoriza dominio/subdominio, certificado, acceso externo y reglas de firewall. | Antes del despliegue publicado. |
| P-11 | Confirmar protocolo del Marco IA593 para registro de prompts y servicios de IA autorizados. | Antes de usar IA generativa con material del proyecto. |
| P-12 | Definir método y formato de entrega de evidencia independiente para comprobar cálculos y funcionamiento en servidor. | Antes de la etapa de verificación. |
| P-13 | Si se incorpora eliminación de cultivos, decidir qué hacer si existen configuraciones asociadas: impedir eliminación, eliminar también las configuraciones o permitir archivar el cultivo. | Antes de incorporar eliminación de cultivos. |

---

# 15. Glosario

| Término | Definición |
|---|---|
| Cultivo | Registro que identifica una especie o tipo vegetal mediante nombre y tipo/especie; puede incluir variedad/cultivar y descripción. |
| Configuración de cultivo | Conjunto de parámetros de cálculo asociado a un cultivo y correspondiente a un ciclo o caso de uso concreto. Contiene fecha de inicio, temperatura base y etapas GDD. |
| GDD / Grados Día de Crecimiento | Medida de acumulación térmica calculada a partir de temperaturas y una temperatura base, conforme a una fórmula especificada. |
| Temperatura base | Umbral térmico inferior configurado para una configuración de cultivo; no se infiere automáticamente. |
| Umbral fenológico | Valor de GDD acumulado asociado por el usuario a una etapa de una configuración. |
| Etapa estimada | Etapa que resulta de comparar el GDD acumulado con los umbrales configurados; es orientativa. |
| Dato sintético/simulado | Valor generado por software que no procede de una medición directa de sensor o estación meteorológica. |
| MVP | Conjunto mínimo de capacidades requeridas para el piloto actual. |
| Trazabilidad | Relación entre necesidad/objetivo, requisito, criterio de aceptación y evidencia de verificación. |

---

# 16. Matriz de prioridades

| Prioridad | Significado | Tratamiento |
|---|---|---|
| MVP | Necesaria para cumplir la propuesta actual. | Debe implementarse o justificarse como pendiente por una dependencia institucional antes de aceptar el piloto. |
| Por definir | El requisito de calidad está reconocido, pero falta una métrica o decisión. | No evaluar con un valor inventado. Resolver la pregunta asociada antes de declarar cumplimiento. |
| Futuro | Capacidad explícitamente fuera del alcance actual. | No incluir en la estimación de 120 horas salvo cambio aprobado de alcance. |

---

# 17. Resultado esperado del prototipo

El prototipo debe permitir recorrer el flujo principal de gestión de cultivos, configuración de ciclos, simulación de temperaturas y consulta de resultados GDD. Debe mostrar de forma comprensible cómo evoluciona la acumulación térmica y cómo se relaciona con los umbrales definidos por el usuario.

La interfaz y los resultados deben comunicar siempre que:

1. Las temperaturas del piloto son sintéticas/simuladas.
2. Los parámetros térmicos y umbrales son ingresados por el usuario y no han sido validados agronómicamente por el sistema.
3. La etapa presentada es una estimación térmica orientativa, no una observación de campo.
4. La fórmula y otros aspectos marcados como pendientes deben confirmarse antes de considerar definitivo el cálculo.

**Criterio general de finalización:** el prototipo cubre los requisitos MVP aplicables, conserva la relación entre cultivos, configuraciones y etapas, identifica los datos simulados, presenta los resultados y permite verificar el cálculo con series de referencia independientes, sin incorporar funcionalidades excluidas del piloto.

---

## Fuente

Contenido organizado a partir de **Especificación del proyecto: Módulo web para estimar el desarrollo fenológico mediante Grados Día de Crecimiento (GDD)**, Universidad Nacional de Loja, Carrera de Computación, versión 1.1, 26 de noviembre de 2026. Se preservan las decisiones pendientes de la fuente y se señala expresamente la diferencia entre RB-07, P-01 y el proceso descrito en la sección 10.
