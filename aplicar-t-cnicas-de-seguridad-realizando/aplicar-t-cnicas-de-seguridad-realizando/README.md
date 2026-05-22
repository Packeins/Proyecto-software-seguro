# Proyecto: Integracion Segura entre Sistema A y Sistema B

Entregable academico completo para aplicar tecnicas de seguridad en una integracion entre dos aplicaciones web desplegadas en servidores diferentes.

## Componentes

- Sistema A: aplicacion web Node.js/Express. Permite login SSO y consume un servicio seguro de Sistema B.
- Sistema B: aplicacion web Node.js/Express. Permite login SSO y expone un servicio que recibe tramas cifradas.
- Keycloak: control de identidades para autenticacion, autorizacion, SSO, MFA OTP y federacion de usuarios.
- OpenLDAP: directorio externo para federacion de usuarios.
- HashiCorp Vault Transit: KMS de tercero para cifrar en A y descifrar en B.
- Semgrep: verificacion estatica de codigo para brechas de seguridad.

## Arquitectura

```mermaid
flowchart LR
  U[Usuario] --> KC[Keycloak SSO + MFA OTP]
  KC --> LDAP[OpenLDAP<br/>Federacion de usuarios]
  KC --> A[Sistema A<br/>localhost:3001]
  KC --> B[Sistema B<br/>localhost:3002]
  A -->|1. Solicita cifrado| V[Vault Transit KMS]
  V -->|2. Ciphertext| A
  A -->|3. Request cifrado| B
  B -->|4. Solicita descifrado| V
  V -->|5. Plaintext| B
```

## Requisitos

- Docker Desktop
- PowerShell
- Node.js solo si se desea ejecutar los sistemas fuera de Docker

## Puesta en marcha

1. Levantar la infraestructura:

```powershell
docker compose up -d --build
```

2. Crear la llave KMS en Vault:

```powershell
.\scripts\setup-vault.ps1
```

3. Abrir los servicios:

- Sistema A: http://localhost:3001
- Sistema B: http://localhost:3002
- Keycloak: http://localhost:8080
- Vault: http://localhost:8200

Nota: dentro de Docker los sistemas usan `host.docker.internal:8080` para resolver el emisor OIDC de Keycloak y mantener el flujo accesible desde el navegador.

## Credenciales

Keycloak admin:

- Usuario: `admin`
- Password: `admin`

Usuario local de prueba:

- Usuario: `alice`
- Password: `Alice123!`
- Accion requerida: configurar OTP con Google Authenticator, Microsoft Authenticator, FreeOTP o similar.

Usuarios federados por LDAP:

- DN base: `dc=example,dc=org`
- Usuario demo precargado: `bob`
- Password LDAP: `Bob123!`

## Flujo funcional

1. El usuario entra al Sistema A.
2. Sistema A redirige a Keycloak.
3. Keycloak autentica, solicita OTP y crea sesion SSO.
4. El usuario entra al Sistema B sin repetir credenciales porque comparte sesion SSO.
5. En Sistema A se invoca "Enviar request cifrado a B".
6. Sistema A solicita a Vault Transit cifrar el JSON del request.
7. Sistema A envia a B unicamente el `ciphertext`.
8. Sistema B solicita a Vault Transit descifrar y procesa el contenido.

## Verificacion estatica

Ejecutar:

```powershell
docker run --rm -v ${PWD}:/src semgrep/semgrep semgrep --config /src/semgrep/semgrep.yml /src
```

Tambien se puede usar:

```powershell
.\scripts\scan-security.ps1
```

## Documentos de entrega

- [Documento de arquitectura](docs/arquitectura.md)
- [Plan agil](docs/plan-agil.md)
- [Historias de usuario](docs/historias-usuario.md)
- [Plan de pruebas y evidencias](docs/plan-pruebas.md)
- [Checklist de entrega](docs/checklist-entrega.md)
