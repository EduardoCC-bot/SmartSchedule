from sqlalchemy.orm import Session #and_, or_
from typing import List
from . import models, schemas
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


def guardar_horarios_bulk(db: Session, horarios_nuevos: List[schemas.HorarioBulkCreate]):
    conflictos = []
    
    for h in horarios_nuevos:
        # BUSCAR TRASLAPES: 
        # Un horario choca si (InicioA < FinB) Y (FinA > InicioB)
        # Y además coinciden en Día Y (Aula O Grupo)
        traslape = db.query(models.Horario).filter(
            models.Horario.dia == h.dia,
            or_(
                models.Horario.id_aula == h.id_aula,
                models.Horario.id_grupo == h.id_grupo
            )
        ).filter(
            and_(
                models.Horario.hora_inicio < h.hora_fin,
                models.Horario.hora_fin > h.hora_inicio
            )
        ).first()

        if traslape:
            msg = f"Conflicto el {h.dia}: El aula/grupo ya está ocupado de {traslape.hora_inicio} a {traslape.hora_fin}"
            conflictos.append(msg)
    
    # Si hay aunque sea un conflicto, detenemos todo y avisamos al usuario
    if conflictos:
        raise Exception(" | ".join(conflictos))

    # Si todo está limpio, procedemos a guardar
    for h in horarios_nuevos:
        db_horario = models.Horario(**h.dict())
        db.add(db_horario)
    
    db.commit()
    return {"status": "success", "message": f"{len(horarios_nuevos)} sesiones guardadas."}