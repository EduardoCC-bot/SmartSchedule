import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  DndContext, 
  useSensor, 
  useSensors, 
  PointerSensor, 
  KeyboardSensor,
  closestCenter 
} from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Sparkles, Clock, Users, Calendar, CheckCircle } from 'lucide-react';

// --- CONFIGURACIÓN DE CONSTANTES ---
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const HORAS = Array.from({ length: 15 }, (_, i) => i + 7); // 7 AM a 9 PM
const HEIGHT_PER_15MIN = 24; // 24px = 15 minutos

// --- COMPONENTE DE CLASE DRAGGABLE ---
function ClaseEvento({ item }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
    data: item,

    
  });
  const style = {
    transform: CSS.Translate.toString(transform),
    top: `${item.top}px`,
    height: `${(item.duracion_min / 15) * HEIGHT_PER_15MIN}px`,
    zIndex: isDragging ? 100 : 10,
    opacity: isDragging ? 0.8 : 1,
    backgroundColor: isDragging ? '#1e40af' : '#2563eb', 
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="absolute left-1 right-1 bg-blue-600 border-l-4 border-blue-900 text-white p-2 rounded shadow-lg cursor-grab active:cursor-grabbing overflow-hidden select-none"
    >
      <p className="text-[10px] font-black uppercase leading-none mb-1">{item.materia}</p>
      <p className="text-[9px] flex items-center gap-1 opacity-90 font-mono">
        <Clock size={8} /> {item.hora_inicio}
      </p>
    </div>
  );
}

// --- COMPONENTE PRINCIPAL ---
export default function App() {
  const [propuesta, setPropuesta] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [generando, setGenerando] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, {
    activationConstraint: { distance: 5 },
  }));

  useEffect(() => {
    axios.get('http://localhost:8000/profesores/')
      .then(res => setProfesores(res.data))
      .catch(err => console.error("Error cargando profesores:", err));
  }, []);

  // Utilidad: De Hora a Pixeles
  const horaToPx = (hora) => {
    const [h, m] = hora.split(':').map(Number);
    const minutosDesdeLas7 = (h - 7) * 60 + m;
    return (minutosDesdeLas7 / 15) * HEIGHT_PER_15MIN;
  };

  // Utilidad: De Pixeles a Hora
  const pxToHora = (px) => {
    const bloquesDe15 = Math.round(px / HEIGHT_PER_15MIN);
    const totalMinutos = bloquesDe15 * 15;
    const h = Math.floor(totalMinutos / 60) + 7;
    const m = totalMinutos % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  const solicitarIA = async (idProf) => {
    setGenerando(true);
    try {
      const res = await axios.post(`http://localhost:8000/ia/sugerir`, null, {
        params: { id_profesor: idProf, id_grupo: 1 }
      });
      
      const raw = res.data.propuesta;
      const formateado = raw.map((c, i) => ({
        ...c,
        id: `c-${i}-${Date.now()}`,
        top: horaToPx(c.hora_inicio),
        duracion_min: 90 // 1.5 horas por defecto
      }));
      setPropuesta(formateado);
    } catch (e) {
      console.error(e);
      alert("Error al conectar con la IA");
    } finally {
      setGenerando(false);
    }
  };

  const handleDragEnd = (event) => {
    const { active, delta } = event;
    const item = propuesta.find(p => p.id === active.id);
    
    if (item) {
      // 1. Calcular nuevas coordenadas tentativas (Snapping)
      const newTop = Math.max(0, Math.round((item.top + delta.y) / HEIGHT_PER_15MIN) * HEIGHT_PER_15MIN);
      
      const contenedor = document.getElementById('grid-container');
      const colWidth = (contenedor.offsetWidth - 80) / 6;
      const indexActual = DIAS.indexOf(item.dia);
      const cambioColumnas = Math.round(delta.x / colWidth);
      const nuevoIndex = Math.max(0, Math.min(5, indexActual + cambioColumnas));
      const nuevoDia = DIAS[nuevoIndex];

      // 2. Crear una copia "fantasma" para validar antes de aplicar
      const duracionPx = (item.duracion_min / 15) * HEIGHT_PER_15MIN;
      const nuevoFin = newTop + duracionPx;

      // 3. VALIDACIÓN DE TRASLAPE
      const hayConflicto = propuesta.some(p => {
        // Ignorar el mismo item que estamos moviendo
        if (p.id === item.id) return false;
        
        // Solo validar si caen en el mismo día
        if (p.dia !== nuevoDia) return false;

        const pInicio = p.top;
        const pFin = p.top + (p.duracion_min / 15) * HEIGHT_PER_15MIN;

        // Lógica matemática de colisión: [A, B] traslapa con [C, D] si A < D y B > C
        return newTop < pFin && nuevoFin > pInicio;
      });

      if (hayConflicto) {
        // Opcional: Podrías usar un Toast aquí para que no sea tan intrusivo como un alert
        console.warn("Conflicto de horario detectado");
        return; 
      }

      // 4. Si pasó la validación, actualizamos el estado
      const nuevaHora = pxToHora(newTop);
      setPropuesta(prev => prev.map(p => 
        p.id === active.id 
          ? { ...p, top: newTop, hora_inicio: nuevaHora, dia: nuevoDia } 
          : p
      ));
    }
  };

  const confirmarGuardado = async () => {
    try {
      // Mapeamos los datos de la propuesta al formato que espera el Backend
      // Importante: Aquí debes tener los IDs reales de aula, profesor, etc.
      const datosParaEnviar = propuesta.map(h => ({
        dia: h.dia,
        hora_inicio: h.hora_inicio,
        hora_fin: h.hora_fin || "09:30", // Asegúrate de que h.hora_fin exista
        id_profesor: 1, // ID del profesor actual
        id_grupo: 1,    // ID del grupo actual
        id_materia: 1,  // Aquí deberías mapear el nombre a su ID real
        id_aula: 1      // Aula por defecto
      }));

      const res = await axios.post('http://localhost:8000/horarios/bulk', datosParaEnviar);
      if (res.data.status === "success") {
        alert("¡Horario guardado oficialmente en PostgreSQL!");
      }
    } catch (err) {
      console.error(err);
      alert("Error al guardar en la base de datos.");
    }
  };

    // Función para verificar si dos bloques chocan
  const hayTraslape = (itemA, itemB) => {
    // Solo comparamos si son del mismo día
    if (itemA.dia !== itemB.dia) return false;

    const inicioA = itemA.top;
    const finA = itemA.top + (itemA.duracion_min / 15) * HEIGHT_PER_15MIN;
    
    const inicioB = itemB.top;
    const finB = itemB.top + (itemB.duracion_min / 15) * HEIGHT_PER_15MIN;

    // Un traslape ocurre si el inicio de uno está entre el rango del otro
    return inicioA < finB && finA > inicioB;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* HEADER */}
      <header className="bg-white border-b border-slate-200 p-4 sticky top-0 z-50 shadow-sm">
        <div className="max-w-[1600px] mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <Sparkles size={20} />
            </div>
            <h1 className="text-xl font-black tracking-tighter">SMARTSCHEDULE <span className="text-blue-600">AI</span></h1>
          </div>
          <div className="flex gap-2">
            {profesores.map(p => (
              <button 
                key={p.id_profesor}
                onClick={() => solicitarIA(p.id_profesor)}
                className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 transition-all flex items-center gap-2"
              >
                <Users size={14} /> Sugerir {p.nombre}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ÁREA DE TRABAJO */}
      <main className="flex-1 p-6 overflow-hidden flex flex-col">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl flex-1 flex flex-col overflow-hidden">
          
          {/* Barra de Herramientas del Editor */}
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
              <Calendar size={16} /> Editor de Horario (Pasante: Alan Turing)
            </h2>
            {propuesta.length > 0 && (
              <button className="bg-green-600 text-white px-6 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-green-900/20 hover:scale-105 transition-transform" onClick={confirmarGuardado}>
              
                <CheckCircle size={14} />
                <button 
                  onClick={confirmarGuardado}
                  className="bg-green-600 text-white px-6 py-2 rounded-xl ..."
                >
                  Confirmar y Guardar
                </button>
              </button>

              
            )}
          </div>

          {/* GRID DEL CALENDARIO */}
          <div className="flex-1 overflow-auto relative" id="scroll-container">
            <div className="min-w-[1000px] h-full" id="grid-container">
              
              {/* Encabezado de Días */}
              <div className="grid grid-cols-[80px_repeat(6,1fr)] sticky top-0 bg-white z-40 border-b border-slate-200">
                <div className="border-r border-slate-200 flex items-center justify-center font-mono text-[10px] text-slate-400 bg-slate-50">HORA</div>
                {DIAS.map(d => (
                  <div key={d} className="p-3 text-center text-[10px] font-black uppercase text-slate-600 border-r border-slate-100 last:border-0">
                    {d}
                  </div>
                ))}
              </div>

              {/* Cuerpo del Grid */}
              <div className="relative grid grid-cols-[80px_repeat(6,1fr)] bg-white">
                
                {/* Columna de Horas */}
                <div className="bg-slate-50/50 border-r border-slate-200">
                  {HORAS.map(h => (
                    <div key={h} className="border-b border-slate-100 text-[10px] text-slate-400 font-mono p-2 flex justify-center" style={{ height: HEIGHT_PER_15MIN * 4 }}>
                      {h}:00
                    </div>
                  ))}
                </div>

                {/* Contenedor de Drag & Drop */}
                <DndContext sensors={sensors} onDragEnd={handleDragEnd} collisionDetection={closestCenter}>
                  {DIAS.map((dia) => (
                    <div key={dia} className="relative border-r border-slate-100 last:border-0" style={{ height: HORAS.length * HEIGHT_PER_15MIN * 4 }}>
                      {/* Líneas de 15 min */}
                      {Array.from({ length: HORAS.length * 4 }).map((_, i) => (
                        <div key={i} className="border-b border-slate-50 h-[24px]"></div>
                      ))}
                      
                      {/* Renderizado de Materias */}
                      {propuesta
                        .filter((p) => p.dia === dia)
                        .map((clase) => (
                          <ClaseEvento key={clase.id} item={clase} />
                        ))}
                    </div>
                  ))}
                </DndContext>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ESTADO VACÍO / CARGANDO */}
      {generando && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center">
          <div className="bg-white p-8 rounded-3xl shadow-2xl flex flex-col items-center">
            <div className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full mb-4"></div>
            <p className="font-bold text-slate-800 italic">Gemini está optimizando los espacios...</p>
          </div>
        </div>
      )}
    </div>
  );
}