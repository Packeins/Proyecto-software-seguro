# Historias de Usuario

| ID | Historia | Criterios de aceptacion | Prioridad | Estimacion |
| --- | --- | --- | --- | --- |
| HU-01 | Como usuario quiero iniciar sesion en un portal central para acceder al Sistema A. | Login redirige a Keycloak; credenciales validas permiten ingreso; credenciales invalidas fallan. | Alta | 5 |
| HU-02 | Como usuario quiero ingresar al Sistema B sin autenticarme nuevamente. | Tras iniciar en A, al abrir B se reutiliza la sesion SSO. | Alta | 5 |
| HU-03 | Como administrador quiero exigir OTP para reducir riesgo de robo de password. | Al primer ingreso Keycloak solicita configurar app movil OTP; siguientes ingresos piden codigo. | Alta | 5 |
| HU-04 | Como administrador quiero federar usuarios desde LDAP. | Keycloak muestra proveedor LDAP activo; usuarios LDAP pueden sincronizarse o consultarse. | Media | 8 |
| HU-05 | Como Sistema A quiero enviar una solicitud cifrada a Sistema B. | A envia solo ciphertext; B no recibe texto claro desde A. | Alta | 8 |
| HU-06 | Como Sistema B quiero descifrar solicitudes usando KMS. | B descifra mediante Vault Transit y procesa el JSON original. | Alta | 8 |
| HU-07 | Como equipo de seguridad quiero revisar brechas con analisis estatico. | Semgrep ejecuta reglas y genera hallazgos o evidencia sin errores criticos. | Media | 3 |
| HU-08 | Como docente quiero revisar una arquitectura documentada. | Existe documento con componentes, flujos, riesgos y mitigaciones. | Alta | 3 |

