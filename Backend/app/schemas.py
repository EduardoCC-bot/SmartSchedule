from pydantic import BaseModel, EmailStr
from typing import List, Optional

# --- Esquemas para Carreras ---
class CarreraBase(BaseModel):
    nombre: str

class CarreraCreate(CarreraBase):
    pass

class Carrera(CarreraBase):
    id_carrera: int
    class Config:
        from_attributes = True

# --- Esquemas para Profesores ---
class ProfesorBase(BaseModel):
    nombre: str
    correo: str
    disponibilidad_1: str 
    disponibilidad_2: str 
    carga_horaria_maxima: int

class ProfesorCreate(ProfesorBase):
    pass

class Profesor(ProfesorBase):
    id_profesor: int
    class Config:
        from_attributes = True

# --- Esquemas para Grupos ---
class GrupoBase(BaseModel):
    nombre: str
    semestre: int
    num_alumnos: int
    id_carrera: int

class GrupoCreate(GrupoBase):
    pass

class Grupo(GrupoBase):
    id_grupo: int
    class Config:
        from_attributes = True

    # --- Esquemas para Tipos de Aula ---
class TipoAulaBase(BaseModel):
    tipo: str # Ej: Laboratorio, Teórica, Cómputo

class TipoAulaCreate(TipoAulaBase):
    pass

class TipoAula(TipoAulaBase):
    id_tipo_aula: int
    class Config:
        from_attributes = True

# --- Esquemas para Aulas ---
class AulaBase(BaseModel):
    nombre: str
    capacidad: int
    id_tipo_aula: int

class AulaCreate(AulaBase):
    pass

class Aula(AulaBase):
    id_aula: int
    class Config:
        from_attributes = True

# --- Esquemas para Materias ---
class MateriaBase(BaseModel):
    nombre: str
    horas_semana: int
    creditos: int
    es_area_comun: bool
    id_tipo_aula_requerida: int
    id_carrera: int

class MateriaCreate(MateriaBase):
    pass

class Materia(MateriaBase):
    id_materia: int
    class Config:
        from_attributes = True

class HorarioBulkCreate(BaseModel):
    dia: str
    hora_inicio: str
    hora_fin: str
    id_profesor: int
    id_grupo: int
    id_materia: int
    id_aula: int