import { textoToNombres } from "./csv";

/**
 * Reconstruye el estado actual de todas las estaciones de un salón
 * a partir de su historial completo de eventos (leído del CSV).
 *
 * Regla: se recorre el historial en orden cronológico y se va
 * actualizando un mapa de estaciones. El último evento de cada
 * tipo relevante "gana".
 *
 * @param {Array<Object>} eventos - eventos ordenados o no (se ordenan aquí)
 * @returns {Object} { estaciones: Map<id, EstacionState>, filas: number, pcsPorFila: number[] }
 */
export function reconstruirEstado(eventos) {
  const ordenados = [...eventos].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
  );

  const estaciones = new Map();

  for (const evento of ordenados) {
    const id = evento.estacion_id;

    switch (evento.tipo_evento) {
      case "layout": {
        // Crea la estación si no existe todavía
        if (!estaciones.has(id)) {
          estaciones.set(id, {
            id,
            fila: evento.fila,
            posicion: evento.posicion,
            fichaActual: null,
            estudiantesActuales: [],
            estadoEquipo: "operativo",
            ultimaNovedad: null,
          });
        }
        break;
      }

      case "asignacion": {
        const estacion = estaciones.get(id);
        if (estacion && estacion.estadoEquipo === "operativo") {
          estacion.fichaActual = evento.ficha;
          estacion.estudiantesActuales = textoToNombres(evento.estudiantes);
        }
        break;
      }

      case "liberacion": {
        const estacion = estaciones.get(id);
        if (estacion) {
          estacion.fichaActual = null;
          estacion.estudiantesActuales = [];
        }
        break;
      }

      case "novedad": {
        const estacion = estaciones.get(id);
        if (estacion) {
          estacion.estadoEquipo = "dañado";
          estacion.ultimaNovedad = evento.descripcion_novedad;
          // Una estación dañada se libera automáticamente:
          // no tiene sentido dejar una ficha asignada a un equipo dañado.
          estacion.fichaActual = null;
          estacion.estudiantesActuales = [];
        }
        break;
      }

      case "reparacion": {
        const estacion = estaciones.get(id);
        if (estacion) {
          estacion.estadoEquipo = "operativo";
          estacion.ultimaNovedad = null;
        }
        break;
      }

      default:
        console.warn("Tipo de evento desconocido:", evento.tipo_evento);
    }
  }

  // Derivar filas y pcsPorFila a partir de los eventos de layout
  const porFila = new Map();
  for (const estacion of estaciones.values()) {
    const count = porFila.get(estacion.fila) || 0;
    porFila.set(estacion.fila, Math.max(count, estacion.posicion));
  }
  const filas = porFila.size;
  const pcsPorFila = [...porFila.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, count]) => count);

  return { estaciones, filas, pcsPorFila };
}

/**
 * Calcula estadísticas simples para el dashboard a partir del historial completo.
 * @param {Array<Object>} eventos
 */
export function calcularEstadisticas(eventos) {
  const usoPorEstacion = new Map();
  const novedadesPorEstacion = new Map();

  for (const evento of eventos) {
    if (evento.tipo_evento === "asignacion") {
      const actual = usoPorEstacion.get(evento.estacion_id) || 0;
      usoPorEstacion.set(evento.estacion_id, actual + 1);
    }
    if (evento.tipo_evento === "novedad") {
      const actual = novedadesPorEstacion.get(evento.estacion_id) || 0;
      novedadesPorEstacion.set(evento.estacion_id, actual + 1);
    }
  }

  return { usoPorEstacion, novedadesPorEstacion };
}