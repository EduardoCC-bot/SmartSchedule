from sqlalchemy.orm import Session #and_, or_
from typing import List
from . import models, schemas
from sqlalchemy import and_, or_
from fastapi import HTTPException

# Profesores
def get_profesores(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Profesor).offset(skip).limit(limit).all()

def get_aula(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Aula).offset(skip).limit(limit).all()

def get_tipo_aula(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.TipoAula).offset(skip).limit(limit).all()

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

# Aulas
def crear_aula(db: Session, aula: schemas.AulaCreate):
    db_aula = models.Aula(**aula.dict())
    db.add(db_aula)
    db.commit()
    db.refresh(db_aula)
    return db_aula

def get_aulas(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Aula).offset(skip).limit(limit).all()

# Materias
def crear_materia(db: Session, materia: schemas.MateriaCreate):
    db_materia = models.Materia(**materia.dict())
    db.add(db_materia)
    db.commit()
    db.refresh(db_materia)
    return db_materia

def get_materias(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Materia).offset(skip).limit(limit).all()

# Tipos de Aula
def crear_tipo_aula(db: Session, tipo: schemas.TipoAulaCreate):
    db_tipo = models.TipoAula(**tipo.dict())
    db.add(db_tipo)
    db.commit()
    db.refresh(db_tipo)
    return db_tipo

# --- Operaciones para Carreras ---
def crear_carrera(db: Session, carrera: schemas.CarreraCreate):
    db_carrera = models.Carrera(nombre=carrera.nombre)
    db.add(db_carrera)
    db.commit()
    db.refresh(db_carrera)
    return db_carrera

def get_carreras(db: Session):
    return db.query(models.Carrera).all()


def get_horarios(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Horario).offset(skip).limit(limit).all()

def guardar_horarios_bulk(db: Session, horarios_nuevos: list[schemas.HorarioBulkCreate]):
    errores = []
    # Lista temporal para validar choques entre los mismos elementos enviados
    lista_temporal = []

    for h in horarios_nuevos:
        # 1. Validar contra lo que ya está en la Base de Datos
        conflicto_db = db.query(models.Horario).filter(
            models.Horario.dia == h.dia,
            models.Horario.hora_inicio < h.hora_fin,
            models.Horario.hora_fin > h.hora_inicio,
            or_(
                models.Horario.id_aula == h.id_aula,
                models.Horario.id_grupo == h.id_grupo,
                models.Horario.id_profesor == h.id_profesor
            )
        ).first()

        # 2. Validar contra los otros horarios que vienen en el mismo JSON (Choque interno)
        conflicto_interno = next((x for x in lista_temporal if 
            x.dia == h.dia and 
            x.hora_inicio < h.hora_fin and 
            x.hora_fin > h.hora_inicio and 
            (x.id_aula == h.id_aula or x.id_grupo == h.id_grupo or x.id_profesor == h.id_profesor)
        ), None)

        if conflicto_db or conflicto_interno:
            # Lógica de nombres que ya tienes para el mensaje de error...
            errores.append(f"Choque detectado en {h.dia} {h.hora_inicio}. Verifique aulas/profesor.")
        else:
            lista_temporal.append(h)

    if errores:
        raise HTTPException(status_code=400, detail="\n".join(errores))

    # Si todo está limpio, guardar
    for h in lista_temporal:
        db.add(models.Horario(**h.dict()))
    db.commit()
    return {"message": "Horario guardado sin conflictos"}