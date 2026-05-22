from fastapi import FastAPI, Request, Form, Depends
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import psycopg2
from psycopg2.extras import RealDictCursor

app = FastAPI(title="Aplicación B - Gestor de Tareas")
security = HTTPBearer()

# Configuración de Jinja2 para las vistas HTML
templates = Jinja2Templates(directory="templates")

# Conexión a PostgreSQL (db_b)
def get_db_connection():
    conn = psycopg2.connect(
        host="db_b",
        database="database_b",
        user="user_b",
        password="password_b"
    )
    return conn

# Inicializar tabla de prueba si no existe
try:
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute('''
        CREATE TABLE IF NOT EXISTS tareas (
            id SERIAL PRIMARY KEY,
            titulo VARCHAR(255) NOT NULL,
            completada BOOLEAN DEFAULT FALSE
        )
    ''')
    cur.execute('SELECT COUNT(*) FROM tareas')
    if cur.fetchone()[0] == 0:
        cur.execute("INSERT INTO tareas (titulo, completada) VALUES ('Presentar el Sprint Review', false)")
    conn.commit()
    cur.close()
    conn.close()
except Exception as e:
    print(f"Error inicializando DB B: {e}")

@app.get("/", response_class=HTMLResponse)
def leer_tareas(request: Request):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM tareas ORDER BY id ASC')
    tareas = cur.fetchall()
    
    # Mapear 'id' a '_id' para compatibilidad con la plantilla HTML que usamos
    for t in tareas:
        t["_id"] = t["id"]
        
    cur.close()
    conn.close()
    
    return templates.TemplateResponse("index.html", {"request": request, "tareas": tareas})

@app.post("/add")
def agregar_tarea(tarea: str = Form(...)):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute('INSERT INTO tareas (titulo, completada) VALUES (%s, %s)', (tarea, False))
    conn.commit()
    cur.close()
    conn.close()
    return RedirectResponse(url="/", status_code=303)

@app.post("/delete/{tarea_id}")
def eliminar_tarea(tarea_id: int):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute('DELETE FROM tareas WHERE id = %s', (tarea_id,))
    conn.commit()
    cur.close()
    conn.close()
    return RedirectResponse(url="/", status_code=303)

# Endpoint protegido para el Servicio A -> B (KMS)
@app.post("/api/servicio_protegido")
def servicio_protegido(payload: dict, credentials: HTTPAuthorizationCredentials = Depends(security)):
    # TODO: Validar token JWT de Keycloak
    # TODO: Desencriptar payload usando KMS
    return {
        "status": "success",
        "message": "Datos recibidos y desencriptados con éxito",
        "received_data_mock": payload
    }
