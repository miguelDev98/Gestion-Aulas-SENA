import { useState } from "react";
import { useAula } from "../../context/AulaContext";
import { guardarSalon } from "../../lib/fileSystem";
import { crearEvento, nombresToTexto } from "../../lib/csv";

export default function VistaAula() {
  const { state, dispatch } = useAula();
  const { salonActivo, directorioHandle, salones } = state;
  const salon = salones[salonActivo];

  const [estacionSeleccionada, setEstacionSeleccionada] = useState(null);
  const [fichaInput, setFichaInput] = useState("");
  const [nombresInput, setNombresInput] = useState([""]);
  const [novedadInput, setNovedadInput] = useState("");
  const [error, setError] = useState(null);

  if (!salon) {
    return (
      <p className="text-center text-gray-500 mt-10">
        No hay un salón activo. Vuelve a la gestión de salones.
      </p>
    );
  }

  // Agrupa las estaciones por fila para renderizar el grid correctamente.
  const estacionesPorFila = new Map();
  for (const estacion of salon.estaciones.values()) {
    const lista = estacionesPorFila.get(estacion.fila) || [];
    lista.push(estacion);
    estacionesPorFila.set(estacion.fila, lista);
  }
  for (const lista of estacionesPorFila.values()) {
    lista.sort((a, b) => a.posicion - b.posicion);
  }
  const filasOrdenadas = [...estacionesPorFila.keys()].sort((a, b) => a - b);

  /**
   * Aplica un evento nuevo: actualiza el estado en memoria (vía dispatch)
   * y sincroniza el archivo CSV en disco. Centralizar esto aquí evita
   * repetir la misma secuencia de 2 pasos en cada acción del panel.
   */
  async function aplicarEvento(datosEvento) {
    const evento = crearEvento(datosEvento);
    const eventosActualizados = [...salon.eventos, evento];

    try {
      await guardarSalon(directorioHandle, salonActivo, eventosActualizados);
      dispatch({
        type: "AGREGAR_EVENTO",
        payload: { nombreArchivo: salonActivo, evento },
      });
      setError(null);
    } catch (err) {
      setError("No se pudo guardar el cambio: " + err.message);
    }
  }

  function handleAsignarFicha(e) {
    e.preventDefault();
    if (!fichaInput.trim()) return;
    aplicarEvento({
      tipo_evento: "asignacion",
      estacion_id: estacionSeleccionada.id,
      ficha: fichaInput.trim(),
      estudiantes: nombresToTexto(nombresInput),
    });
    setFichaInput("");
    setNombresInput([""]);
  }

  function handleNombreChange(index, valor) {
    setNombresInput((prev) => {
      const nuevo = [...prev];
      nuevo[index] = valor;
      return nuevo;
    });
  }

  function handleAgregarNombre() {
    setNombresInput((prev) => [...prev, ""]);
  }

  function handleQuitarNombre(index) {
    setNombresInput((prev) => prev.filter((_, i) => i !== index));
  }

  function handleLiberar() {
    aplicarEvento({
      tipo_evento: "liberacion",
      estacion_id: estacionSeleccionada.id,
    });
  }

  function handleReportarNovedad(e) {
    e.preventDefault();
    if (!novedadInput.trim()) return;
    aplicarEvento({
      tipo_evento: "novedad",
      estacion_id: estacionSeleccionada.id,
      descripcion_novedad: novedadInput.trim(),
    });
    setNovedadInput("");
  }

  function handleMarcarReparado() {
    aplicarEvento({
      tipo_evento: "reparacion",
      estacion_id: estacionSeleccionada.id,
    });
  }

  // La estación seleccionada puede haber cambiado de estado tras un evento;
  // siempre se relee la versión actual desde el estado del salón, no del
  // closure original, para que el panel refleje el cambio sin retraso.
  const estacionActual = estacionSeleccionada
    ? salon.estaciones.get(estacionSeleccionada.id)
    : null;

  return (
    <div className="max-w-5xl mx-auto mt-8 p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold text-gray-800">{salonActivo}</h1>
        <div className="flex gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-gray-200 border border-gray-300" />
            Libre
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-green-200 border border-green-400" />
            Asignado
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-red-200 border border-red-400" />
            Dañado
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-6 flex-wrap">
        <div className="flex-[2] min-w-[300px] space-y-3">
          {filasOrdenadas.map((numFila) => (
            <div
              key={numFila}
              className="grid gap-2"
              style={{
                gridTemplateColumns: `repeat(${estacionesPorFila.get(numFila).length}, minmax(0, 1fr))`,
              }}
            >
              {estacionesPorFila.get(numFila).map((estacion) => {
                const seleccionada = estacionSeleccionada?.id === estacion.id;
                const colorClase =
                  estacion.estadoEquipo === "dañado"
                    ? "bg-red-50 border-red-300"
                    : estacion.fichaActual
                    ? "bg-green-50 border-green-300"
                    : "bg-gray-50 border-gray-200";

                return (
                  <button
                    key={estacion.id}
                    onClick={() => setEstacionSeleccionada(estacion)}
                    className={`p-2 rounded-lg border text-center transition ${colorClase} ${
                      seleccionada ? "ring-2 ring-blue-500" : ""
                    }`}
                  >
                    <p className="text-xs text-gray-600">
                      F{estacion.fila}-P{estacion.posicion}
                    </p>
                    {estacion.fichaActual && (
                      <p className="text-xs font-medium text-green-700 truncate">
                        {estacion.fichaActual}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex-1 min-w-[240px]">
          {!estacionActual ? (
            <div className="p-4 bg-gray-50 rounded-lg text-sm text-gray-500">
              Selecciona una estación para ver el detalle.
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
              <div>
                <p className="text-xs text-gray-500">Estación seleccionada</p>
                <p className="font-medium text-gray-800">
                  F{estacionActual.fila}-P{estacionActual.posicion}
                </p>
              </div>

              <span
                className={`inline-block text-xs px-2 py-1 rounded-md ${
                  estacionActual.estadoEquipo === "dañado"
                    ? "bg-red-100 text-red-700"
                    : "bg-green-100 text-green-700"
                }`}
              >
                {estacionActual.estadoEquipo === "dañado"
                  ? "Dañado"
                  : "Operativo"}
              </span>

              {estacionActual.ultimaNovedad && (
                <div>
                  <p className="text-xs text-gray-500">Última novedad</p>
                  <p className="text-sm text-gray-700">
                    {estacionActual.ultimaNovedad}
                  </p>
                </div>
              )}

              {estacionActual.estadoEquipo === "dañado" ? (
                <button
                  onClick={handleMarcarReparado}
                  className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                >
                  Marcar reparado
                </button>
              ) : estacionActual.fichaActual ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-500">Ficha asignada</p>
                    <p className="text-sm font-medium text-gray-800">
                      {estacionActual.fichaActual}
                    </p>
                  </div>
                  {estacionActual.estudiantesActuales?.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-500">Estudiantes</p>
                      <ul className="text-sm text-gray-700 list-disc list-inside">
                        {estacionActual.estudiantesActuales.map((nombre) => (
                          <li key={nombre}>{nombre}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <button
                    onClick={handleLiberar}
                    className="w-full px-3 py-2 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-700"
                  >
                    Liberar estación
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAsignarFicha} className="space-y-2">
                  <label className="block text-xs text-gray-500">
                    Asignar ficha
                  </label>
                  <input
                    type="text"
                    value={fichaInput}
                    onChange={(e) => setFichaInput(e.target.value)}
                    placeholder="# de ficha"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />

                  <label className="block text-xs text-gray-500 pt-1">
                    Estudiantes del grupo
                  </label>
                  {nombresInput.map((nombre, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={nombre}
                        onChange={(e) =>
                          handleNombreChange(index, e.target.value)
                        }
                        placeholder={`Estudiante ${index + 1}`}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                      {nombresInput.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleQuitarNombre(index)}
                          className="px-2 text-gray-400 hover:text-red-600"
                          aria-label="Quitar estudiante"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={handleAgregarNombre}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    + Agregar estudiante
                  </button>

                  <button
                    type="submit"
                    className="w-full px-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700"
                  >
                    Asignar
                  </button>
                </form>
              )}

              {estacionActual.estadoEquipo !== "dañado" && (
                <form
                  onSubmit={handleReportarNovedad}
                  className="space-y-2 border-t pt-4"
                >
                  <label className="block text-xs text-gray-500">
                    Reportar novedad
                  </label>
                  <input
                    type="text"
                    value={novedadInput}
                    onChange={(e) => setNovedadInput(e.target.value)}
                    placeholder="ej. Mouse no responde"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full px-3 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
                  >
                    Reportar
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
