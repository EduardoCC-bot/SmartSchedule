import os
import json
import re
import google.generativeai as genai

# Cargar variables de entorno (con fallback si python-dotenv no está instalado)
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

if not os.getenv("GOOGLE_API_KEY"):
    for env_file in [".env", "../.env", "../../.env"]:
        if os.path.exists(env_file):
            with open(env_file, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        os.environ.setdefault(k.strip(), v.strip())
            break

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
if GOOGLE_API_KEY:
    genai.configure(api_key=GOOGLE_API_KEY)

MODELO_NOMBRE = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
model = genai.GenerativeModel(MODELO_NOMBRE)

def generar_sugerencia_horario(datos_contexto: dict):
    """
    datos_contexto debe incluir:
    - profesor: nombre, disponibilidad_1, disponibilidad_2
    - grupo: nombre
    - materias: lista de materias con horas
    - aulas: lista de aulas disponibles
    """   
    prompt_sistema = f"""
    Actúa como un Coordinador Académico experto. 
    DATOS DEL CASO: {datos_contexto}
    
    TAREA:
    Debes programar las materias incluidas en la lista de 'materias' para el profesor {datos_contexto.get('profesor', {}).get('nombre', 'Docente')}.
    
    REGLAS:
    1. Usa los bloques de tiempo disponibles en 'disponibilidad_1' y 'disponibilidad_2'.
    2. Distribuye las horas en sesiones de 1.5 o 2 horas (formato HH:MM, por ejemplo 08:00 a 09:30 o 08:00 a 10:00).
    3. Asegúrate de que las horas de inicio y fin tengan formato HH:MM de dos dígitos (ej: 08:00, 09:30).
    4. Los días permitidos son: Lunes, Martes, Miércoles, Jueves, Viernes, Sábado.
    5. RESPONDE ÚNICAMENTE CON EL OBJETO JSON, sin texto introductorio ni explicaciones fuera del JSON.
    
    FORMATO DE RESPUESTA:
    {{
      "propuesta": [
        {{
          "dia": "Lunes", 
          "materia": "POO", 
          "hora_inicio": "08:00", 
          "hora_fin": "09:30", 
          "motivo": "Acomodado en bloque matutino disponible"
        }}
      ]
    }}
    """ 

    response = model.generate_content(prompt_sistema)
    texto = response.text.strip()
    
    # Extraer el bloque JSON utilizando regex
    match = re.search(r'\{.*\}', texto, re.DOTALL)
    if match:
        return json.loads(match.group(0))
        
    texto_limpio = texto.replace('```json', '').replace('```', '').strip()
    return json.loads(texto_limpio)