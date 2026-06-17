import Papa from "papaparse";

// Columnas fijas del CSV. El orden aquí define el orden de columnas en el archivo.
export const CSV_COLUMNS = [
  "timestamp",
  "tipo_evento",
  "estacion_id",
  "fila",
  "posicion",
  "ficha",
  "estudiantes",
  "descripcion_novedad",
  "profesor",
];

/**
 * Convierte un array de eventos (objetos JS) a texto CSV.
 * @param {Array<Object>} eventos
 * @returns {string} contenido CSV listo para escribir a disco
 */
export function eventosToCsv(eventos) {
  return Papa.unparse(eventos, {
    columns: CSV_COLUMNS,
    header: true,
  });
}

/**
 * Convierte texto CSV (leído de disco) a un array de eventos normalizados.
 * @param {string} csvText
 * @returns {Array<Object>} eventos con tipos ya normalizados (fila/posicion como número)
 */
export function csvToEventos(csvText) {
  const resultado = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  if (resultado.errors.length > 0) {
    console.warn("Errores al parsear CSV:", resultado.errors);
  }

  return resultado.data.map((fila) => ({
    timestamp: fila.timestamp,
    tipo_evento: fila.tipo_evento,
    estacion_id: fila.estacion_id,
    fila: fila.fila ? Number(fila.fila) : null,
    posicion: fila.posicion ? Number(fila.posicion) : null,
    ficha: fila.ficha || null,
    estudiantes: fila.estudiantes || null,
    descripcion_novedad: fila.descripcion_novedad || null,
    profesor: fila.profesor || null,
  }));
}

/**
 * Crea un nuevo evento con timestamp actual.
 * Helper para no repetir new Date().toISOString() en cada componente.
 */
export function crearEvento({
  tipo_evento,
  estacion_id,
  fila = null,
  posicion = null,
  ficha = null,
  estudiantes = null,
  descripcion_novedad = null,
  profesor = null,
}) {
  return {
    timestamp: new Date().toISOString(),
    tipo_evento,
    estacion_id,
    fila,
    posicion,
    ficha,
    estudiantes,
    descripcion_novedad,
    profesor,
  };
}

/**
 * Convierte un array de nombres a su representación de texto para el CSV.
 * @param {string[]} nombres
 * @returns {string} nombres unidos por punto y coma
 */
export function nombresToTexto(nombres) {
  return nombres
    .map((n) => n.trim())
    .filter(Boolean)
    .join("; ");
}

/**
 * Convierte el texto guardado en el CSV de vuelta a un array de nombres.
 * @param {string|null} texto
 * @returns {string[]}
 */
export function textoToNombres(texto) {
  if (!texto) return [];
  return texto
    .split(";")
    .map((n) => n.trim())
    .filter(Boolean);
}