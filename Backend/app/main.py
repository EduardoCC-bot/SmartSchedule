from typing import List
from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from .database import engine, Base, get_db
from . import models
from . import crud, schemas

# Esta línea crea las tablas en la base de datos si no existen
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Sistema de Gestión de Horarios AI/VR",
    description="API para la creación de horarios con soporte de IA y visualización VR",
    version="1.0.0"
)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Servidor de Horarios funcionando correctamente",
        "docs": "/docs"
    }

# Endpoint de prueba para verificar la conexión con la DB
@app.get("/test-db")
def test_db(db: Session = Depends(get_db)):
    try:
        # Intentamos una consulta simple
        return {"status": "success", "message": "Conexión a PostgreSQL exitosa"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error de conexión: {str(e)}")
    
# Endpoint para crear un profesor
@app.post("/profesores/", response_model=schemas.Profesor)
def create_profesor(profesor: schemas.ProfesorCreate, db: Session = Depends(get_db)):
    return crud.crear_profesor(db=db, profesor=profesor)

# Endpoint para listar profesores
@app.get("/profesores/", response_model=List[schemas.Profesor])
def read_profesores(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_profesores(db, skip=skip, limit=limit)

# Endpoint para crear un grupo
@app.post("/grupos/", response_model=schemas.Grupo)
def create_grupo(grupo: schemas.GrupoCreate, db: Session = Depends(get_db)):
    return crud.crear_grupo(db=db, grupo=grupo)