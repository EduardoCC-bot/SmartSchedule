import requests

BASE_URL = "http://localhost:8000"

def seed_data():
    print("🚀 Iniciando carga de datos de ejemplo...")

    # 1. Crear Tipos de Aula
    teorica = requests.post(f"{BASE_URL}/tipos-aula/", json={"tipo": "Aula Teórica"}).json()
    computo = requests.post(f"{BASE_URL}/tipos-aula/", json={"tipo": "Centro de Cómputo"}).json()
    print("✅ Tipos de aula creados")

    # 2. Crear Aulas
    requests.post(f"{BASE_URL}/aulas/", json={
        "nombre": "Sala A-1", "capacidad": 30, "id_tipo_aula": teorica['id_tipo_aula']
    })
    requests.post(f"{BASE_URL}/aulas/", json={
        "nombre": "Lab de Software 1", "capacidad": 20, "id_tipo_aula": computo['id_tipo_aula']
    })
    print("Aulas creadas")

    # 3. Crear Carrera
    carrera = requests.post(f"{BASE_URL}/carreras/", json={"nombre": "Ing. en Sistemas"}).json()

    # 4. Crear Materia
    requests.post(f"{BASE_URL}/materias/", json={
        "nombre": "Bases de Datos", 
        "horas_semana": 6, 
        "creditos": 5.0, 
        "id_tipo_aula_requerida": computo['id_tipo_aula']
    })
    print("Materia y Carrera creadas")

    # 5. Crear Profesor
    requests.post(f"{BASE_URL}/profesores/", json={
        "nombre": "Alan Turing",
        "correo": "alan@turing.com",
        "disponibilidad_1": "Lunes 08:00-12:00",
        "disponibilidad_2": "Martes 08:00-12:00",
        "carga_horaria_maxima": 40
    })
    print("🏁 Carga completada con éxito.")

if __name__ == "__main__":
    seed_data()