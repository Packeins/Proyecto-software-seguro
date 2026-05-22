const express = require('express');
const session = require('express-session');
const path = require('path');
const axios = require('axios');
const { Pool } = require('pg');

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

app.use(session({
    secret: 'app-a-secret',
    resave: false,
    saveUninitialized: true
}));

// Mock login page (will be replaced by Keycloak later)
app.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM empleados ORDER BY id ASC');
        res.render('index', { user: req.session.user, empleados: result.rows });
    } catch(err) {
        console.error(err);
        res.render('index', { user: req.session.user, empleados: [] });
    }
});

app.post('/add-empleado', async (req, res) => {
    const { nombre, cargo } = req.body;
    if(nombre && cargo) {
        await pool.query('INSERT INTO empleados (nombre, cargo) VALUES ($1, $2)', [nombre, cargo]);
    }
    res.redirect('/');
});

app.post('/delete-empleado/:id', async (req, res) => {
    const id = req.params.id;
    await pool.query('DELETE FROM empleados WHERE id = $1', [id]);
    res.redirect('/');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aplicación A escuchando en http://0.0.0.0:${PORT}`);
});
