import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

if not os.getenv("DATABASE_URL"):
    for env_file in [".env", "../.env", "../../.env"]:
        if os.path.exists(env_file):
            with open(env_file, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        os.environ.setdefault(k.strip(), v.strip())
            break

# Obtenemos la URL desde las variables de entorno (por defecto localhost si corre en máquina local)
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://usuario_horarios:password_seguro@localhost:5432/gestion_horarios")
                                            
# El motor encargado de la conexión
engine = create_engine(DATABASE_URL)

# Sesión local para interactuar con la DB
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Clase base para que nuestros modelos hereden de ella
Base = declarative_base()

# Función para obtener la sesión de DB en cada petición de la API
def get_db():
    db = SessionLocal() 
    try:
        yield db
    finally:
        db.close()