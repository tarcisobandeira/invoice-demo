// Renderiza um PDF (via makeBlob) e o abre numa nova aba para visualização —
// o usuário baixa se quiser. A aba é aberta de forma síncrona (dentro do gesto
// do clique) para não ser bloqueada por popup blocker; só depois aponta para o
// blob renderizado.
export async function openPdfInTab(makeBlob: () => Promise<Blob>): Promise<void> {
  const win = window.open("", "_blank");
  try {
    const blob = await makeBlob();
    const url = URL.createObjectURL(blob);
    if (win) win.location.href = url;
    else window.open(url, "_blank");
    // A aba precisa do URL enquanto carrega; revoga depois de um tempo.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    win?.close();
    throw err;
  }
}

// Baixa um blob como arquivo (dispara o download pelo navegador).
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
