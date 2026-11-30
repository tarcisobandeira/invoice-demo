"use client";
/**
 * Barra do topo da /lista: voltar (ou Cancelar, na edição), contador de packings e "Gerar Arquivos".
 */

interface ListaHeaderProps {
  count: number;
  onBack: () => void;
  onGerarRomaneio: () => void;
  gerarDisabled?: boolean;
  gerarDisabledReason?: string;
  // Modo edição: o "voltar" vira "Cancelar" (descarta e sai).
  cancelar?: boolean;
}

export function ListaHeader({
  count,
  onBack,
  onGerarRomaneio,
  gerarDisabled = false,
  gerarDisabledReason,
  cancelar = false,
}: ListaHeaderProps) {
  return (
    <div className="flex justify-center">
      <div className="flex items-center gap-4 w-3/4 p-4 bg-gray-300 rounded shadow">
        <button
          onClick={onBack}
          className={
            cancelar
              ? "shrink-0 whitespace-nowrap rounded bg-red-500 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-red-600 active:bg-red-700"
              : "shrink-0 whitespace-nowrap rounded bg-blue-500 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-blue-600 active:bg-blue-700"
          }
        >
          {cancelar ? "Cancelar" : "←"}
        </button>
        <h1 className="text-sm font-semibold text-gray-700">
          Packings: {count}
        </h1>
        <div className="flex-1" />
        <button
          onClick={onGerarRomaneio}
          disabled={gerarDisabled}
          title={gerarDisabled ? gerarDisabledReason : undefined}
          className="shrink-0 whitespace-nowrap rounded bg-green-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-green-700 active:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-green-600"
        >
          Gerar Arquivos
        </button>
      </div>
    </div>
  );
}
