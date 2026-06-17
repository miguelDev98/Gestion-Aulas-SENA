import { useState, useEffect } from "react";
import { useAula } from "../../context/AulaContext";
import {
  soportaFileSystemAccess,
  elegirDirectorio,
  listarSalones,
  leerSalon,
  crearArchivoSalon,
  guardarSalon,
} from "../../lib/fileSystem";
import { crearEvento } from "../../lib/csv";

export default function GestionSalones() {
  const { state, dispatch } = useAula();
  const [nombreSalon, setNombreSalon] = useState("");
  const [numFilas, setNumFilas] = useState(1);
  const [pcsPorFila, setPcsPorFila] = useState([6]);
  const [error, setError] = useState(null);
  const [salonesDisponibles, setSalonesDisponibles] = useState([]);

  const compatible = soportaFileSystemAccess();

  // Si ya existe un directorioHandle (porque el usuario lo eligió antes y
  // volvió a esta pantalla desde la vista de aula), listamos los salones
  // automáticamente. Sin esto, la lista solo se llenaba dentro del click
  // de "Elegir carpeta", y al remontar el componente quedaba vacía aunque
  // el handle siguiera vivo en el contexto.
  useEffect(() => {
    if (!state.directorioHandle) return;

    let cancelado = false;
    async function refrescarLista() {
      try {
        const nombres = await listarSalones(state.directorioHandle);
        if (!cancelado) setSalonesDisponibles(nombres);
      } catch (err) {
        if (!cancelado) {
          setError("No se pudo leer la carpeta: " + err.message);
        }
      }
    }
    refrescarLista();

    return () => {
      cancelado = true;
    };
  }, [state.directorioHandle]);

  async function handleElegirCarpeta() {
    try {
      const handle = await elegirDirectorio();
      dispatch({ type: "SET_DIRECTORIO", payload: handle });
      setError(null);
    } catch (err) {
      // El usuario cancela el picker -> no es un error real, lo ignoramos
      if (err.name !== "AbortError") {
        setError("No se pudo abrir la carpeta: " + err.message);
      }
    }
  }

  function handleNumFilasChange(valor) {
    const n = Math.max(1, Number(valor) || 1);
    setNumFilas(n);
    // Ajusta el array de pcsPorFila al nuevo número de filas,
    // conservando los valores ya ingresados donde sea posible.
    setPcsPorFila((prev) => {
      const nuevo = [...prev];
      while (nuevo.length < n) nuevo.push(6);
      return nuevo.slice(0, n);
    });
  }

  function handlePcsFilaChange(index, valor) {
    const n = Math.max(1, Number(valor) || 1);
    setPcsPorFila((prev) => {
      const nuevo = [...prev];
      nuevo[index] = n;
      return nuevo;
    });
  }

  async function handleCrearSalon(e) {
    e.preventDefault();
    if (!state.directorioHandle) {
      setError("Primero elige una carpeta de trabajo.");
      return;
    }
    if (!nombreSalon.trim()) {
      setError("El salón necesita un nombre.");
      return;
    }

    const nombreArchivo = `${nombreSalon.trim()}.csv`;

    try {
      await crearArchivoSalon(state.directorioHandle, nombreArchivo);

      // Genera un evento "layout" por cada estación definida en el grid
      const eventosLayout = [];
      for (let fila = 1; fila <= numFilas; fila++) {
        const cantidadEnFila = pcsPorFila[fila - 1];
        for (let posicion = 1; posicion <= cantidadEnFila; posicion++) {
          eventosLayout.push(
            crearEvento({
              tipo_evento: "layout",
              estacion_id: `${nombreSalon.trim()}-f${fila}-p${posicion}`,
              fila,
              posicion,
            })
          );
        }
      }

      await guardarSalon(state.directorioHandle, nombreArchivo, eventosLayout);
      dispatch({
        type: "CARGAR_SALON",
        payload: { nombreArchivo, eventos: eventosLayout },
      });
      dispatch({ type: "SET_SALON_ACTIVO", payload: nombreArchivo });

      setError(null);
      setNombreSalon("");
    } catch (err) {
      setError("No se pudo crear el salón: " + err.message);
    }
  }

  async function handleAbrirSalonExistente(nombreArchivo) {
    try {
      const eventos = await leerSalon(state.directorioHandle, nombreArchivo);
      dispatch({ type: "CARGAR_SALON", payload: { nombreArchivo, eventos } });
      dispatch({ type: "SET_SALON_ACTIVO", payload: nombreArchivo });
    } catch (err) {
      setError("No se pudo abrir el salón: " + err.message);
    }
  }

  if (!compatible) {
    return (
      <div className="max-w-md mx-auto mt-12 p-6 bg-red-50 border border-red-200 rounded-lg">
        <h2 className="text-lg font-semibold text-red-800">
          Navegador no compatible
        </h2>
        <p className="mt-2 text-red-700">
          Esta app necesita la File System Access API, disponible solo en
          Chrome o Edge. Por favor abre la app en uno de esos navegadores.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto mt-10 p-6 space-y-6">
      <h1 className="text-2xl font-semibold text-gray-800">
        Gestión de salones
      </h1>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
          {error}
        </div>
      )}

      {!state.directorioHandle ? (
        <button
          onClick={handleElegirCarpeta}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Elegir carpeta de trabajo
        </button>
      ) : (
        <div className="space-y-6">
          <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded p-3">
            Carpeta conectada correctamente.
          </div>

          {salonesDisponibles.length > 0 && (
            <div>
              <h2 className="font-medium text-gray-700 mb-2">
                Salones existentes
              </h2>
              <ul className="space-y-2">
                {salonesDisponibles.map((nombre) => (
                  <li key={nombre}>
                    <button
                      onClick={() => handleAbrirSalonExistente(nombre)}
                      className="w-full text-left px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
                    >
                      {nombre}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleCrearSalon} className="space-y-4 border-t pt-6">
            <h2 className="font-medium text-gray-700">Crear salón nuevo</h2>

            <div>
              <label className="block text-sm text-gray-600 mb-1">
                Nombre del salón
              </label>
              <input
                type="text"
                value={nombreSalon}
                onChange={(e) => setNombreSalon(e.target.value)}
                placeholder="ej. salon-301"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1">
                Número de filas
              </label>
              <input
                type="number"
                min="1"
                value={numFilas}
                onChange={(e) => handleNumFilasChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm text-gray-600 mb-1">
                PCs por fila
              </label>
              {pcsPorFila.map((cantidad, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="text-sm text-gray-500 w-16">
                    Fila {index + 1}
                  </span>
                  <input
                    type="number"
                    min="1"
                    value={cantidad}
                    onChange={(e) =>
                      handlePcsFilaChange(index, e.target.value)
                    }
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Crear salón
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
