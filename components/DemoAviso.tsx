"use client";
/**
 * Aviso do modo demo: aparece por ~4 s no canto inferior direito sempre que uma
 * tela tenta gravar algo (o apiFetch dispara "demo:escrita" e não grava nada).
 * Fora do modo demo não renderiza nada.
 */

import { useEffect, useState } from "react";
import { EVENTO_ESCRITA_DEMO, IS_DEMO } from "@/lib/mock";

const DURACAO_MS = 4000;

export function DemoAviso() {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (!IS_DEMO) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const mostrar = () => {
      setVisivel(true);
      clearTimeout(timer);
      timer = setTimeout(() => setVisivel(false), DURACAO_MS);
    };
    window.addEventListener(EVENTO_ESCRITA_DEMO, mostrar);
    return () => {
      window.removeEventListener(EVENTO_ESCRITA_DEMO, mostrar);
      clearTimeout(timer);
    };
  }, []);

  if (!visivel) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 flex w-80 max-w-full items-start gap-2 rounded border border-amber-600 bg-amber-500 px-3 py-2 text-xs font-medium text-white shadow-lg"
      style={{ zIndex: 100 }}
    >
      <span className="flex-1">
        <strong>Modo demo</strong> — As alterações não são salvas.
      </span>
      <button
        onClick={() => setVisivel(false)}
        aria-label="Fechar"
        title="Fechar"
        className="leading-none text-white/80 hover:text-white"
      >
        ✕
      </button>
    </div>
  );
}
