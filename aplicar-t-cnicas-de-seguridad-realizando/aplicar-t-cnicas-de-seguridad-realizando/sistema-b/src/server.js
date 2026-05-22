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

async function vaultDecrypt(ciphertext) {
  const response = await fetch(`${process.env.VAULT_ADDR}/v1/transit/decrypt/${process.env.VAULT_TRANSIT_KEY}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Vault-Token": process.env.VAULT_TOKEN
    },
    body: JSON.stringify({ ciphertext })
  });

  if (!response.ok) {
    throw new Error(`Vault decrypt failed: ${response.status}`);
  }

  const body = await response.json();
  return JSON.parse(Buffer.from(body.data.plaintext, "base64").toString("utf8"));
}

function requireInternalToken(req, res, next) {
  if (req.get("X-Internal-Token") !== process.env.INTERNAL_API_TOKEN) {
    return res.status(401).json({ error: "invalid_internal_token" });
  }
  return next();
}

app.get("/", (req, res) => {
  const user = req.oidc.user;
  res.type("html").send(`
    <!doctype html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>Sistema B</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 0; background: #f7f8f4; color: #1d2433; }
        main { max-width: 900px; margin: 48px auto; padding: 32px; background: white; border: 1px solid #d9e0ea; border-radius: 8px; }
        a { display: inline-block; margin: 8px 8px 8px 0; padding: 10px 14px; border-radius: 6px; border: 1px solid #047857; background: #047857; color: white; text-decoration: none; }
      </style>
    </head>
    <body>
      <main>
        <h1>Sistema B</h1>
        <p>Aplicacion web protegida con la misma sesion SSO de Keycloak.</p>
        ${req.oidc.isAuthenticated()
          ? `<p>Sesion activa: <strong>${user.name || user.preferred_username}</strong></p>
             <a href="/profile">Ver perfil</a>
             <a href="/logout">Cerrar sesion</a>`
          : `<a href="/login">Iniciar sesion con Keycloak</a>`}
      </main>
    </body>
    </html>
  `);
});

app.get("/profile", requiresAuth(), (req, res) => {
  res.json(req.oidc.user);
});

app.post("/api/secure-request", requireInternalToken, async (req, res, next) => {
  try {
    const { ciphertext } = req.body;
    if (!ciphertext || typeof ciphertext !== "string") {
      return res.status(400).json({ error: "ciphertext_required" });
    }

    const plaintext = await vaultDecrypt(ciphertext);
    res.json({
      status: "OK",
      processedBy: "Sistema B",
      decryptedRequest: plaintext,
      response: {
        studentId: plaintext.data?.studentId,
        gradesEndpointResult: "Solicitud recibida y descifrada correctamente"
      }
    });
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, _next) => {
  res.status(500).json({ error: "integration_error", message: error.message });
});

app.listen(Number(process.env.PORT || 3002), () => {
  console.log(`Sistema B escuchando en puerto ${process.env.PORT || 3002}`);
});

