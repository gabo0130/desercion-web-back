Prueba rápida de la API (Login y `/auth/me`)

Requisitos:

- Ejecutar la aplicación (Nest) en `http://localhost:3000` (por defecto).
- Tener credenciales válidas en la base de datos.

1. Iniciar el servidor (en tu entorno local):

```bash
npm install
npm run start:dev
```

2. Probar con el script PowerShell incluido:

Desde PowerShell en Windows ejecuta:

```powershell
.\scripts\test-api.ps1 -BaseUrl 'http://localhost:3000' -Email 'usuario@example.com' -Password 'tu_password'
```

Este script realiza:

- POST `/auth/login` con `email` y `password`.
- Imprime el `token`, el `user` y el `menu` recibido.
- GET `/auth/me` con el `Authorization: Bearer <token>` y muestra la respuesta.

Si prefieres `curl`, aquí están los comandos equivalentes:

```bash
# Login
curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"usuario@example.com","password":"tu_password"}'

# Una vez obtengas el token (variable TOKEN), ejecutar:
curl -s -X GET http://localhost:3000/auth/me -H "Authorization: Bearer $TOKEN"
```

Notas:

- Asegúrate de usar las credenciales reales del entorno.
- Si la app corre en otro puerto/host, adapta `-BaseUrl`.
- El script muestra errores HTTP y mensajes de excepción para ayudar el diagnóstico.
