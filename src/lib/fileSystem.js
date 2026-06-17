import { csvToEventos, eventosToCsv } from "./csv";

/**
 * Verifica si el navegador soporta la File System Access API.
 * Llamar esto al iniciar la app para mostrar un aviso si no es compatible
 * (por ahora: Chrome y Edge sí, Firefox y Safari no).
 */
export function soportaFileSystemAccess() {
  return "showDirectoryPicker" in window;
}

/**
 * Abre el selector de carpeta del sistema operativo.
 * El usuario elige (o crea) la carpeta donde vivirán todos los CSV de salones.
 * @returns {Promise<FileSystemDirectoryHandle>}
 */
export async function elegirDirectorio() {
  const handle = await window.showDirectoryPicker({
    mode: "readwrite",
  });
  return handle;
}

/**
 * Lista los archivos .csv dentro del directorio elegido.
 * Cada archivo .csv representa un salón.
 * @param {FileSystemDirectoryHandle} directorioHandle
 * @returns {Promise<string[]>} nombres de archivo, ej. ["salon-301.csv"]
 */
export async function listarSalones(directorioHandle) {
  const nombres = [];
  for await (const [nombre, handle] of directorioHandle.entries()) {
    if (handle.kind === "file" && nombre.endsWith(".csv")) {
      nombres.push(nombre);
    }
  }
  return nombres;
}

/**
 * Lee y parsea un CSV de salón existente.
 * @param {FileSystemDirectoryHandle} directorioHandle
 * @param {string} nombreArchivo - ej. "salon-301.csv"
 * @returns {Promise<Array<Object>>} eventos parseados
 */
export async function leerSalon(directorioHandle, nombreArchivo) {
  const fileHandle = await directorioHandle.getFileHandle(nombreArchivo);
  const file = await fileHandle.getFile();
  const texto = await file.text();
  return csvToEventos(texto);
}

/**
 * Crea un nuevo archivo CSV para un salón (vacío, solo con headers,
 * ya que el primer evento "layout" se agrega justo después desde el componente).
 * @param {FileSystemDirectoryHandle} directorioHandle
 * @param {string} nombreArchivo
 */
export async function crearArchivoSalon(directorioHandle, nombreArchivo) {
  const fileHandle = await directorioHandle.getFileHandle(nombreArchivo, {
    create: true,
  });
  const writable = await fileHandle.createWritable();
  await writable.write(eventosToCsv([]));
  await writable.close();
  return fileHandle;
}

/**
 * Sobrescribe el CSV completo de un salón con la lista actualizada de eventos.
 * Se usa cada vez que se agrega un evento nuevo (asignación, novedad, etc.)
 * para mantener sincronizado el archivo en disco con el estado en memoria.
 *
 * Nota: sobrescribir el archivo completo es más simple y seguro que hacer
 * "append" parcial, y con el volumen de datos de un salón de clase
 * (cientos o miles de filas) el costo de rendimiento es insignificante.
 *
 * @param {FileSystemDirectoryHandle} directorioHandle
 * @param {string} nombreArchivo
 * @param {Array<Object>} eventos - lista completa actualizada
 */
export async function guardarSalon(directorioHandle, nombreArchivo, eventos) {
  const fileHandle = await directorioHandle.getFileHandle(nombreArchivo, {
    create: true,
  });
  const writable = await fileHandle.createWritable();
  await writable.write(eventosToCsv(eventos));
  await writable.close();
}