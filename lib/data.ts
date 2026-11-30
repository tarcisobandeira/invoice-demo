/**
 * Formata datas ISO do backend ("YYYY-MM-DD", "...THH:mm:ss" ou "... HH:mm:ss.SSS") em pt-BR.
 * Trabalha só com o texto, sem passar por Date, para não sofrer deslocamento de fuso.
 */

// "2026-11-10T16:14:44" -> "10/11/2026" (ou "10/11/2026 16:14" com comHora).
// Devolve o texto original quando não reconhece o formato.
export function dataBr(iso: string, comHora = false): string {
  const [datePart, timePart] = (iso || "").split(/[T ]/);
  const [y, m, d] = (datePart ?? "").split("-");
  if (!d || !m || !y) return iso;
  const data = `${d}/${m}/${y}`;
  if (comHora && timePart) {
    const [hh, mm] = timePart.split(":");
    if (hh && mm) return `${data} ${hh}:${mm}`;
  }
  return data;
}
