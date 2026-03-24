import os
import google.generativeai as genai
import json
import re

# Cargar variables de entorno desde el archivo .env

# Configuración de la API Key (La guardaremos en el .env después)
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

print('Available base models:', [m.name for m in genai.list_models()])

genai.configure(api_key=GOOGLE_API_KEY)



model = genai.GenerativeModel('gemini-2.5-flash')

def generar_sugerencia_horario(datos_contexto: dict):
    """
    datos_contexto debe incluir:
    - materias_comunes (inamovibles)
    - disponibilidad_profesor (opcion 1 y 2)
    - requerimientos_aula (ej: laboratorio)
    - duracion_sesion (1.5 o 3 hrs)
    """   
    prompt_sistema = f"""
    Actúa como un Coordinador Académico experto. 
    DATOS DEL CASO: {datos_contexto}
    
    TAREA:
    Debes programar TODAS las materias incluidas en la lista de 'materias' para el profesor {datos_contexto['profesor']['nombre']}.
    
    REGLAS:
    1. Usa los bloques de tiempo disponibles en 'disponibilidad_1' y 'disponibilidad_2'.
    2. Distribuye las 'horas_semana' de CADA materia en sesiones de 1.5 o 2 horas.
    3. No dejes materias fuera; si el tiempo no alcanza, prioriza llenar los bloques disponibles al máximo.
    4. RESPONDE ÚNICAMENTE CON EL JSON.
    
    FORMATO DE RESPUESTA:
    {{
      "propuesta": [
        {{
          "dia": "Lunes", 
          "materia": "Nombre de la Materia", 
          "hora_inicio": "08:00", 
          "hora_fin": "09:30", 
          "motivo": "Explicación breve"
        }}
      ]
    }}
    """ 

    response = model.generate_content(prompt_sistema)
    
    # Limpiamos la respuesta para asegurar que sea JSON puro
    texto_limpio = response.text.replace('```json', '').replace('```', '').strip()
    
    return json.loads(texto_limpio)