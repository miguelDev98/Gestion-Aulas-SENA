import { useEffect, useMemo, useState } from "react";
import { useAula } from "./context/AulaContext";
import Bienvenida from "./components/bienvenida/Bienvenida";
import GestionSalones from "./components/salones/GestionSalones";
import VistaAula from "./components/aula/VistaAula";
import Dashboard from "./components/dashboard/Dashboard";

const temas = {
  sena: {
    shell: "bg-[#eef7f0]",
    card: "bg-white",
    text: "text-slate-800",
    muted: "text-slate-500",
    primary: "bg-[#0b5f3c] hover:bg-[#0a5031]",
    secondary: "bg-[#e8f5ed] text-[#0b5f3c]",
    border: "border-[#d8e7dc]",
  },
  claro: {
    shell: "bg-[#f7f8fb]",
    card: "bg-white",
    text: "text-slate-800",
    muted: "text-slate-500",
    primary: "bg-[#3b82f6] hover:bg-[#2563eb]",
    secondary: "bg-[#eff6ff] text-[#1d4ed8]",
    border: "border-slate-200",
  },
  oscuro: {
    shell: "bg-[#0f172a]",
    card: "bg-[#111827]",
    text: "text-slate-100",
    muted: "text-slate-400",
    primary: "bg-[#22c55e] hover:bg-[#16a34a]",
    secondary: "bg-[#0f2b1d] text-[#86efac]",
    border: "border-slate-700",
  },
};

function App() {
  const { state, dispatch } = useAula();
  const [pestañaActiva, setPestañaActiva] = useState("aula");

  useEffect(() => {
    document.documentElement.style.backgroundColor =
      state.tema === "oscuro" ? "#0f172a" : "#eef7f0";
  }, [state.tema]);

  const temaActual = useMemo(() => temas[state.tema] || temas.sena, [state.tema]);

  if (state.mostrarBienvenida) {
    return <Bienvenida />;
  }

  return (
    <div className={`min-h-screen ${temaActual.shell}`}>
      {state.salonActivo ? (
        <div>
          <div className={`mx-auto max-w-6xl px-6 pt-4 ${temaActual.text}`}>
            <div className={`flex flex-col gap-3 rounded-2xl border ${temaActual.border} ${temaActual.card} p-4 shadow-sm md:flex-row md:items-center md:justify-between`}>
              <div>
                <button
                  onClick={() => dispatch({ type: "SET_SALON_ACTIVO", payload: null })}
                  className={`text-sm font-medium ${temaActual.secondary} rounded-lg px-3 py-1.5 transition`}
                >
                  ← Volver a gestión de salones
                </button>
                <p className={`mt-2 text-sm ${temaActual.muted}`}>
                  {state.usuario || "Usuario"} · {state.profesor || "Profesor"}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setPestañaActiva("aula")}
                  className={`rounded-lg px-3 py-1.5 text-sm ${
                    pestañaActiva === "aula"
                      ? `${temaActual.primary} text-white`
                      : `${temaActual.card} ${temaActual.text} border ${temaActual.border}`
                  }`}
                >
                  Vista de aula
                </button>
                <button
                  onClick={() => setPestañaActiva("dashboard")}
                  className={`rounded-lg px-3 py-1.5 text-sm ${
                    pestañaActiva === "dashboard"
                      ? `${temaActual.primary} text-white`
                      : `${temaActual.card} ${temaActual.text} border ${temaActual.border}`
                  }`}
                >
                  Dashboard
                </button>
              </div>
            </div>
          </div>

          {pestañaActiva === "aula" ? <VistaAula /> : <Dashboard />}
        </div>
      ) : (
        <GestionSalones />
      )}
    </div>
  );
}

export default App;
