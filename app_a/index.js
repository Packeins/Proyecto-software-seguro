const express = require('express');
const session = require('express-session');
const path = require('path');
const axios = require('axios');
const { Pool } = require('pg');
const { auth, requiresAuth } = require('express-openid-connect');

const app = express();
const PORT = 3000;

// Configuración de PostgreSQL
const pool = new Pool({
  user: 'user_a',
  host: 'db_a',
  database: 'database_a',
  password: 'password_a',
  port: 5432,
});

// Inicializar tabla de prueba si no existe
pool.query(`
  CREATE TABLE IF NOT EXISTS empleados (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100),
    cargo VARCHAR(100)
  );
  INSERT INTO empleados (nombre, cargo) 
  SELECT 'Juan Perez', 'Gerente General' 
  WHERE NOT EXISTS (SELECT 1 FROM empleados);
`).catch(err => console.error('Error inicializando PostgreSQL', err));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const config = {
  authRequired: false,
  idpLogout: true,
  secret: 'super-secret-key-for-session-management',
  baseURL: 'http://localhost:3000',
  clientID: 'sistema-a',
  clientSecret: 'sistema-a-secret',
  issuerBaseURL: 'http://keycloak:8080/realms/secure-integration',
  authorizationParams: {
    response_type: 'code',
    response_mode: 'query',
    scope: 'openid profile email'
  }
};
app.use(auth(config));

// App A inicia el SLO
app.get('/logout-slo', (req, res) => {
    const id_token = req.oidc?.idToken;
    res.clearCookie('appSession', { path: '/' });
    if (id_token) {
        res.redirect(`http://localhost:8000/slo?id_token=${encodeURIComponent(id_token)}&return_to=${encodeURIComponent('http://localhost:3000')}`);
    } else {
        res.redirect('/');
    }
});

// App B llama a este SLO cuando B inicia el cierre de sesión
app.get('/slo', (req, res) => {
    const id_token = req.query.id_token;
    const return_to = req.query.return_to;
    res.clearCookie('appSession', { path: '/' });
    if (id_token && return_to) {
        res.redirect(`http://keycloak:8080/realms/secure-integration/protocol/openid-connect/logout?id_token_hint=${encodeURIComponent(id_token)}&post_logout_redirect_uri=${encodeURIComponent(return_to)}`);
    } else {
        res.redirect('/');
    }
});



// ---- RUTAS PROTEGIDAS ----

app.get('/', requiresAuth(), async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM empleados ORDER BY id ASC');
        const user = req.oidc.isAuthenticated() ? req.oidc.user : null;
        res.render('index', { user, empleados: result.rows });
    } catch(err) {
        console.error(err);
        res.render('index', { user: null, empleados: [] });
    }
});

app.post('/add-empleado', requiresAuth(), async (req, res) => {
    const { nombre, cargo } = req.body;
    if(nombre && cargo) {
        await pool.query('INSERT INTO empleados (nombre, cargo) VALUES ($1, $2)', [nombre, cargo]);
    }
    res.redirect('/');
});

app.post('/delete-empleado/:id', requiresAuth(), async (req, res) => {
    const roles = req.oidc.user?.realm_access?.roles || [];
    if (!roles.includes('app-admin')) {
        return res.status(403).send('Acceso Denegado: Necesitas rol de app-admin para eliminar.');
    }
    const id = req.params.id;
    await pool.query('DELETE FROM empleados WHERE id = $1', [id]);
    res.redirect('/');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aplicación A escuchando en http://0.0.0.0:${PORT}`);
});
