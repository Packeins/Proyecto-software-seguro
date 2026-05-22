# Plan de Pruebas y Evidencias

## Prueba 1: Levantamiento

Comando:

```powershell
docker compose up -d --build
```

Resultado esperado:

- Contenedores `keycloak`, `ldap`, `vault`, `sistema-a` y `sistema-b` en estado running.

## Prueba 2: KMS

Comando:

```powershell
.\scripts\setup-vault.ps1
```

Resultado esperado:

- Llave `integration-key` creada en Vault Transit.

## Prueba 3: Autenticacion y OTP

Pasos:

1. Abrir http://localhost:3001.
2. Iniciar sesion con `alice` / `Alice123!`.
3. Configurar OTP con una app movil.
4. Completar login con codigo TOTP.

Resultado esperado:

- Sistema A muestra sesion activa.

## Prueba 4: SSO

Pasos:

1. Con sesion activa en A, abrir http://localhost:3002.

Resultado esperado:

- Sistema B ingresa sin pedir nuevamente usuario/password.

## Prueba 5: Integracion cifrada A -> B

Pasos:

1. En Sistema A, seleccionar "Enviar request cifrado a B".

Resultado esperado:

- Se visualiza un `ciphertext` con prefijo `vault:v1`.
- Sistema B devuelve el JSON descifrado y procesado.

## Prueba 6: Federacion de usuarios

Pasos:

1. Abrir Keycloak Admin.
2. Ir a User federation.
3. Validar proveedor `openldap-federation`.
4. Ejecutar sincronizacion o buscar el usuario `bob`.

Resultado esperado:

- Keycloak consulta el directorio LDAP configurado y encuentra el usuario federado `bob`.

## Prueba 7: Analisis estatico

Comando:

```powershell
.\scripts\scan-security.ps1
```

Resultado esperado:

- Semgrep ejecuta las reglas de seguridad.
- No deben existir hallazgos `ERROR` en el codigo de los sistemas.
