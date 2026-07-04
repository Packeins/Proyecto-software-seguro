from fastapi import FastAPI, Request, Form, Depends, HTTPException
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.sessions import SessionMiddleware
from authlib.integrations.starlette_client import OAuth
import psycopg2
from psycopg2.extras import RealDictCursor
import urllib.parse

app = FastAPI(title="Aplicación B - Gestor de Tareas")
# SameSite=None + Secure: necesario para que Chrome envíe la cookie en el iframe
# de frontchannel_logout que abre Keycloak. Chrome acepta cookies Secure en localhost.
app.add_middleware(SessionMiddleware, 
    secret_key="app-b-secret-key-session",
    same_site="none",
    https_only=True
)
security = HTTPBearer()

# Configuración OIDC con Keycloak
oauth = OAuth()
oauth.register(
    name='keycloak',
    client_id='sistema-b',
    client_secret='sistema-b-secret',
    server_metadata_url='http://keycloak:8080/realms/secure-integration/.well-known/openid-configuration',
    client_kwargs={'scope': 'openid profile email'}
)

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

@app.get("/login")
async def login(request: Request):
    redirect_uri = 'http://localhost:8000/callback'
    return await oauth.keycloak.authorize_redirect(request, redirect_uri)

@app.get("/callback")
async def auth(request: Request):
    token = await oauth.keycloak.authorize_access_token(request)
    user = token.get('userinfo')
    if user:
        request.session['user'] = user
        request.session['id_token'] = token.get('id_token')
    return RedirectResponse(url='/')

@app.get("/logout")
async def logout(request: Request):
    id_token = request.session.pop('id_token', None)
    request.session.clear()
    if id_token:
        # Iniciamos el SLO: redirigimos a App A para que se cierre allí y App A vaya a Keycloak
        return_to = urllib.parse.quote("http://localhost:8000", safe="")
        return RedirectResponse(url=f"http://localhost:3000/slo?id_token={id_token}&return_to={return_to}")
    return RedirectResponse(url='/')

@app.get("/slo")
async def slo(request: Request):
    # App A llama este endpoint cuando App A inicia el SLO
    id_token = request.query_params.get('id_token')
    return_to = request.query_params.get('return_to')
    request.session.clear()
    if id_token and return_to:
        # Completamos el SLO yendo a Keycloak con el id_token y el return_to de la otra app
        enc_return_to = urllib.parse.quote(return_to, safe="")
        logout_url = f"http://keycloak:8080/realms/secure-integration/protocol/openid-connect/logout?id_token_hint={id_token}&post_logout_redirect_uri={enc_return_to}"
        return RedirectResponse(url=logout_url)
    return RedirectResponse(url='/')

@app.get("/", response_class=HTMLResponse)
def leer_tareas(request: Request):
    user = request.session.get('user')
    if not user:
        return RedirectResponse(url='/login')
        
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM tareas ORDER BY id ASC')
    tareas = cur.fetchall()
    
    for t in tareas:
        t["_id"] = t["id"]
        
    cur.close()
    conn.close()
    
    return templates.TemplateResponse("index.html", {"request": request, "tareas": tareas, "user": user})

@app.post("/add")
def agregar_tarea(request: Request, tarea: str = Form(...)):
    user = request.session.get('user')
    if not user:
        raise HTTPException(status_code=401, detail="No autorizado")
    
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute('INSERT INTO tareas (titulo, completada) VALUES (%s, %s)', (tarea, False))
    conn.commit()
    cur.close()
    conn.close()
    return RedirectResponse(url="/", status_code=303)

@app.post("/toggle/{tarea_id}")
def alternar_tarea(request: Request, tarea_id: int):
    user = request.session.get('user')
    if not user:
        raise HTTPException(status_code=401, detail="No autorizado")
    
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute('UPDATE tareas SET completada = NOT completada WHERE id = %s', (tarea_id,))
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
