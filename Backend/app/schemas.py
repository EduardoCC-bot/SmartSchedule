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
    correo: EmailStr
    disponibilidad: Optional[str] = None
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