import { createContext, useContext, useReducer } from "react";
import { reconstruirEstado } from "../lib/estado";

const AulaContext = createContext(null);

const estadoInicial = {
  directorioHandle: null, // handle de la carpeta raíz (File System Access API)
  salones: {}, // { [nombreArchivo]: { eventos: [], estaciones: Map, filas, pcsPorFila } }
  salonActivo: null, // nombre del salón actualmente abierto en la vista de aula
  usuario: "",
  profesor: "",
  tema: "sena",
  mostrarBienvenida: true,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_DIRECTORIO":
      return { ...state, directorioHandle: action.payload };

    case "CARGAR_SALON": {
      const { nombreArchivo, eventos } = action.payload;
      const derivado = reconstruirEstado(eventos);
      return {
        ...state,
        salones: {
          ...state.salones,
          [nombreArchivo]: { eventos, ...derivado },
        },
      };
    }

    case "AGREGAR_EVENTO": {
      const { nombreArchivo, evento } = action.payload;
      const salonActual = state.salones[nombreArchivo];
      const eventosActualizados = [...salonActual.eventos, evento];
      const derivado = reconstruirEstado(eventosActualizados);
      return {
        ...state,
        salones: {
          ...state.salones,
          [nombreArchivo]: { eventos: eventosActualizados, ...derivado },
        },
      };
    }

    case "SET_SALON_ACTIVO":
      return { ...state, salonActivo: action.payload };

    case "SET_USUARIO":
      return { ...state, usuario: action.payload };

    case "SET_PROFESOR":
      return { ...state, profesor: action.payload };

    case "SET_TEMA":
      return { ...state, tema: action.payload };

    case "FINALIZAR_BIENVENIDA":
      return { ...state, mostrarBienvenida: false };

    default:
      console.warn("Acción desconocida en AulaContext:", action.type);
      return state;
  }
}

export function AulaProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, estadoInicial);

  return (
    <AulaContext.Provider value={{ state, dispatch }}>
      {children}
    </AulaContext.Provider>
  );
}

export function useAula() {
  const context = useContext(AulaContext);
  if (!context) {
    throw new Error("useAula debe usarse dentro de un AulaProvider");
  }
  return context;
}
