import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Obtenemos la URL desde las variables de entorno de Docker
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://usuario_horarios:password_seguro@db:5432/gestion_horarios")
                                            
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