import React from 'react';
import { Zap, Plus, CheckCircle } from 'lucide-react';

export default function Sidebar({ profesores, seleccionados, agregarProfesor, errores, onConfirm }) {
  return (
    <aside className="w-64 bg-white border-r border-slate-300 flex flex-col p-5 shadow-2xl z-50 text-center">
      <div className="flex justify-center mb-10">
        <div className="bg-slate-900 p-3 rounded-2xl text-white shadow-xl">
          <Zap size={28} fill="currentColor" className="text-blue-500" />
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto space-y-8">
        <div>
          <h2 className="text-[10px] font-black text-slate-400 uppercase mb-4">Docentes</h2>
          <div className="grid gap-2">
            {profesores.map(p => (
              <button 
                key={p.id_profesor} 
                onClick={() => agregarProfesor(p.id_profesor)}
                className={`w-full flex items-center justify-between p-3 rounded-xl border text-[11px] font-bold transition-all ${seleccionados.includes(p.id_profesor) ? 'opacity-50 bg-slate-100' : 'bg-white hover:border-black'}`}
              >
                {p.nombre} <Plus size={12}/>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col min-h-[200px]">
          <h2 className="text-[10px] font-black text-slate-400 uppercase mb-4">Consola</h2>
          <div className="flex-1 bg-slate-900 rounded-3xl p-4 shadow-inner overflow-y-auto font-mono text-[9px]">
            {errores.length === 0 ? <p className="text-slate-600 mt-12">status: ok</p> : (
              <ul className="space-y-2">
                {errores.map((err, i) => <li key={i} className="text-red-400 border-l border-red-500 pl-2 text-left">{err}</li>)}
              </ul>
            )}
          </div>
        </div>
      </div>

      <button onClick={onConfirm} className="mt-6 w-full bg-blue-600 text-white py-4 rounded-xl font-black text-[10px] uppercase shadow-xl hover:bg-green-600 transition-all">
        <CheckCircle size={14} className="inline mr-2" /> Confirmar
      </button>
    </aside>
  );
}