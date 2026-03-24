from sqlalchemy.orm import Session
from .database import SessionLocal
from . import models

def run_seed():
    db = SessionLocal()
    try:
        # 1. LIMPIEZA TOTAL (Orden jerárquico para evitar errores de FK)
        db.query(models.Horario).delete()
        db.query(models.Aula).delete()
        db.query(models.TipoAula).delete() # Importante limpiar esto
        db.query(models.Materia).delete()
        db.query(models.Grupo).delete()
        db.query(models.Carrera).delete() # Importante limpiar esto
        db.query(models.Profesor).delete()
        db.commit()

        # 2. SEED DE TIPOS DE AULA (Requerido por Aulas)
        tipos_aula = [
            models.TipoAula(id_tipo_aula=1, tipo="Laboratorio"),
            models.TipoAula(id_tipo_aula=2, tipo="Teoría")
        ]
        db.add_all(tipos_aula)
        db.flush() # Empuja los cambios para que los IDs estén disponibles

        # 3. SEED DE CARRERAS (Requerido por Grupos)
        carreras = [
            models.Carrera(id_carrera=1, nombre="Ingeniería en Sistemas")
        ]
        db.add_all(carreras)
        db.flush()

        # 4. SEED DE AULAS
        aulas = [
            models.Aula(id_aula=1, nombre="Laboratorio A", id_tipo_aula=1, capacidad=30),
            models.Aula(id_aula=2, nombre="Aula Magna", id_tipo_aula=2, capacidad=100)
        ]
        db.add_all(aulas)

        # 5. SEED DE PROFESORES
        profesores = [
            models.Profesor(id_profesor=1, nombre="Alan Turing", disponibilidad_1="07:00-12:00", disponibilidad_2="14:00-18:00", carga_horaria_maxima=40, correo="alan@turing.com",),
            models.Profesor(id_profesor=2, nombre="Ada Lovelace", disponibilidad_1="09:00-13:00", disponibilidad_2="15:00-19:00", carga_horaria_maxima=40, correo="ada@lovelace.com"),
            models.Profesor(id_profesor=3, nombre="Grace Hopper", disponibilidad_1="08:00-14:00", disponibilidad_2="", carga_horaria_maxima=40, correo="grace@hopper.com")
        ]
        db.add_all(profesores)

        # 6. SEED DE GRUPOS
        grupos = [
            models.Grupo(id_grupo=1, nombre="Sistemas 601", id_carrera=1, semestre=6, num_alumnos=30),
            models.Grupo(id_grupo=2, nombre="Sistemas 602", id_carrera=1, semestre=6, num_alumnos=30)
        ]
        db.add_all(grupos)

        # 7. SEED DE MATERIAS
        materias = [
            models.Materia(id_materia=1, nombre="POO", horas_semana=6, creditos=8, es_area_comun=False, id_tipo_aula_requerida=1, id_carrera=1),
            models.Materia(id_materia=2, nombre="Estructuras de Datos", horas_semana=5, creditos=7, es_area_comun=False, id_tipo_aula_requerida=1, id_carrera=1),
            models.Materia(id_materia=3, nombre="Bases de Datos", horas_semana=4, creditos=6, es_area_comun=False, id_tipo_aula_requerida=1, id_carrera=1),
            models.Materia(id_materia=4, nombre="Redes", horas_semana=4, creditos=6, es_area_comun=False, id_tipo_aula_requerida=1, id_carrera=1)
        ]
        db.add_all(materias)

        db.commit()
        print("✅ Base de datos poblada correctamente con todas las dependencias.")
    except Exception as e:
        db.rollback()
        print(f" Error en el seed: {e}")
        raise e
    finally:
        db.close()