// src/App.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import { Zap, Layout, Box, Plus, CheckCircle, Users, X, Clock, Sparkles, AlertTriangle } from "lucide-react";
import { DndContext, useSensor, useSensors, PointerSensor, useDroppable, useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { pxToHora, sumarMinutos } from "./utils/timeConverters";
import EscenaVR from "./Components/VR3D/EscenaVR";

const PX_POR_HORA_2D = 96;
const METROS_POR_HORA_3D = 0.25;
const ANCHO_DIA_VR = 1.0;
const PX_15_MIN = 24;
const UNIDADES_15_MIN = 0.0625;

const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DIAS_INDEX = { "Lunes": 0, "Martes": 1, "Miércoles": 2, "Jueves": 3, "Viernes": 4, "Sábado": 5 };

function ColumnaDroppable({ dia, idProfesor, children }) {
  const { setNodeRef } = useDroppable({ id: `${idProfesor}-${dia}` });
  return (
    <div ref={setNodeRef} className="relative border-r border-slate-100 h-[1344px] bg-white/40">
      {Array.from({ length: 14 * 4 }).map((_, i) => (
        <div key={i} className="absolute w-full border-b border-slate-50/50" style={{ top: i * PX_15_MIN, height: PX_15_MIN }} />
      ))}
      {children}
    </div>
  );
}

function MateriaDraggable({ clase, conflicto }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: clase.id,
    data: clase,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    top: `${clase.top}px`,
    height: '90px',
    zIndex: isDragging ? 100 : 10,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`absolute left-1 right-1 p-3 rounded-2xl shadow-xl border-l-4 border-black/20 text-white overflow-hidden transition-all duration-200 ${
        conflicto ? "bg-red-500 animate-pulse ring-4 ring-red-200" : "bg-blue-600 hover:bg-blue-700"
      } cursor-grab active:cursor-grabbing`}
    >
      <div className="flex justify-between items-start">
        <p className="text-[10px] font-black uppercase truncate leading-tight flex-1">{clase.materia}</p>
        {clase.aula && (
          <span className="text-[8px] px-1.5 py-0.5 rounded bg-black/25 font-mono ml-1">{clase.aula}</span>
        )}
      </div>
      <div className="mt-2 space-y-1 opacity-90 text-[8px] font-bold">
        <p className="flex items-center gap-1"><Clock size={8}/> {clase.hora_inicio} - {clase.hora_fin}</p>
      </div>
    </div>
  );
}

export default function App() {
  const [propuesta, setPropuesta] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [aulas, setAulas] = useState([]);
  const [seleccionados, setSeleccionados] = useState([]);
  const [viewMode, setViewMode] = useState('2D');
  const [errores, setErrores] = useState([]);
  const [cargandoIA, setCargandoIA] = useState(false);
  const [mensajeIA, setMensajeIA] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    // Cargar docentes desde el Backend
    axios.get('http://localhost:8000/profesores/')
      .then(res => setProfesores(res.data))
      .catch(() => {
        // Docentes de respaldo si la API no está iniciada
        setProfesores([
          { id_profesor: 1, nombre: "Alan Turing", disponibilidad_1: "08:00-12:00", disponibilidad_2: "14:00-18:00" },
          { id_profesor: 2, nombre: "Ada Lovelace", disponibilidad_1: "09:00-13:00", disponibilidad_2: "15:00-19:00" },
          { id_profesor: 3, nombre: "Grace Hopper", disponibilidad_1: "08:00-14:00", disponibilidad_2: "" }
        ]);
        setErrores(prev => [...prev, "Aviso: Backend no detectado en localhost:8000 (Modo local activado)"]);
      });

    // Cargar materias reales
    axios.get('http://localhost:8000/materias/')
      .then(res => setMaterias(res.data))
      .catch(() => {
        setMaterias([
          { id_materia: 1, nombre: "POO", horas_semana: 6, id_tipo_aula_requerida: 1 },
          { id_materia: 2, nombre: "Estructuras de Datos", horas_semana: 5, id_tipo_aula_requerida: 1 },
          { id_materia: 3, nombre: "Bases de Datos", horas_semana: 4, id_tipo_aula_requerida: 1 },
          { id_materia: 4, nombre: "Redes", horas_semana: 4, id_tipo_aula_requerida: 1 }
        ]);
      });

    // Cargar aulas reales
    axios.get('http://localhost:8000/aulas/')
      .then(res => setAulas(res.data))
      .catch(() => {
        setAulas([
          { id_aula: 1, nombre: "Laboratorio A", id_tipo_aula: 1 },
          { id_aula: 2, nombre: "Aula Magna", id_tipo_aula: 2 }
        ]);
      });
  }, []);

  // Función para solicitar horario generado por Gemini IA
  const solicitarIA = async (idProf) => {
    const profe = profesores.find(p => p.id_profesor === idProf);
    setCargandoIA(true);
    setMensajeIA(`Gemini está calculando la distribución ideal para ${profe?.nombre || 'el docente'}...`);
    
    try {
      const res = await axios.post(`http://localhost:8000/ia/sugerir?id_profesor=${idProf}&id_grupo=1`);
      const sugerencias = res.data?.propuesta || [];

      if (!sugerencias || sugerencias.length === 0) {
        throw new Error("No se obtuvieron bloques sugeridos de la IA");
      }

      if (!seleccionados.includes(idProf)) {
        setSeleccionados(prev => [...prev, idProf]);
      }

      const nuevasClases = sugerencias.map((item, i) => {
        const [hStr, mStr] = (item.hora_inicio || "08:00").split(":");
        const hNum = parseInt(hStr, 10) || 8;
        const mNum = parseInt(mStr, 10) || 0;
        const horasDesde7am = Math.max(0, (hNum - 7) + (mNum / 60));
        const top2D = Math.round(horasDesde7am * PX_POR_HORA_2D);
        const diaIndex = DIAS_INDEX[item.dia] ?? 0;

        return {
          id: `ia-${idProf}-${i}-${Math.random().toString(36).substr(2, 5)}`,
          materia: item.materia || "Materia",
          dia: item.dia || "Lunes",
          aula: item.aula || "Lab A",
          id_materia: item.id_materia || 1,
          id_aula: item.id_aula || 1,
          id_profesor: idProf,
          id_grupo: item.id_grupo || 1,
          hora_inicio: item.hora_inicio || "08:00",
          hora_fin: item.hora_fin || sumarMinutos(item.hora_inicio || "08:00", 90),
          top: top2D,
          x3D: diaIndex * ANCHO_DIA_VR,
          y3D: -(horasDesde7am * METROS_POR_HORA_3D),
        };
      });

      setPropuesta(prev => [...prev.filter(c => c.id_profesor !== idProf), ...nuevasClases]);
      setErrores(prev => [...prev, `✅ Horario para ${profe?.nombre} generado con IA exitosamente`]);
    } catch (err) {
      console.warn("Fallo en IA, usando generación de respaldo:", err);
      setErrores(prev => [...prev, `⚠ IA no disponible (${err.response?.data?.detail || err.message}). Aplicando plantilla manual.`]);
      agregarProfesorManual(idProf);
    } finally {
      setCargandoIA(false);
      setMensajeIA("");
    }
  };

  // Agregar profesor manualmente
  const agregarProfesorManual = (idProf) => {
    if (!seleccionados.includes(idProf)) {
      setSeleccionados(prev => [...prev, idProf]);
    }
    const index = seleccionados.includes(idProf) ? seleccionados.indexOf(idProf) : seleccionados.length;
    const listaMaterias = materias.length > 0 ? materias : [
      { id_materia: 1, nombre: "POO" },
      { id_materia: 2, nombre: "Estructuras de Datos" },
      { id_materia: 3, nombre: "Bases de Datos" },
      { id_materia: 4, nombre: "Redes" }
    ];

    const nuevas = [0, 1].map((i) => {
      const top2D = i * 144;
      const hInicio = pxToHora(top2D);
      const horasDesdeTecho = top2D / PX_POR_HORA_2D;
      const mat = listaMaterias[(idProf + i) % listaMaterias.length];
      const aula = aulas[i % (aulas.length || 1)] || { id_aula: 1, nombre: "Lab A" };

      return {
        id: `p-${idProf}-${i}-${Math.random().toString(36).substr(2, 5)}`,
        materia: mat.nombre,
        dia: i === 0 ? "Lunes" : "Martes",
        aula: aula.nombre,
        id_materia: mat.id_materia || 1,
        id_aula: aula.id_aula || 1,
        id_profesor: idProf,
        id_grupo: 1,
        hora_inicio: hInicio,
        hora_fin: sumarMinutos(hInicio, 90),
        top: top2D,
        x3D: index * ANCHO_DIA_VR,
        y3D: -(horasDesdeTecho * METROS_POR_HORA_3D),
      };
    });
    setPropuesta(prev => [...prev.filter(c => c.id_profesor !== idProf), ...nuevas]);
  };

  const handleDragEnd2D = (event) => {
    const { active, delta, over } = event;
    if (!over) return;
    setPropuesta((prev) =>
      prev.map((clase) => {
        if (clase.id === active.id) {
          const rawTop = clase.top + delta.y;
          const topSnaped = Math.max(0, Math.round(rawTop / PX_15_MIN) * PX_15_MIN);
          const [idProfDest, nuevoDia] = over.id.split('-');
          const hInicio = pxToHora(topSnaped);
          const horasDesdeTecho = topSnaped / PX_POR_HORA_2D;
          const diaIndex = DIAS_INDEX[nuevoDia] ?? 0;

          return {
            ...clase,
            top: topSnaped,
            dia: nuevoDia,
            id_profesor: parseInt(idProfDest),
            hora_inicio: hInicio,
            hora_fin: sumarMinutos(hInicio, 90),
            x3D: diaIndex * ANCHO_DIA_VR,
            y3D: -(horasDesdeTecho * METROS_POR_HORA_3D),
          };
        }
        return clase;
      })
    );
  };

  const manejarMovimientoVR = (id, punto3D) => {
    setPropuesta(prev => prev.map(clase => {
      if (clase.id === id) {
        const snapY = Math.round(punto3D.y / UNIDADES_15_MIN) * UNIDADES_15_MIN;
        const horasDesdeTecho = Math.abs(snapY) / METROS_POR_HORA_3D;
        const top2D = horasDesdeTecho * PX_POR_HORA_2D;
        const hInicio = pxToHora(top2D);
        const colDia = Math.max(0, Math.min(5, Math.round(punto3D.x / ANCHO_DIA_VR)));

        return {
          ...clase,
          y3D: snapY,
          top: top2D,
          hora_inicio: hInicio,
          hora_fin: sumarMinutos(hInicio, 90),
          x3D: colDia * ANCHO_DIA_VR,
          dia: DIAS_SEMANA[colDia] || "Lunes",
        };
      }
      return clase;
    }));
  };

  const confirmarHorarios = async () => {
    if (propuesta.length === 0) {
      alert("No hay materias en la propuesta para guardar.");
      return;
    }
    setErrores([]);
    try {
      const payload = propuesta.map(c => ({
        id_materia: c.id_materia || 1,
        id_aula: c.id_aula || 1,
        id_profesor: parseInt(c.id_profesor),
        id_grupo: c.id_grupo || 1,
        dia: c.dia,
        hora_inicio: c.hora_inicio,
        hora_fin: c.hora_fin,
        es_bloqueado: false
      }));
      await axios.post('http://localhost:8000/horarios/bulk', payload);
      alert("✅ ¡Horarios sincronizados y guardados en PostgreSQL sin conflictos!");
    } catch (err) {
      const detalle = err.response?.data?.detail || "Conflicto de integridad en base de datos";
      setErrores([detalle]);
    }
  };

  return (
    <div className="h-screen w-screen bg-slate-950 overflow-hidden font-sans relative">

      {/* Modal / Overlay de carga de la IA */}
      {cargandoIA && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[2000] flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
          <div className="relative mb-6">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-indigo-600 to-purple-500 animate-spin flex items-center justify-center shadow-2xl shadow-indigo-500/50"></div>
            <Sparkles className="absolute inset-0 m-auto text-white animate-pulse" size={32} />
          </div>
          <h3 className="text-xl font-black text-white tracking-tight mb-2">Optimizando con Gemini AI</h3>
          <p className="text-slate-400 text-xs font-mono max-w-md">{mensajeIA}</p>
        </div>
      )}

      {/* Switcher de Vista 2D / 3D */}
      <div className="fixed top-5 right-5 z-[1000] flex gap-2">
        <button 
          onClick={() => setViewMode('2D')} 
          className={`px-5 py-2.5 rounded-2xl font-bold flex gap-2 shadow-xl border transition-all ${
            viewMode === '2D' ? 'bg-indigo-600 text-white border-indigo-400' : 'bg-white text-slate-900 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Layout size={18}/> Web 2D
        </button>
        <button 
          onClick={() => setViewMode('3D')} 
          className={`px-5 py-2.5 rounded-2xl font-bold flex gap-2 shadow-xl border transition-all ${
            viewMode === '3D' ? 'bg-purple-600 text-white border-purple-400' : 'bg-white text-slate-900 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Box size={18}/> Vista VR
        </button>
      </div>

      {viewMode === '3D' ? (
        <EscenaVR
          propuesta={propuesta}
          profesores={profesores}
          alMoverMateria={manejarMovimientoVR}
        />
      ) : (
        <div className="flex h-full">
          {/* Barra Lateral */}
          <aside className="w-80 bg-white border-r border-slate-200 flex flex-col p-6 shadow-2xl z-50">
            <div className="flex items-center gap-3 mb-8">
              <div className="bg-slate-900 p-3 rounded-2xl text-white shadow-xl ring-4 ring-slate-50">
                <Zap size={24} fill="currentColor" className="text-indigo-500" />
              </div>
              <div>
                <h1 className="text-sm font-black tracking-tight text-slate-900">SMARTSCHEDULE</h1>
                <p className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest flex items-center gap-1">
                  <Sparkles size={10}/> AI & VR System
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 scrollbar-hide">
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Docentes Disponibles</h2>
                <span className="text-[9px] font-bold px-2 py-0.5 bg-slate-100 rounded-full text-slate-500">{profesores.length}</span>
              </div>

              {profesores.map(p => {
                const estaSeleccionado = seleccionados.includes(p.id_profesor);
                return (
                  <div 
                    key={p.id_profesor} 
                    className={`p-3.5 rounded-2xl border transition-all ${
                      estaSeleccionado ? 'bg-indigo-50/70 border-indigo-200 shadow-sm' : 'bg-white hover:border-slate-300 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-bold text-xs text-slate-800 truncate">{p.nombre}</p>
                      {estaSeleccionado && (
                        <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                      )}
                    </div>
                    <p className="text-[9px] text-slate-400 font-mono mb-3 truncate">
                      {p.disponibilidad_1 || "08:00 - 14:00"}
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => solicitarIA(p.id_profesor)}
                        disabled={cargandoIA}
                        className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black shadow-md shadow-indigo-600/20 active:scale-95 transition-all"
                        title="Generar propuesta automática con Google Gemini"
                      >
                        <Sparkles size={12}/> Sugerir IA
                      </button>

                      <button 
                        onClick={() => agregarProfesorManual(p.id_profesor)}
                        className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold active:scale-95 transition-all"
                        title="Agregar manualmente"
                      >
                        <Plus size={12}/> Manual
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="bg-slate-900 rounded-[2rem] p-5 min-h-[140px] font-mono text-[9px] shadow-inner text-indigo-300 mt-4">
                <p className="text-slate-500 mb-2 border-b border-slate-800 pb-2 uppercase tracking-tighter flex items-center justify-between">
                  <span>System_Console</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping"></span>
                </p>
                {errores.length === 0 ? (
                  <p className="text-slate-600 italic mt-6 text-center">Listo para sincronizar...</p>
                ) : (
                  errores.map((err, i) => (
                    <p key={i} className="text-amber-300 mb-1 leading-tight font-mono">
                      {err}
                    </p>
                  ))
                )}
              </div>
            </div>

            <button 
              onClick={confirmarHorarios} 
              className="mt-6 w-full bg-indigo-600 hover:bg-emerald-600 text-white py-4 rounded-2xl font-black text-[11px] uppercase tracking-wider shadow-xl shadow-indigo-600/20 transition-all active:translate-y-0.5 flex items-center justify-center gap-2"
            >
              <CheckCircle size={16} /> Confirmar en Base de Datos
            </button>
          </aside>

          {/* Área Principal de Calendarios */}
          <main className="flex-1 p-8 overflow-x-auto overflow-y-hidden bg-slate-50">
            {seleccionados.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xl mb-4">
                  <Users size={40} className="text-indigo-500" />
                </div>
                <h3 className="text-lg font-black text-slate-800">Ningún docente seleccionado</h3>
                <p className="text-xs text-slate-500 max-w-sm mt-1">
                  Usa los botones de la barra lateral para <span className="font-bold text-indigo-600">Sugerir con IA</span> o agregar horarios manualmente.
                </p>
              </div>
            ) : (
              <DndContext sensors={sensors} onDragEnd={handleDragEnd2D}>
                <div className="flex flex-row gap-10 h-full items-start">
                  {seleccionados.map(idProf => {
                    const profe = profesores.find(p => p.id_profesor === idProf);
                    return (
                      <div key={idProf} className="flex flex-col h-full w-[800px] min-w-[800px] bg-white rounded-[3rem] shadow-2xl border border-slate-100 overflow-hidden ring-1 ring-black/5">
                        <div className="bg-slate-900 text-white p-6 flex justify-between items-center">
                          <span className="font-black uppercase text-xs tracking-[0.2em] flex gap-3 items-center">
                            <Users size={18} className="text-indigo-400"/> {profe?.nombre}
                          </span>
                          <button 
                            onClick={() => { 
                              setSeleccionados(prev => prev.filter(id => id !== idProf)); 
                              setPropuesta(prev => prev.filter(c => c.id_profesor !== idProf)); 
                            }} 
                            className="p-2 hover:bg-red-500/20 hover:text-red-400 rounded-full transition-all"
                            title="Quitar de la vista"
                          >
                            <X size={18}/>
                          </button>
                        </div>

                        <div className="flex-1 overflow-y-auto relative scrollbar-hide">
                          <div className="grid grid-cols-[80px_repeat(6,1fr)] bg-white border-b sticky top-0 z-40 h-12 shadow-sm">
                            <div className="border-r border-slate-100 flex items-center justify-center font-mono text-[9px] text-slate-400">HORA</div>
                            {DIAS_SEMANA.map(d => (
                              <div key={d} className="flex items-center justify-center text-[10px] font-black uppercase text-slate-500">
                                {d}
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-[80px_repeat(6,1fr)] relative">
                            <div className="bg-slate-50/50 border-r border-slate-100">
                              {Array.from({ length: 14 }).map((_, i) => (
                                <div key={i} className="h-24 border-b border-slate-100 flex items-center justify-center text-[10px] font-mono text-slate-400">
                                  {i + 7}:00
                                </div>
                              ))}
                            </div>

                            {DIAS_SEMANA.map(dia => (
                              <ColumnaDroppable key={dia} dia={dia} idProfesor={idProf}>
                                {propuesta
                                  .filter(p => p.dia === dia && p.id_profesor === idProf)
                                  .map(clase => {
                                    const conflicto = propuesta.some(otra => {
                                      if (otra.id === clase.id || otra.dia !== clase.dia) return false;
                                      // Choque si es el mismo profesor o la misma aula
                                      const solapa = (clase.top < (otra.top + 90) - 10) && ((clase.top + 90) > otra.top + 10);
                                      return solapa && (clase.id_profesor === otra.id_profesor || (clase.id_aula && clase.id_aula === otra.id_aula));
                                    });
                                    return <MateriaDraggable key={clase.id} clase={clase} conflicto={conflicto} />;
                                  })}
                              </ColumnaDroppable>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </DndContext>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
