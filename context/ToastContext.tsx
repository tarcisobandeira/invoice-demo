"use client";
/**
 * Avisos flutuantes (toast) no canto superior direito: showToast(mensagem, tipo).
 * Somem sozinhos após um tempo que depende do tipo (erros ficam mais) e têm botão de fechar.
 */

import { createContext, useCallback, useContext, useRef, useState } from "react";

export type ToastType = "sucesso" | "erro" | "aviso";

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

// Duração (ms) por tipo. Erros ficam mais tempo; todos têm botão de fechar.
const DURACAO: Record<ToastType, number> = {
  sucesso: 4000,
  aviso: 6000,
  erro: 8000,
};

const ESTILO: Record<ToastType, string> = {
  sucesso: "bg-green-600 border-green-700",
  aviso: "bg-amber-500 border-amber-600",
  erro: "bg-red-600 border-red-700",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "sucesso") => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => remove(id), DURACAO[type]);
    },
    [remove]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="fixed top-4 right-4 flex flex-col gap-2 w-80 max-w-full"
        style={{ zIndex: 100 }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="alert"
            className={`flex items-start gap-2 rounded border px-3 py-2 text-xs font-medium text-white shadow-lg ${ESTILO[t.type]}`}
          >
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => remove(t.id)}
              aria-label="Fechar"
              className="text-white/80 hover:text-white leading-none"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de ToastProvider");
  return ctx;
}
