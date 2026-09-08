from fastapi import FastAPI, Depends, HTTPException
from typing import List
from sqlalchemy.orm import Session
from .database import engine, Base, get_db
from . import models
from . import crud, schemas, aimodule
from fastapi.middleware.cors import CORSMiddleware
from .aimodule import generar_sugerencia_horario
from .seed import run_seed

# Esta línea crea las tablas en la base de datos si no existen
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Sistema de Gestión de Horarios AI/VR",
    description="API para la creación de horarios con soporte de IA y visualización VR",
    version="1.11.15"
)

origins = [
    "http://localhost:3000",  # React frontend
    "http://localhost:8000",  # FastAPI backend   
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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


@app.post("/ia/sugerir")
def sugerir_horario(id_profesor: int, id_grupo: int = 1, db: Session = Depends(get_db)):
    try:
        # 1. Buscar al profesor en la DB
        profesor = db.query(models.Profesor).filter(models.Profesor.id_profesor == id_profesor).first()
        if not profesor:
            raise HTTPException(status_code=404, detail=f"Profesor con ID {id_profesor} no encontrado")

        # 2. Buscar al grupo
        grupo = db.query(models.Grupo).filter(models.Grupo.id_grupo == id_grupo).first()
        
        # 3. Obtener materias y aulas
        materias = db.query(models.Materia).all()
        aulas = db.query(models.Aula).all()

        # 4. Construir el payload estructurado para la IA
        payload_para_ia = {
            "profesor": {
                "nombre": profesor.nombre,
                "disponibilidad_1": profesor.disponibilidad_1 or "08:00-14:00",
                "disponibilidad_2": profesor.disponibilidad_2 or ""
            },
            "grupo": grupo.nombre if grupo else "Grupo General",
            "materias": [{"nombre": m.nombre, "horas": m.horas_semana} for m in materias],
            "aulas": [{"nombre": a.nombre} for a in aulas]
        }

        # 5. Llamar al módulo de IA (Gemini)
        sugerencia = aimodule.generar_sugerencia_horario(payload_para_ia)
        
        if isinstance(sugerencia, dict) and "propuesta" in sugerencia:
            lista_final = sugerencia["propuesta"]
        elif isinstance(sugerencia, list):
            lista_final = sugerencia
        else:
            lista_final = []

        # 6. Enriquecer cada ítem con IDs reales de base de datos
        primer_materia_id = materias[0].id_materia if materias else 1
        primer_aula = aulas[0] if aulas else None
        primer_aula_id = primer_aula.id_aula if primer_aula else 1
        primer_aula_nombre = primer_aula.nombre if primer_aula else "Aula General"

        materias_map = {m.nombre.lower().strip(): m for m in materias}

        for item in lista_final:
            item["id_profesor"] = id_profesor
            item["id_grupo"] = id_grupo
            
            # Buscar materia correspondiente
            nom_materia = str(item.get("materia", "")).lower().strip()
            mat_encontrada = materias_map.get(nom_materia)
            if not mat_encontrada:
                # Búsqueda difusa
                for m_k, m_v in materias_map.items():
                    if m_k in nom_materia or nom_materia in m_k:
                        mat_encontrada = m_v
                        break

            if mat_encontrada:
                item["id_materia"] = mat_encontrada.id_materia
                item["materia"] = mat_encontrada.nombre
                # Asignar aula según requerimiento si existe
                aula_asignada = next((a for a in aulas if a.id_tipo_aula == mat_encontrada.id_tipo_aula_requerida), primer_aula)
                item["id_aula"] = aula_asignada.id_aula if aula_asignada else primer_aula_id
                item["aula"] = aula_asignada.nombre if aula_asignada else primer_aula_nombre
            else:
                item["id_materia"] = primer_materia_id
                item["id_aula"] = primer_aula_id
                item["aula"] = primer_aula_nombre

        return {"propuesta": lista_final}
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error en IA: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error al generar sugerencia con IA: {str(e)}")
    

@app.post("/tipos-aula/", response_model=schemas.TipoAula)
def create_tipo_aula(tipo: schemas.TipoAulaCreate, db: Session = Depends(get_db)):
    return crud.crear_tipo_aula(db=db, tipo=tipo)


@app.post("/aulas/", response_model=schemas.Aula)
def create_aula(aula: schemas.AulaCreate, db: Session = Depends(get_db)):
    return crud.crear_aula(db=db, aula=aula)



@app.post("/materias/", response_model=schemas.Materia)
def create_materia(materia: schemas.MateriaCreate, db: Session = Depends(get_db)):
    return crud.crear_materia(db=db, materia=materia)

@app.get("/materias/", response_model=List[schemas.Materia])
def read_materias(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_materias(db, skip=skip, limit=limit)

@app.get("/aulas/", response_model=List[schemas.Aula])
def read_aulas(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_aulas(db, skip=skip, limit=limit)

@app.get("/tipos-aula/", response_model=List[schemas.TipoAula])
def read_tipos_aula(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_tipo_aula(db, skip=skip, limit=limit)


@app.get("/setup-seed")
def setup_database():
    run_seed()
    return {"message": "Database reset and seeded"}
'''

# Agrégalo al final de backend/app/main.py
@app.post("/setup-seed/")
def setup_seed(db: Session = Depends(get_db)):
    try:
        # 1. CREAR CARRERA (Base para todo)
        carrera = crud.crear_carrera(db, schemas.CarreraCreate(nombre="Ingeniería en Sistemas"))
        
        # 2. CREAR MATERIAS
        materias_data = [
            {"nombre": "Programación Orientada a Objetos", "horas_semana": 6, "creditos": 8, "es_area_comun": False, "id_tipo_aula_requerida": 1},
            {"nombre": "Estructuras de Datos", "horas_semana": 5, "creditos": 7, "es_area_comun": False, "id_tipo_aula_requerida": 1},
            {"nombre": "Ética Profesional", "horas_semana": 3, "creditos": 4, "es_area_comun": True, "id_tipo_aula_requerida": 2},
            {"nombre": "Cálculo Diferencial", "horas_semana": 5, "creditos": 7, "es_area_comun": True, "id_tipo_aula_requerida": 2}
        ]
        
        for m in materias_data:
            # Asegúrate de que tu schemas.MateriaCreate acepte id_carrera
            m_schema = schemas.MateriaCreate(**m, id_carrera=carrera.id_carrera)
            crud.crear_materia(db, m_schema)

        # 3. CREAR PROFESOR
        prof = crud.crear_profesor(db, schemas.ProfesorCreate(
            nombre="Alan Turing", 
            correo="alan@turing.com", 
            disponibilidad_1="Lunes 08:00-12:00", 
            disponibilidad_2="Martes 08:00-12:00", 
            carga_horaria_maxima=40
        ))

        # 4. CREAR GRUPO (Necesario para el endpoint de la IA)
        # Asegúrate de tener crud.crear_grupo o hazlo directo con el modelo
        nuevo_grupo = models.Grupo(nombre="Sección A - 2026", id_carrera=carrera.id_carrera)
        db.add(nuevo_grupo)
        db.commit()

        return {"message": "Base de datos sembrada con éxito: Carrera, Materias, Profesor y Grupo creados."}
    
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error en el seed: {str(e)}")

'''

@app.post("/generar-propuesta-completa/")
def generar_propuesta_completa(id_profesor: int, id_grupo: int, db: Session = Depends(get_db)):
    # 1. Buscar datos en la DB
    profesor = db.query(models.Profesor).filter(models.Profesor.id_profesor == id_profesor).first()
    grupo = db.query(models.Grupo).filter(models.Grupo.id_grupo == id_grupo).first()
    materias = db.query(models.Materia).all() # O filtrar por carrera del grupo
    aulas = db.query(models.Aula).all()
    horarios_existentes = db.query(models.Horario).all()

    # 2. Formatear para Gemini (usando tu lógica de ai_module)
    contexto = {
        "profesor": {
            "nombre": profesor.nombre,
            "disponibilidad_1": profesor.disponibilidad_1,
            "disponibilidad_2": profesor.disponibilidad_2
        },
        "grupo": grupo.nombre,
        "materias": [{"nombre": m.nombre, "horas": m.horas_semana} for m in materias],
        "aulas": [{"nombre": a.nombre, "tipo": a.id_tipo_aula} for a in aulas],
        "restricciones": [
            {"dia": h.dia, "inicio": h.hora_inicio, "fin": h.hora_fin} 
            for h in horarios_existentes
        ]
    }

    # 3. Llamar a la IA
    resultado = generar_sugerencia_horario(contexto)
    return resultado    

@app.post("/horarios/bulk")
def save_bulk_horarios(horarios: List[schemas.HorarioBulkCreate], db: Session = Depends(get_db)):
    try:
        return crud.guardar_horarios_bulk(db, horarios)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@app.get("/horarios/", response_model=List[schemas.HorarioBulkCreate])
def read_horarios(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_horarios(db, skip=skip, limit=limit)
    
