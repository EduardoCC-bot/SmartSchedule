from sqlalchemy import Column, Integer, String, ForeignKey, Float, Boolean
from sqlalchemy.orm import relationship
from .database import Base  

class Carrera(Base):
    __tablename__ = "carreras"
    id_carrera = Column(Integer, primary_key=True, index=True)
    nombre = Column(String)
    grupos = relationship("Grupo", back_populates="carrera")

class Grupo(Base):
    __tablename__ = "grupos"
    id_grupo = Column(Integer, primary_key=True, index=True)
    nombre = Column(String)
    semestre = Column(Integer)
    num_alumnos = Column(Integer)
    id_carrera = Column(Integer, ForeignKey("carreras.id_carrera"))
    
    carrera = relationship("Carrera", back_populates="grupos")
    horarios = relationship("Horario", back_populates="grupo")

class Profesor(Base):
    __tablename__ = "profesores"
    id_profesor = Column(Integer, primary_key=True, index=True)
    nombre = Column(String)
    correo = Column(String, unique=True)
    disponibilidad_1 = Column(String) 
    disponibilidad_2 = Column(String)
    carga_horaria_maxima = Column(Integer)
    
    horarios = relationship("Horario", back_populates="profesor")

class Materia(Base):
    __tablename__ = "materias"

    id_materia = Column(Integer, primary_key=True, index=True)
    nombre = Column(String)
    horas_semana = Column(Integer)
    creditos = Column(Integer)
    es_area_comun = Column(Boolean, default=False)
    id_tipo_aula_requerida = Column(Integer)
    id_carrera = Column(Integer, ForeignKey("carreras.id_carrera"))

    # Relación con Horario (Plural)
    horarios = relationship("Horario", back_populates="materia")

class TipoAula(Base):
    __tablename__ = "tipos_aula"
    id_tipo_aula = Column(Integer, primary_key=True, index=True)
    tipo = Column(String)
    aulas = relationship("Aula", back_populates="tipo_aula")

class Aula(Base):
    __tablename__ = "aulas"
    id_aula = Column(Integer, primary_key=True, index=True)
    nombre = Column(String)
    capacidad = Column(Integer)
    id_tipo_aula = Column(Integer, ForeignKey("tipos_aula.id_tipo_aula"))
    
    tipo_aula = relationship("TipoAula", back_populates="aulas")
    horarios = relationship("Horario", back_populates="aula")

class Horario(Base):
    __tablename__ = "horarios"
    id_horario = Column(Integer, primary_key=True, index=True)
    dia = Column(String)
    hora_inicio = Column(String)
    hora_fin = Column(String)
    es_bloqueado = Column(Boolean, default=False)
    prioridad_disponibilidad = Column(Integer)
    
    id_profesor = Column(Integer, ForeignKey("profesores.id_profesor"))
    id_grupo = Column(Integer, ForeignKey("grupos.id_grupo"))
    id_materia = Column(Integer, ForeignKey("materias.id_materia"))
    id_aula = Column(Integer, ForeignKey("aulas.id_aula"))

    # Relaciones (Singular porque un horario pertenece a UNA materia/profesor/etc)
    profesor = relationship("Profesor", back_populates="horarios")
    grupo = relationship("Grupo", back_populates="horarios")
    materia = relationship("Materia", back_populates="horarios")
    aula = relationship("Aula", back_populates="horarios")




