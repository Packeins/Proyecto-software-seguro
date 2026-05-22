# Informe Final: Integracion Segura entre Sistema A y Sistema B

## 1. Resumen ejecutivo

Se implemento una solucion de integracion segura entre dos aplicaciones web, Sistema A y Sistema B. La solucion usa Keycloak como herramienta de control de identidades, OpenLDAP como fuente federada de usuarios y HashiCorp Vault Transit como KMS de tercero para cifrar y descifrar las tramas intercambiadas.

La implementacion cubre autenticacion, autorizacion, SSO, segundo factor OTP con aplicacion movil, federacion de usuarios, invocacion segura de servicios y analisis estatico de codigo.

## 2. Alcance tecnico

| Requisito | Implementacion |
| --- | --- |
| Sistemas A y B web | Node.js + Express |
| Servidores diferentes | Servicios separados en Docker Compose y redes distintas |
| Usuario y password | Login centralizado en Keycloak |
| A invoca servicio de B | Endpoint `POST /api/secure-request` en Sistema B |
| Autenticacion | OpenID Connect Authorization Code |
| Autorizacion | Roles `app-user` y `app-admin` |
| SSO | Realm unico `secure-integration` |
| Segundo factor | TOTP por app movil |
| Federacion | OpenLDAP integrado a Keycloak |
| KMS | Vault Transit |
| Cifrado de trama | A cifra con Vault y B descifra con Vault |
| Analisis estatico | Semgrep con reglas de seguridad |

## 3. Arquitectura

La arquitectura se compone de cinco servicios principales:

- Sistema A: inicia sesion por Keycloak y consume el servicio de B.
- Sistema B: inicia sesion por Keycloak y procesa solicitudes cifradas.
- Keycloak: administra identidad, SSO, roles, MFA y federacion.
- OpenLDAP: directorio federado de usuarios.
- Vault Transit: KMS responsable de cifrado y descifrado.

```mermaid
flowchart LR
  U[Usuario] --> KC[Keycloak]
  KC --> LDAP[OpenLDAP]
  KC --> A[Sistema A]
  KC --> B[Sistema B]
  A --> KMS[Vault Transit KMS]
  A -->|Ciphertext| B
  B --> KMS
```

## 4. Flujo de autenticacion y SSO

1. El usuario abre Sistema A.
2. Sistema A redirige a Keycloak.
3. Keycloak valida credenciales locales o federadas.
4. Keycloak solicita OTP TOTP.
5. Sistema A recibe tokens OIDC.
6. El usuario abre Sistema B y Keycloak reutiliza la sesion central.

## 5. Flujo de cifrado con KMS

1. Sistema A genera un JSON de negocio.
2. Sistema A envia el contenido a Vault Transit para cifrado.
3. Vault devuelve un `ciphertext`.
4. Sistema A envia el `ciphertext` al endpoint de Sistema B.
5. Sistema B valida el token interno de invocacion.
6. Sistema B usa Vault Transit para descifrar.
7. Sistema B procesa el JSON en texto claro dentro de su propio entorno.

## 6. Evidencias esperadas

- Login con `alice` y configuracion OTP.
- Acceso a Sistema B sin volver a escribir credenciales.
- Usuario federado `bob` disponible desde OpenLDAP.
- Trama enviada con prefijo `vault:v1`.
- Respuesta de Sistema B mostrando que el request fue descifrado.
- Ejecucion de Semgrep mediante `scripts/scan-security.ps1`.

## 7. Plan agil

El proyecto se planifico como un sprint unico de 8 horas, priorizando primero identidad y SSO, luego KMS e integracion cifrada, y finalmente documentacion y analisis estatico.

Historias principales:

- HU-01: Login centralizado.
- HU-02: SSO entre A y B.
- HU-03: OTP con app movil.
- HU-04: Federacion LDAP.
- HU-05: Cifrado de request en A.
- HU-06: Descifrado en B mediante KMS.
- HU-07: Verificacion estatica.
- HU-08: Documentacion de arquitectura.

## 8. Instrucciones de ejecucion

```powershell
docker compose up -d --build
.\scripts\setup-vault.ps1
```

Abrir:

- Sistema A: http://localhost:3001
- Sistema B: http://localhost:3002
- Keycloak: http://localhost:8080
- Vault: http://localhost:8200

## 9. Conclusiones

La solucion demuestra una integracion segura extremo a extremo: los usuarios se autentican una sola vez mediante Keycloak, se exige segundo factor OTP, se pueden federar identidades desde LDAP y la comunicacion funcional entre Sistema A y Sistema B evita transportar datos sensibles en texto claro gracias al uso de Vault Transit como KMS.

