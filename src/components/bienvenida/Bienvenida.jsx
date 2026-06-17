import { useState } from "react";
import { useAula } from "../../context/AulaContext";

const temasDisponibles = [
  {
    value: "sena",
    label: "SENA",
    descripcion: "Verde institucional",
  },
  {
    value: "claro",
    label: "Claro",
    descripcion: "Acentos suaves",
  },
  {
    value: "oscuro",
    label: "Oscuro",
    descripcion: "Vista premium",
  },
];

export default function Bienvenida() {
  const { state, dispatch } = useAula();
  const [usuario, setUsuario] = useState(state.usuario || "");
  const [profesor, setProfesor] = useState(state.profesor || "");
  const [tema, setTema] = useState(state.tema || "sena");

  function handleSubmit(e) {
    e.preventDefault();

    dispatch({
      type: "SET_USUARIO",
      payload: usuario.trim() || "Usuario",
    });
    dispatch({
      type: "SET_PROFESOR",
      payload: profesor.trim() || "Profesor",
    });
    dispatch({ type: "SET_TEMA", payload: tema });
    dispatch({ type: "FINALIZAR_BIENVENIDA" });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#eef7f0] via-white to-[#f7f3e6] px-4 py-10">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-[#dfeee3] bg-white shadow-xl">
        <div className="grid md:grid-cols-[1.1fr_0.9fr]">
          <div className="bg-gradient-to-br from-[#0b5f3c] via-[#1b7a4f] to-[#3a9a64] p-10 text-white">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-100">
              Servicio Nacional de Aprendizaje
            </p>
            <h1 className="mt-4 text-4xl font-bold">Gestión de aula</h1>
            <p className="mt-3 text-sm text-emerald-50">
              Controla el estado de los equipos, registra novedades y mantén el
              seguimiento del aula en un solo lugar.
            </p>

            <div className="mt-8 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-xs uppercase tracking-[0.2em] text-emerald-100">
                Panel rápido
              </p>
              <div className="mt-3 flex gap-3">
                <span className="rounded-full bg-white/15 px-3 py-1 text-sm">PCs</span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-sm">Novedades</span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-sm">Dashboard</span>
              </div>
            </div>
          </div>

          <div className="p-8 md:p-10">
            <h2 className="text-2xl font-semibold text-slate-800">Bienvenida</h2>
            <p className="mt-2 text-sm text-slate-500">
              Personaliza la experiencia antes de empezar.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Nombre de quien usa el sistema
                </label>
                <input
                  type="text"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  placeholder="Ej. Ana Gómez"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none ring-0 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Profesor que registra el aula
                </label>
                <input
                  type="text"
                  value={profesor}
                  onChange={(e) => setProfesor(e.target.value)}
                  placeholder="Ej. Ing. Carlos Pérez"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none ring-0 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Tema visual
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {temasDisponibles.map((opcion) => (
                    <button
                      type="button"
                      key={opcion.value}
                      onClick={() => setTema(opcion.value)}
                      className={`rounded-2xl border p-3 text-left transition ${
                        tema === opcion.value
                          ? "border-emerald-500 bg-emerald-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <p className="font-semibold text-slate-800">{opcion.label}</p>
                      <p className="text-xs text-slate-500">{opcion.descripcion}</p>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0b5f3c] px-4 py-3 font-semibold text-white transition hover:bg-[#0a5031]"
              >
                Continuar al sistema
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
