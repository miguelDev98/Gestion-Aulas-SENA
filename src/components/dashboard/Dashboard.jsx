import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useAula } from "../../context/AulaContext";
import { calcularEstadisticas } from "../../lib/estado";

export default function Dashboard() {
  const { state } = useAula();
  const salon = state.salones[state.salonActivo];

  // useMemo evita recalcular las estadísticas en cada render; solo se
  // recalculan cuando cambia la lista de eventos del salón activo.
  const { datosUso, datosNovedades, totales } = useMemo(() => {
    if (!salon) {
      return { datosUso: [], datosNovedades: [], totales: null };
    }

    const { usoPorEstacion, novedadesPorEstacion } = calcularEstadisticas(
      salon.eventos
    );

    // Ordenamos las estaciones por fila/posición para que el eje X del
    // gráfico siga el mismo orden físico que el grid del aula.
    const estacionesOrdenadas = [...salon.estaciones.values()].sort(
      (a, b) => a.fila - b.fila || a.posicion - b.posicion
    );

    const datosUso = estacionesOrdenadas.map((est) => ({
      nombre: `F${est.fila}-P${est.posicion}`,
      asignaciones: usoPorEstacion.get(est.id) || 0,
    }));

    const datosNovedades = estacionesOrdenadas.map((est) => ({
      nombre: `F${est.fila}-P${est.posicion}`,
      novedades: novedadesPorEstacion.get(est.id) || 0,
    }));

    const totalAsignaciones = [...usoPorEstacion.values()].reduce(
      (a, b) => a + b,
      0
    );
    const totalNovedades = [...novedadesPorEstacion.values()].reduce(
      (a, b) => a + b,
      0
    );
    const danadasAhora = estacionesOrdenadas.filter(
      (e) => e.estadoEquipo === "dañado"
    ).length;

    return {
      datosUso,
      datosNovedades,
      totales: {
        estaciones: estacionesOrdenadas.length,
        totalAsignaciones,
        totalNovedades,
        danadasAhora,
      },
    };
  }, [salon]);

  if (!salon) {
    return (
      <p className="text-center text-gray-500 mt-10">
        No hay un salón activo.
      </p>
    );
  }

  return (
    <div className="max-w-4xl mx-auto mt-8 p-6 space-y-8">
      <h1 className="text-xl font-semibold text-gray-800">
        Dashboard — {state.salonActivo}
      </h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <TarjetaMetrica label="Estaciones" valor={totales.estaciones} />
        <TarjetaMetrica
          label="Asignaciones totales"
          valor={totales.totalAsignaciones}
        />
        <TarjetaMetrica
          label="Novedades totales"
          valor={totales.totalNovedades}
        />
        <TarjetaMetrica
          label="Dañadas ahora"
          valor={totales.danadasAhora}
          alerta={totales.danadasAhora > 0}
        />
      </div>

      <div>
        <h2 className="text-sm font-medium text-gray-700 mb-2">
          Asignaciones por estación
        </h2>
        <div className="h-56 bg-white rounded-lg border border-gray-200 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datosUso}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="nombre" fontSize={11} />
              <YAxis fontSize={11} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="asignaciones" fill="#378ADD" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div>
        <h2 className="text-sm font-medium text-gray-700 mb-2">
          Novedades por estación
        </h2>
        <div className="h-48 bg-white rounded-lg border border-gray-200 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datosNovedades}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="nombre" fontSize={11} />
              <YAxis fontSize={11} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="novedades" fill="#D85A30" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function TarjetaMetrica({ label, valor, alerta = false }) {
  return (
    <div
      className={`rounded-lg p-4 ${
        alerta ? "bg-red-50" : "bg-gray-100"
      }`}
    >
      <p className="text-xs text-gray-500">{label}</p>
      <p
        className={`text-2xl font-medium ${
          alerta ? "text-red-700" : "text-gray-800"
        }`}
      >
        {valor}
      </p>
    </div>
  );
}
