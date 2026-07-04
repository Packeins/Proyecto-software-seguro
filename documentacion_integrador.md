# Documentación Metodológica y Ética del Proyecto Integrador
**Curso:** Desarrollo de Software Seguro (ISWZ3206)  
**Facultad de Ingeniería y Ciencias Aplicadas (UDLA)**  

Este documento reúne el planteamiento ágil del proyecto (historias de usuario, estimación, planificación de sprints) y el análisis de ética algorítmica y discriminación exigidos para la entrega final.

---

## Part I: Planteamiento del Proyecto (Esquema Ágil)

Para el desarrollo del sistema se utilizó la metodología ágil **Scrum**, permitiendo entregas incrementales y priorizando la mitigación de riesgos de seguridad de forma temprana.

### 1. Historias de Usuario (HUs)

#### HU-01: Autenticación Centralizada y Multifactor (MFA)
*   **Como:** Administrador de Seguridad del sistema.
*   **Quiero:** Que todos los usuarios se autentiquen a través de un único portal (Keycloak) integrado con el directorio activo (LDAP) y que se les exija un segundo factor de autenticación (TOTP).
*   **Para:** Garantizar la identidad de los usuarios y mitigar ataques de robo de credenciales o fuerza bruta.
*   **Criterios de Aceptación:**
    1. El login debe redirigir a la interfaz unificada de Keycloak.
    2. Las credenciales de usuarios corporativos se validan contra el servidor LDAP.
    3. En el primer inicio de sesión se debe obligar al usuario a registrar su OTP usando una app móvil (Google Authenticator/FreeOTP).
    4. Los intentos fallidos seguidos bloquean temporalmente la cuenta.

#### HU-02: Control de Acceso Basado en Roles (RBAC)
*   **Como:** Administrador funcional de la plataforma.
*   **Quiero:** Que las aplicaciones A y B lean los roles del usuario desde el token JWT emitido y restrinjan las acciones según su nivel de autorización.
*   **Para:** Evitar que usuarios estándar ejecuten acciones de administración (ej. eliminar empleados en App A).
*   **Criterios de Aceptación:**
    1. El JWT devuelto por Keycloak debe incluir la lista de roles del usuario.
    2. Intentar eliminar un registro en App A sin el rol `app-admin` debe devolver un error HTTP `403 Forbidden`.
    3. Los usuarios con rol `app-user` solo pueden visualizar los datos.

#### HU-03: Single Sign-On (SSO) y Single Logout (SLO)
*   **Como:** Usuario final de la organización.
*   **Quiero:** Iniciar sesión una sola vez y poder acceder a las Apps A y B sin volver a escribir mis credenciales, y que al cerrar sesión en cualquiera de ellas, se cierre en ambas.
*   **Para:** Mejorar la experiencia de usuario y garantizar que no queden sesiones huérfanas activas en terminales compartidas.
*   **Criterios de Aceptación:**
    1. Si tengo sesión iniciada en App A, ingresar a App B debe saltar el login automáticamente.
    2. Presionar "Cerrar Sesión" en App A debe destruir la cookie de sesión local y la de App B de forma sincronizada mediante Front-channel Logout.
    3. Presionar "Cerrar Sesión" en App B debe propagar la destrucción de la sesión hacia App A.

#### HU-04: Comunicación Segura Server-to-Server (S2S) con KMS
*   **Como:** Desarrollador del sistema.
*   **Quiero:** Cifrar payloads sensibles de la App A antes de enviarlos a la App B usando llaves gestionadas en HashiCorp Vault.
*   **Para:** Garantizar la confidencialidad e integridad de la comunicación y evitar exponer secretos o llaves simétricas en el código fuente.
*   **Criterios de Aceptación:**
    1. La App A no almacena llaves de cifrado locales; las solicita o delega el cifrado a Vault mediante el motor Transit.
    2. La App B valida el token JWT RS256 de la App A antes de aceptar la trama.
    3. La App B solicita a Vault la desencriptación del payload y procesa el texto en claro solo si el token es válido.

---

### 2. Estimación y Planificación de Historias
Se utilizó la escala de Fibonacci para estimar el esfuerzo de cada HU en **Story Points (SP)**.

| ID | Historia de Usuario | Esfuerzo (SP) | Justificación |
| :--- | :--- | :---: | :--- |
| **HU-01** | Autenticación Centralizada (OIDC + LDAP + MFA) | **8 SP** | Alta complejidad debido a la integración y configuración de LDAP federado con Keycloak y la política obligatoria de TOTP. |
| **HU-02** | Control de Acceso Basado en Roles (RBAC) | **3 SP** | Complejidad moderada. Requiere configurar los mapeadores de roles en Keycloak e inspeccionar los claims del JWT en Express y FastAPI. |
| **HU-03** | Single Sign-On (SSO) y Single Logout (SLO) | **5 SP** | Complejidad alta. Implementar Single Logout requiere configurar correctamente iframe de Front-channel en Keycloak y definir controladores de cookies en Node/Python. |
| **HU-04** | Comunicación Segura S2S con KMS | **8 SP** | Complejidad alta. Requiere interactuar con las APIs de HashiCorp Vault Transit, configurar Client Credentials en Keycloak, y validar firmas de tokens asimétricos RS256. |

*   **Velocidad Promedio Estimada del Equipo:** 12 SP por Sprint.
*   **Esfuerzo Total del Proyecto:** 24 Story Points.

---

### 3. Planificación de Sprints y Roadmap

#### Sprint 1: Setup de Infraestructura y Base de Identidad (Esfuerzo: 8 SP)
*   **Meta:** Configurar el entorno Docker con bases de datos aisladas, servidor OpenLDAP de prueba y servidor Keycloak.
*   **Entregables:**
    *   `docker-compose.yml` funcional con servicios de base de datos aislados.
    *   LDAP poblado con el usuario `bob`.
    *   Realm de Keycloak configurado con federación LDAP activa.

#### Sprint 2: Integración de Aplicaciones y Control de Acceso (Esfuerzo: 8 SP)
*   **Meta:** Integrar App A y App B al flujo de SSO de Keycloak y forzar MFA.
*   **Entregables:**
    *   Flujo de login OIDC en App A y App B.
    *   Registro de TOTP funcional en dispositivos móviles para los usuarios.
    *   Implementación de validación de roles en endpoints (RBAC).

#### Sprint 3: Cifrado KMS, Cierre de Sesión Unificado y Calidad (Esfuerzo: 8 SP)
*   **Meta:** Cifrar la comunicación Server-to-Server y asegurar el ciclo de vida del logout junto a la verificación estática del código.
*   **Entregables:**
    *   Endpoint `/api/test-s2s` y `/api/servicio_protegido` comunicándose con cifrado Vault Transit.
    *   Single Logout (SLO) simétrico en `/frontchannel_logout` para ambas aplicaciones.
    *   Auditoría SAST y remediación de brechas críticas.

---

## Part II: Análisis de Ética Algorítmica y Discriminación

En el desarrollo de software moderno, especialmente en sistemas de autenticación y control de identidades (IAM), las decisiones de diseño pueden generar sesgos, exclusión o violaciones a la privacidad si no se evalúan críticamente.

### 1. Sesgos y Equidad en la Asignación de Permisos
El sistema implementa **RBAC (Role-Based Access Control)**. Desde una perspectiva ética, esto promueve la **neutralidad algorítmica** y la justicia procedimental:
*   Las decisiones de acceso no se basan en criterios subjetivos, demográficos o discrecionales del sistema, sino estrictamente en roles predefinidos y aprobados (`app-admin` o `app-user`).
*   Esto previene la discriminación directa, asegurando que cualquier usuario con el mismo rol tenga idénticas capacidades dentro de la plataforma.

### 2. Accesibilidad e Inclusión frente a la Autenticación Multifactor (MFA)
El uso obligatorio de MFA/TOTP mediante aplicaciones móviles externas (como Google Authenticator) introduce un **sesgo de exclusión tecnológica**:
*   **Barrera de Dispositivos:** Se asume que todos los usuarios poseen un smartphone moderno compatible con apps de autenticación, lo cual puede discriminar a personal administrativo de menor rango o contratistas externos que no cuenten con dispositivos corporativos.
*   **Barrera de Accesibilidad Física:** Las personas con discapacidades visuales o motoras severas pueden tener dificultades para transcribir códigos OTP de 6 dígitos en una ventana de tiempo de 30 segundos.
*   **Mitigaciones Propuestas:**
    1.  **Canales Alternativos de MFA:** Integrar llaves de seguridad físicas compatibles con el estándar FIDO2/WebAuthn (ej. YubiKeys), que permiten autenticación con un solo toque y son altamente accesibles.
    2.  **Códigos de Respaldo Imprimibles:** Proveer una lista de códigos de recuperación de un solo uso para usuarios que no dispongan de smartphone.

### 3. Privacidad de Datos y Cumplimiento Legal (LOPDP Ecuador)
Dado que el proyecto se contextualiza bajo el marco de la Universidad de las Américas en Ecuador, el sistema debe alinearse a la **Ley Orgánica de Protección de Datos Personales (LOPDP)**:
*   **Minimización de Datos:** Los tokens JWT solo exponen información básica de identidad (`email`, `username`, `firstName`, `lastName`). No se propagan datos sensibles ni metadatos innecesarios a los microservicios.
*   **Consentimiento y Trazabilidad:** Al centralizar la identidad en Keycloak y federar con LDAP, se facilita el ejercicio de los derechos ARCO (Acceso, Rectificación, Cancelación y Oposición) del ciudadano ecuatoriano. Si un usuario revoca su consentimiento, se le puede dar de baja en el directorio activo LDAP, anulando inmediatamente su acceso a todo el ecosistema de aplicaciones asociadas de forma centralizada.
