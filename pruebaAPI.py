import os
import sys
import json

# Cargar .env con fallback si dotenv no está instalado
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

if not os.getenv("GOOGLE_API_KEY"):
    for env_file in [".env", "../.env"]:
        if os.path.exists(env_file):
            with open(env_file, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        os.environ.setdefault(k.strip(), v.strip())
            break

api_key = os.getenv("GOOGLE_API_KEY")
print(f"[*] Verificando GOOGLE_API_KEY: {'Configurada (' + api_key[:8] + '...)' if api_key else 'NO ENCONTRADA'}")

if not api_key:
    print("[!] Error: No se encontró la variable GOOGLE_API_KEY en el entorno o archivo .env")
    sys.exit(1)

try:
    from Backend.app.aimodule import generar_sugerencia_horario
except Exception as e:
    # Si se ejecuta desde raíz, asegurarse de que sys.path contenga la raíz
    sys.path.insert(0, os.path.abspath("."))
    from Backend.app.aimodule import generar_sugerencia_horario

datos_prueba = {
    "profesor": {
        "nombre": "Alan Turing",
        "disponibilidad_1": "08:00-12:00",
        "disponibilidad_2": "14:00-18:00"
    },
    "grupo": "Sistemas 601",
    "materias": [
        {"nombre": "POO", "horas": 4},
        {"nombre": "Estructuras de Datos", "horas": 4}
    ],
    "aulas": [
        {"nombre": "Laboratorio A"},
        {"nombre": "Aula Magna"}
    ]
}

print("[*] Invocando generar_sugerencia_horario con Google Gemini...")
try:
    resultado = generar_sugerencia_horario(datos_prueba)
    print("\n[+] ¡Éxito! Respuesta devuelta por el módulo de IA:")
    print(json.dumps(resultado, indent=2, ensure_ascii=False))
except Exception as e:
    print(f"\n[!] Error al invocar la IA: {e}")
