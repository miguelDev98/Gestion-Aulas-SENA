import { useState } from "react";
import { useAula } from "./context/AulaContext";
import GestionSalones from "./components/salones/GestionSalones";
import VistaAula from "./components/aula/VistaAula";
import Dashboard from "./components/dashboard/Dashboard";

function App() {
  const { state, dispatch } = useAula();
  const [pestañaActiva, setPestañaActiva] = useState("aula");

  return (
    <div className="min-h-screen bg-gray-50">
      {state.salonActivo ? (
        <div>
          <div className="max-w-5xl mx-auto pt-4 px-6 flex items-center justify-between">
            <button
              onClick={() => dispatch({ type: "SET_SALON_ACTIVO", payload: null })}
              className="text-sm text-blue-600 hover:underline"
            >
              ← Volver a gestión de salones
            </button>

            <div className="flex gap-2">
              <button
                onClick={() => setPestañaActiva("aula")}
                className={`text-sm px-3 py-1.5 rounded-lg ${
                  pestañaActiva === "aula"
                    ? "bg-blue-600 text-white"
                    : "bg-white text-gray-600 border border-gray-200"
                }`}
              >
                Vista de aula
              </button>
              <button
                onClick={() => setPestañaActiva("dashboard")}
                className={`text-sm px-3 py-1.5 rounded-lg ${
                  pestañaActiva === "dashboard"
                    ? "bg-blue-600 text-white"
                    : "bg-white text-gray-600 border border-gray-200"
                }`}
              >
                Dashboard
              </button>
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
