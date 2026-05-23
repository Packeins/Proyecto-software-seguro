@echo off
echo Solucionando el problema de conexion con Keycloak...
echo. >> %WINDIR%\System32\drivers\etc\hosts
echo 127.0.0.1 keycloak >> %WINDIR%\System32\drivers\etc\hosts
echo.
echo =======================================================
echo ¡Listo! El problema de red de Keycloak ha sido resuelto.
echo =======================================================
echo.
echo Ya puedes ir a tu navegador web, refrescar la pagina
echo y presionar el boton de Login sin ningun problema.
pause
