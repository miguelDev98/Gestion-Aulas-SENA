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
    <div className="min-h-screen bg-gradient-to-br from-[#eef7f0] via-white to-[#f7f3e6] px-4 py-10">
      <div className="mx-auto max-w-5xl rounded-3xl border border-[#dfeee3] bg-white shadow-xl">
        <div className="grid gap-0 md:grid-cols-[1fr_1.1fr]">
          <div className="bg-gradient-to-br from-[#0b5f3c] via-[#15824f] to-[#56a66b] p-8 text-white md:p-10">
            <p className="text-xs uppercase tracking-[0.3em] text-emerald-100">
              SENA
            </p>
            <h1 className="mt-3 text-3xl font-semibold">Gestión de salones</h1>
            <p className="mt-3 text-sm text-emerald-50">
              Selecciona la carpeta donde se guardarán los salones y comienza a organizar el aula.
            </p>

            <div className="mt-8 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-xs uppercase tracking-[0.25em] text-emerald-100">
                Ruta de trabajo
              </p>
              <p className="mt-2 text-sm font-medium">
                {state.directorioHandle ? "Carpeta conectada" : "Sin carpeta seleccionada"}
              </p>
            </div>
          </div>

          <div className="p-8 md:p-10">
            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {!state.directorioHandle ? (
              <div className="flex h-full flex-col justify-center">
                <div className="rounded-2xl border border-dashed border-emerald-300 bg-emerald-50 p-8 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
                    <span className="text-2xl font-semibold text-emerald-700">📁</span>
                  </div>
                  <h2 className="mt-4 text-xl font-semibold text-slate-800">
                    Elige una carpeta de trabajo
                  </h2>
                  <p className="mt-2 text-sm text-slate-500">
                    Aquí se guardarán todos los salones y registros del aula.
                  </p>
                  <button
                    onClick={handleElegirCarpeta}
                    className="mt-6 inline-flex items-center rounded-xl bg-[#0b5f3c] px-5 py-3 font-semibold text-white transition hover:bg-[#0a5031]"
                  >
                    Seleccionar carpeta
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  ✅ Carpeta conectada correctamente.
                </div>

                {salonesDisponibles.length > 0 && (
                  <div>
                    <h2 className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                      Salones existentes
                    </h2>
                    <div className="grid gap-2">
                      {salonesDisponibles.map((nombre) => (
                        <button
                          key={nombre}
                          onClick={() => handleAbrirSalonExistente(nombre)}
                          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:bg-slate-100"
                        >
                          <span className="font-medium text-slate-700">{nombre}</span>
                          <span className="text-xs text-slate-500">Abrir</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleCrearSalon} className="space-y-4 rounded-2xl border border-slate-200 p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Crear salón nuevo
                  </h2>

                  <div>
                    <label className="mb-1 block text-sm text-slate-600">
                      Nombre del salón
                    </label>
                    <input
                      type="text"
                      value={nombreSalon}
                      onChange={(e) => setNombreSalon(e.target.value)}
                      placeholder="ej. salon-301"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm text-slate-600">
                      Número de filas
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={numFilas}
                      onChange={(e) => handleNumFilasChange(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="mb-1 block text-sm text-slate-600">
                      PCs por fila
                    </label>
                    {pcsPorFila.map((cantidad, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <span className="w-16 text-sm text-slate-500">
                          Fila {index + 1}
                        </span>
                        <input
                          type="number"
                          min="1"
                          value={cantidad}
                          onChange={(e) =>
                            handlePcsFilaChange(index, e.target.value)
                          }
                          className="flex-1 rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#0b5f3c] px-4 py-3 font-semibold text-white transition hover:bg-[#0a5031]"
                  >
                    Crear salón
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
