# Reporte de Auditoría de Código Estático (SAST)
**Curso:** Desarrollo de Software Seguro (ISWZ3206)  
**Facultad de Ingeniería y Ciencias Aplicadas (UDLA)**  
**Herramienta Utilizada:** Semgrep CLI  
**Configuración de Reglas:** [semgrep.yml](file:///c:/Users/esteb/Documents/proyecto%20desarrollo%20seguro%20de%20software/semgrep/semgrep.yml)  

Este documento registra los hallazgos identificados en la base de código de las aplicaciones A y B durante el Sprint 3 mediante análisis estático, sirviendo como insumo de auditoría para la presentación final.

---

## 1. Resumen Ejecutivo de Hallazgos

| ID Hallazgo | Gravedad | Regla Semgrep | Archivo / Línea | Estado |
| :--- | :--- | :--- | :--- | :---: |
| **SAST-01** | 🔴 ERROR | `express-missing-helmet` | [app_a/index.js](file:///c:/Users/esteb/Documents/proyecto%20desarrollo%20seguro%20de%20software/app_a/index.js) | ⚠️ Pendiente |
| **SAST-02** | 🟡 WARNING | `no-hardcoded-vault-root-token` | [app_a/index.js:L96](file:///c:/Users/esteb/Documents/proyecto%20desarrollo%20seguro%20de%20software/app_a/index.js#L96) | ⚠️ Pendiente |
| **SAST-03** | 🟡 WARNING | `unsafe-json-size` | [app_a/index.js:L35](file:///c:/Users/esteb/Documents/proyecto%20desarrollo%20seguro%20de%20software/app_a/index.js#L35) | ⚠️ Pendiente |

---

## 2. Detalle Teórico y Técnico de Vulnerabilidades

### SAST-01: Ausencia del Middleware Helmet
*   **Gravedad:** 🔴 ERROR
*   **Mensaje de la Regla:** *Las aplicaciones Express deben usar helmet() para cabeceras seguras.*
*   **Código Afectado:** 
    ```javascript
    // app_a/index.js
    const app = express();
    // Falta: app.use(helmet());
    ```
*   **Riesgo de Seguridad:** La aplicación web queda expuesta a ataques en el navegador del cliente al no enviar cabeceras restrictivas:
    *   **Clickjacking:** Ante la ausencia de `X-Frame-Options`, la aplicación puede ser renderizada dentro de un iframe malicioso para engañar al usuario.
    *   **XSS (Cross-Site Scripting):** La falta de un `Content-Security-Policy` (CSP) estricto facilita la ejecución de scripts no autorizados si hay inyecciones en el DOM.

---

### SAST-02: Token de Vault en Duro (Hardcoded Secret)
*   **Gravedad:** 🟡 WARNING
*   **Mensaje de la Regla:** *No usar token root de Vault en codigo fuente productivo. Mover a gestor de secretos.*
*   **Código Afectado:**
    ```javascript
    // app_a/index.js (Línea 96)
    const vaultToken = 'root'; // Root token usado en dev mode
    ```
    *(Nota: La aplicación B en [app_b/main.py:L185](file:///c:/Users/esteb/Documents/proyecto%20desarrollo%20seguro%20de%20software/app_b/main.py#L185) también expone `"X-Vault-Token": "root"`).*
*   **Riesgo de Seguridad:** Si un atacante accede al código fuente (a través de un repositorio filtrado o vulneración del servidor), obtiene control administrativo inmediato sobre el KMS (Vault). Esto compromete la integridad del descifrado de todas las tramas simétricas y el acceso a otros secretos del sistema.

---

### SAST-03: Tamaño de Payload JSON sin Limitar
*   **Gravedad:** 🟡 WARNING
*   **Mensaje de la Regla:** *Definir limite de tamano para JSON evita abuso de payloads.*
*   **Código Afectado:**
    ```javascript
    // app_a/index.js (Línea 35)
    app.use(express.json());
    ```
*   **Riesgo de Seguridad:** Por defecto, el parser de Express procesa payloads JSON de tamaños considerables. Un atacante puede enviar peticiones maliciosas con cuerpos JSON masivos (de varios megabytes) de forma concurrente, saturando la memoria RAM y el procesador de Node.js (que corre en un único hilo), gatillando una **Denegación de Servicio (DoS)** por *Out Of Memory*.

---

## 3. Plan de Remediación Propuesto

Para mitigar estos riesgos en el siguiente sprint de robustecimiento, se proponen las siguientes acciones de código:

1.  **Instalar y configurar Helmet:**
    ```bash
    npm install helmet
    ```
    E inyectarlo inmediatamente al inicio de `index.js`:
    ```javascript
    const helmet = require('helmet');
    app.use(helmet());
    ```
2.  **Limitar el tamaño del JSON Parser:**
    Modificar el middleware de Express:
    ```javascript
    app.use(express.json({ limit: '10kb' })); // Limita payloads JSON a un máximo de 10 KB
    ```
3.  **Externalizar Secretos y Tokens:**
    *   Implementar un archivo `.env` en producción.
    *   Cargar las credenciales en memoria mediante `process.env.VAULT_TOKEN` y `os.environ.get("VAULT_TOKEN")`.
    *   Configurar un perfil de lectura restringido en Vault (AppRole) en lugar de utilizar el token "root" de superadministrador.
