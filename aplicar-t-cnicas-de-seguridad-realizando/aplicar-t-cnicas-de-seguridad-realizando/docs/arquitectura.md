# Arquitectura de Seguridad

## Proposito

Integrar dos aplicaciones web, Sistema A y Sistema B, aplicando control centralizado de identidades, SSO, segundo factor de autenticacion, federacion de usuarios y cifrado de tramas mediante un KMS de tercero.

## Componentes

| Componente | Responsabilidad | Puerto |
| --- | --- | --- |
| Sistema A | Frontend/backend que inicia la integracion segura | 3001 |
| Sistema B | Frontend/backend que expone el servicio seguro | 3002 |
| Keycloak | IAM: autenticacion, autorizacion, SSO, OTP | 8080 |
| OpenLDAP | Repositorio federado de usuarios | 389 |
| Vault Transit | KMS para cifrar y descifrar tramas | 8200 |

## Decisiones de seguridad

- Autenticacion: OpenID Connect con flujo Authorization Code.
- Autorizacion: roles de realm `app-user` y `app-admin`.
- SSO: ambos sistemas usan el mismo realm de Keycloak.
- MFA: OTP TOTP configurado como accion requerida del usuario.
- Federacion: Keycloak se conecta a OpenLDAP como proveedor externo de usuarios.
- Cifrado: Vault Transit cifra en Sistema A y descifra en Sistema B usando AES-GCM.
- Segmentacion: Docker networks separan la red de A, B e identidad.
- Defensa HTTP: Express usa Helmet y limite de tamano en JSON.

## Flujo de identidad

1. El usuario solicita acceso al Sistema A o B.
2. La aplicacion redirige al realm `secure-integration` de Keycloak.
3. Keycloak valida usuario/password contra usuario local o LDAP federado.
4. Si el usuario no tiene OTP registrado, Keycloak solicita enrolamiento.
5. Keycloak emite tokens OIDC y crea sesion centralizada.
6. Al abrir el otro sistema, Keycloak reutiliza la sesion SSO.

## Flujo KMS

1. Sistema A arma la trama JSON.
2. Sistema A envia el JSON en base64 a Vault Transit `transit/encrypt/integration-key`.
3. Vault devuelve un `ciphertext` con prefijo `vault:v1`.
4. Sistema A invoca `POST /api/secure-request` de Sistema B con la trama cifrada.
5. Sistema B valida token interno de servicio.
6. Sistema B envia el `ciphertext` a Vault Transit `transit/decrypt/integration-key`.
7. Sistema B procesa el JSON descifrado y devuelve respuesta.

## Diagrama

```mermaid
sequenceDiagram
  actor Usuario
  participant A as Sistema A
  participant B as Sistema B
  participant KC as Keycloak
  participant LDAP as OpenLDAP
  participant KMS as Vault Transit

  Usuario->>A: Acceso web
  A->>KC: Redirect OIDC
  KC->>LDAP: Consulta usuario federado
  KC->>Usuario: Password + OTP
  KC-->>A: Tokens y sesion SSO
  Usuario->>A: Invocar servicio B
  A->>KMS: Encrypt(JSON)
  KMS-->>A: Ciphertext
  A->>B: POST request cifrado
  B->>KMS: Decrypt(ciphertext)
  KMS-->>B: Plaintext
  B-->>A: Resultado procesado
```

## Riesgos y mitigaciones

| Riesgo | Mitigacion |
| --- | --- |
| Robo de credenciales | MFA OTP obligatorio |
| Reutilizacion de sesiones | Cookies OIDC gestionadas por libreria y logout centralizado |
| Exposicion de datos en transito entre A y B | Trama cifrada por KMS |
| Acceso directo al API de B | Header interno y red separada |
| Secretos hardcodeados en demo | Documentado como no productivo; en produccion usar variables seguras y politicas Vault |

