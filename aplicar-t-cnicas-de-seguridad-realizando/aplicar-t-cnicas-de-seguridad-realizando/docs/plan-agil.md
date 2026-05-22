# Plan Agil

## Vision

Construir una prueba de concepto funcional de integracion segura entre dos sistemas web, demostrando IAM centralizado, SSO, MFA, federacion de usuarios, cifrado de tramas con KMS y verificacion estatica de seguridad.

## Roles

| Rol | Responsabilidad |
| --- | --- |
| Product Owner | Define alcance academico y criterios de entrega |
| Scrum Master | Gestiona impedimentos y tiempos |
| Equipo de desarrollo | Implementa A, B, IAM, KMS y pruebas |
| Seguridad | Revisa controles, riesgos y analisis estatico |

## Backlog priorizado

| Orden | Item | Estimacion |
| --- | --- | --- |
| 1 | Configurar Keycloak y clientes OIDC | 5 |
| 2 | Implementar login SSO en A y B | 8 |
| 3 | Activar OTP TOTP | 5 |
| 4 | Configurar federacion LDAP | 8 |
| 5 | Implementar Vault Transit KMS | 5 |
| 6 | Cifrar request en A y descifrar en B | 8 |
| 7 | Documentar arquitectura y flujo | 3 |
| 8 | Ejecutar Semgrep y documentar evidencia | 3 |

## Sprint unico de 8 horas

| Hora | Actividad | Entregable |
| --- | --- | --- |
| 1 | Preparacion de repositorio y Docker Compose | Infraestructura base |
| 2 | Keycloak realm, clientes y usuarios | IAM inicial |
| 3 | Login OIDC en Sistema A y B | SSO funcional |
| 4 | OTP y federacion LDAP | MFA y federacion configurados |
| 5 | Vault Transit y llave KMS | KMS operativo |
| 6 | Integracion A -> B cifrada | Servicio seguro |
| 7 | Semgrep y pruebas funcionales | Evidencias tecnicas |
| 8 | Documentacion final y checklist | Entrega completa |

## Definicion de terminado

- Los servicios levantan con Docker Compose.
- Keycloak autentica a los usuarios.
- La misma sesion permite ingresar a A y B.
- OTP esta configurado como segundo factor.
- Existe proveedor LDAP para federacion.
- A envia a B una trama cifrada.
- B descifra usando KMS y responde.
- La solucion incluye documentacion y plan de pruebas.
- Existe configuracion de analisis estatico.

