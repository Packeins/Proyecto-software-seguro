import express from "express";
import helmet from "helmet";
import { auth, requiresAuth } from "express-openid-connect";

const app = express();
app.use(express.json({ limit: "32kb" }));
app.use(helmet());

const config = {
  authRequired: false,
  auth0Logout: true,
  issuerBaseURL: process.env.ISSUER_BASE_URL,
  baseURL: process.env.APP_BASE_URL,
  clientID: process.env.CLIENT_ID,
  secret: process.env.SESSION_SECRET,
  clientSecret: process.env.CLIENT_SECRET,
  authorizationParams: {
    response_type: "code",
    scope: "openid profile email roles"
  }
};

app.use(auth(config));

async function vaultEncrypt(payload) {
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8").toString("base64");
  const response = await fetch(`${process.env.VAULT_ADDR}/v1/transit/encrypt/${process.env.VAULT_TRANSIT_KEY}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Vault-Token": process.env.VAULT_TOKEN
    },
    body: JSON.stringify({ plaintext })
  });

  if (!response.ok) {
    throw new Error(`Vault encrypt failed: ${response.status}`);
  }

  const body = await response.json();
  return body.data.ciphertext;
}

app.get("/", (req, res) => {
  const user = req.oidc.user;
  res.type("html").send(`
    <!doctype html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>Sistema A</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 0; background: #f5f7fb; color: #1d2433; }
        main { max-width: 900px; margin: 48px auto; padding: 32px; background: white; border: 1px solid #d9e0ea; border-radius: 8px; }
        a, button { display: inline-block; margin: 8px 8px 8px 0; padding: 10px 14px; border-radius: 6px; border: 1px solid #2563eb; background: #2563eb; color: white; text-decoration: none; cursor: pointer; }
        pre { background: #111827; color: #e5e7eb; padding: 16px; border-radius: 6px; overflow: auto; }
      </style>
    </head>
    <body>
      <main>
        <h1>Sistema A</h1>
        <p>Aplicacion web protegida con Keycloak, SSO y MFA OTP.</p>
        ${req.oidc.isAuthenticated()
          ? `<p>Sesion activa: <strong>${user.name || user.preferred_username}</strong></p>
             <a href="/call-b">Enviar request cifrado a B</a>
             <a href="/logout">Cerrar sesion</a>`
          : `<a href="/login">Iniciar sesion con Keycloak</a>`}
      </main>
    </body>
    </html>
  `);
});

app.get("/call-b", requiresAuth(), async (req, res, next) => {
  try {
    const request = {
      operation: "consulta-calificaciones",
      requestedBy: req.oidc.user.preferred_username,
      timestamp: new Date().toISOString(),
      data: {
        studentId: "EST-2026-001",
        semester: "2026-A"
      }
    };

    const ciphertext = await vaultEncrypt(request);
    const response = await fetch(`${process.env.SISTEMA_B_URL}/api/secure-request`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-Token": process.env.INTERNAL_API_TOKEN
      },
      body: JSON.stringify({ ciphertext })
    });

    const result = await response.json();
    res.type("html").send(`
      <!doctype html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Resultado Integracion</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; background: #f5f7fb; color: #1d2433; }
          main { max-width: 980px; margin: 48px auto; padding: 32px; background: white; border: 1px solid #d9e0ea; border-radius: 8px; }
          pre { background: #111827; color: #e5e7eb; padding: 16px; border-radius: 6px; overflow: auto; }
          a { color: #2563eb; }
        </style>
      </head>
      <body>
        <main>
          <h1>Request cifrado enviado</h1>
          <p>Sistema A cifro la trama con Vault Transit y Sistema B la descifro usando el KMS.</p>
          <h2>Ciphertext enviado</h2>
          <pre>${ciphertext}</pre>
          <h2>Respuesta de Sistema B</h2>
          <pre>${JSON.stringify(result, null, 2)}</pre>
          <a href="/">Volver</a>
        </main>
      </body>
      </html>
    `);
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, _next) => {
  res.status(500).json({ error: "integration_error", message: error.message });
});

app.listen(Number(process.env.PORT || 3001), () => {
  console.log(`Sistema A escuchando en puerto ${process.env.PORT || 3001}`);
});

