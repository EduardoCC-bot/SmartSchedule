from sqlalchemy.orm import Session
from . import models, schemas

# Profesores
def get_profesores(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Profesor).offset(skip).limit(limit).all()

def crear_profesor(db: Session, profesor: schemas.ProfesorCreate):
    db_profesor = models.Profesor(**profesor.dict())
    db.add(db_profesor)
    db.commit()
    db.refresh(db_profesor)
    return db_profesor

# Grupos
def get_grupos(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Grupo).offset(skip).limit(limit).all()

def crear_grupo(db: Session, grupo: schemas.GrupoCreate):
    db_grupo = models.Grupo(**grupo.dict())
    db.add(db_grupo)
    db.commit()
    db.refresh(db_grupo)
    return db_grupo