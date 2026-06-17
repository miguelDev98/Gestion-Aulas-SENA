import { useState } from "react";
import { useAula } from "../../context/AulaContext";
import { guardarSalon } from "../../lib/fileSystem";
import { crearEvento, nombresToTexto } from "../../lib/csv";

// Componente para la silueta de la PC
function SiluetaPC({ estado }) {
  const colores = {
    libre: {
      monitor: "bg-slate-200",
      monitorBorder: "border-slate-300",
      base: "bg-slate-300",
      baseBorder: "border-slate-400",
      pantalla: "bg-slate-50",
      indicador: "bg-slate-400"
    },
    asignado: {
      monitor: "bg-emerald-200",
      monitorBorder: "border-emerald-400",
      base: "bg-emerald-400",
      baseBorder: "border-emerald-500",
      pantalla: "bg-emerald-50",
      indicador: "bg-emerald-500"
    },
    danado: {
      monitor: "bg-red-200",
      monitorBorder: "border-red-400",
      base: "bg-red-400",
      baseBorder: "border-red-500",
      pantalla: "bg-red-50",
      indicador: "bg-red-500"
    }
  };

  const estilo = colores[estado];

  return (
    <div className="relative flex flex-col items-center">
      {/* Monitor */}
      <div className="relative">
        <div 
          className={`w-20 h-16 rounded-t-xl border-2 ${estilo.monitorBorder} ${estilo.monitor} flex items-center justify-center p-1.5 shadow-inner`}
        >
          {/* Pantalla */}
          <div className={`w-full h-full rounded-lg ${estilo.pantalla} border border-white/60 shadow-inner`} />
          
          {/* Luz de encendido */}
          <div className="absolute -right-1 top-1/2 -translate-y-1/2">
            <div className={`w-1.5 h-1.5 rounded-full ${estilo.indicador} animate-pulse`} />
          </div>
        </div>
        
        {/* Soporte del monitor */}
        <div className="w-8 h-1.5 bg-slate-400 mx-auto rounded-b-sm" />
      </div>
      
      {/* Base/CPU */}
      <div className={`w-16 h-8 mt-0.5 rounded-b-lg border-2 ${estilo.baseBorder} ${estilo.base} flex items-center justify-center relative`}>
        {/* Detalles de la base - ranuras */}
        <div className="flex gap-1">
          <div className="w-3 h-5 bg-white/30 rounded-sm" />
          <div className="w-1 h-5 bg-white/20 rounded-sm" />
          <div className="w-3 h-5 bg-white/30 rounded-sm" />
        </div>
        {/* Luz de actividad en la base */}
        <div className={`absolute -right-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${estilo.indicador}`} />
      </div>
    </div>
  );
}

export default function VistaAula() {
  const { state, dispatch } = useAula();
  const { salonActivo, directorioHandle, salones, usuario, profesor } = state;
  const salon = salones[salonActivo];

  const [estacionSeleccionada, setEstacionSeleccionada] = useState(null);
  const [fichaInput, setFichaInput] = useState("");
  const [nombresInput, setNombresInput] = useState([""]);
  const [novedadInput, setNovedadInput] = useState("");
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  if (!salon) {
    return (
      <p className="text-center text-gray-500 mt-10">
        No hay un salón activo. Vuelve a la gestión de salones.
      </p>
    );
  }

  // Agrupa las estaciones por fila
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

  async function aplicarEvento(datosEvento) {
    if (guardando) return;

    const evento = crearEvento({
      ...datosEvento,
      profesor: profesor || null,
    });
    const eventosActualizados = [...salon.eventos, evento];

    setGuardando(true);
    try {
      await guardarSalon(directorioHandle, salonActivo, eventosActualizados);
      dispatch({
        type: "AGREGAR_EVENTO",
        payload: { nombreArchivo: salonActivo, evento },
      });
      setError(null);
    } catch (err) {
      setError("No se pudo guardar el cambio: " + err.message);
    } finally {
      setGuardando(false);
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

  const estacionActual = estacionSeleccionada
    ? salon.estaciones.get(estacionSeleccionada.id)
    : null;

  return (
    <div className="max-w-6xl mx-auto mt-8 p-6">
      {/* Header del aula */}
      <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-600">
              Aula activa
            </p>
            <h1 className="text-2xl font-semibold text-slate-800">{salonActivo}</h1>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-3 py-1">
              Usuario: {usuario || "No registrado"}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1">
              Profesor: {profesor || "No registrado"}
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-slate-300" />
            Libre
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-emerald-400" />
            Asignado
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-red-400" />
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
        {/* Grid de estaciones */}
        <div className="flex-[2] min-w-[320px] space-y-4">
          {filasOrdenadas.map((numFila) => (
            <div
              key={numFila}
              className="grid gap-4"
              style={{
                gridTemplateColumns: `repeat(${estacionesPorFila.get(numFila).length}, minmax(0, 1fr))`,
              }}
            >
              {estacionesPorFila.get(numFila).map((estacion) => {
                const seleccionada = estacionSeleccionada?.id === estacion.id;
                
                // Determinar el estado visual
                const estado = estacion.estadoEquipo === "dañado"
                  ? "danado"
                  : estacion.fichaActual
                  ? "asignado"
                  : "libre";

                const coloresPorEstado = {
                  libre: "hover:ring-slate-300",
                  asignado: "hover:ring-emerald-300",
                  danado: "hover:ring-red-300"
                };

                return (
                  <button
                    key={estacion.id}
                    onClick={() => setEstacionSeleccionada(estacion)}
                    className={`group relative p-3 rounded-2xl transition-all duration-200 hover:scale-105 ${
                      seleccionada 
                        ? "ring-4 ring-blue-500 shadow-lg shadow-blue-200" 
                        : `hover:ring-2 ${coloresPorEstado[estado]}`
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      {/* Silueta de PC */}
                      <SiluetaPC estado={estado} />
                      
                      {/* Etiqueta de la estación */}
                      <div className="mt-1 text-center">
                        <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                          F{estacion.fila}-P{estacion.posicion}
                        </span>
                      </div>

                      {/* Información de ficha si está asignada */}
                      {estacion.fichaActual && (
                        <div className="mt-1 w-full px-2 py-1 bg-white/80 rounded-lg border border-slate-200/50">
                          <p className="text-[10px] font-medium text-slate-700 truncate">
                            {estacion.fichaActual}
                          </p>
                          {estacion.estudiantesActuales?.length > 0 && (
                            <p className="text-[8px] text-slate-500 truncate">
                              {estacion.estudiantesActuales.join(", ")}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Badge de estado */}
                      <div className="absolute -top-2 -right-2">
                        <span className={`
                          text-[8px] font-bold uppercase px-2 py-0.5 rounded-full 
                          ${estado === "libre" ? "bg-slate-200 text-slate-600" : ""}
                          ${estado === "asignado" ? "bg-emerald-200 text-emerald-700" : ""}
                          ${estado === "danado" ? "bg-red-200 text-red-700" : ""}
                        `}>
                          {estado === "danado" ? "Dañado" : estado === "asignado" ? "Ocupado" : "Libre"}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Panel de control lateral */}
        <div className="flex-1 min-w-[260px]">
          {!estacionActual ? (
            <div className="p-6 bg-gray-50 rounded-xl text-sm text-gray-500 text-center border-2 border-dashed border-gray-200">
              <p className="text-lg mb-2">🖥️</p>
              <p>Selecciona una estación</p>
              <p className="text-xs mt-1">para ver sus detalles</p>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4 shadow-sm">
              <div className="border-b pb-3">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Estación</p>
                <div className="flex items-center justify-between">
                  <p className="text-lg font-semibold text-gray-800">
                    F{estacionActual.fila}-P{estacionActual.posicion}
                  </p>
                  <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                    estacionActual.estadoEquipo === "dañado" 
                      ? "bg-red-100 text-red-700" 
                      : "bg-emerald-100 text-emerald-700"
                  }`}>
                    {estacionActual.estadoEquipo === "dañado" ? "⚠️ Dañado" : "✅ Operativo"}
                  </span>
                </div>
              </div>

              {estacionActual.ultimaNovedad && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-xs text-yellow-700 font-medium">Última novedad</p>
                  <p className="text-sm text-yellow-800">
                    {estacionActual.ultimaNovedad}
                  </p>
                </div>
              )}

              {estacionActual.estadoEquipo === "dañado" ? (
                <button
                  onClick={handleMarcarReparado}
                  disabled={guardando}
                  className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-60"
                >
                  {guardando ? "Guardando..." : "🔧 Marcar como reparado"}
                </button>
              ) : estacionActual.fichaActual ? (
                <div className="space-y-3">
                  <div className="bg-slate-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500">Ficha asignada</p>
                    <p className="text-base font-semibold text-gray-800">
                      {estacionActual.fichaActual}
                    </p>
                  </div>
                  
                  {estacionActual.estudiantesActuales?.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-500 font-medium">Estudiantes</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {estacionActual.estudiantesActuales.map((nombre) => (
                          <span key={nombre} className="text-xs bg-gray-100 px-2 py-1 rounded-full">
                            {nombre}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <button
                    onClick={handleLiberar}
                    disabled={guardando}
                    className="w-full px-4 py-3 bg-gray-600 text-white rounded-lg text-sm font-medium hover:bg-gray-700 transition-colors disabled:opacity-60"
                  >
                    {guardando ? "Guardando..." : "🗑️ Liberar estación"}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAsignarFicha} className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-500 font-medium mb-1">
                      📋 Número de ficha
                    </label>
                    <input
                      type="text"
                      value={fichaInput}
                      onChange={(e) => setFichaInput(e.target.value)}
                      placeholder="# de ficha"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-500 font-medium mb-1">
                      👥 Estudiantes
                    </label>
                    {nombresInput.map((nombre, index) => (
                      <div key={index} className="flex gap-2 mb-1">
                        <input
                          type="text"
                          value={nombre}
                          onChange={(e) => handleNombreChange(index, e.target.value)}
                          placeholder={`Estudiante ${index + 1}`}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                        />
                        {nombresInput.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleQuitarNombre(index)}
                            className="px-3 text-gray-400 hover:text-red-600 transition-colors"
                            aria-label="Quitar estudiante"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleAgregarNombre}
                      className="text-xs text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                    >
                      + Agregar estudiante
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={guardando}
                    className="w-full px-4 py-3 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-60"
                  >
                    {guardando ? "Guardando..." : "✅ Asignar ficha"}
                  </button>
                </form>
              )}

              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500 border border-slate-100">
                <span className="font-medium">Registro:</span> {usuario || "Usuario"} · 
                <span className="font-medium ml-1">Profesor:</span> {profesor || "Profesor"}
              </div>

              {estacionActual.estadoEquipo !== "dañado" && (
                <form onSubmit={handleReportarNovedad} className="space-y-3 border-t pt-3">
                  <label className="block text-xs text-gray-500 font-medium">
                    🚨 Reportar novedad
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={novedadInput}
                      onChange={(e) => setNovedadInput(e.target.value)}
                      placeholder="Ej. Mouse no responde"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={guardando}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {guardando ? "Guardando..." : "Reportar"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}