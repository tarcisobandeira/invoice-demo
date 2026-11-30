"use client";
/**
 * Histórico de invoices (/invoices), mais novos primeiro: ver Romaneio/Fatura, editar, exportar Excel e
 * marcar o status de conferência (Aprovado / Errado / Refazer).
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Invoice, InvoicePayload } from "@/types/invoice";
import { useSelectedSolfats } from "@/context/SelectedSolfatsContext";
import { useToast } from "@/context/ToastContext";
import { getInvoiceList } from "@/hooks/getInvoiceList";
import { getInvoiceByExp } from "@/hooks/getInvoiceByExp";
import { updateInvoiceStatus } from "@/hooks/updateInvoiceStatus";
import { buildRomaneioData, buildFaturaData } from "@/lib/invoicePdf";
import { getEmpresaConfigSafe } from "@/hooks/getEmpresaConfig";
import { openPdfInTab } from "@/lib/openPdf";
import { baixarItensXlsx } from "@/lib/itensXlsx";
import { asset } from "@/lib/basePath";
import { dataBr } from "@/lib/data";

// Opções de status: valor no banco, rótulo, cor do badge e cor da linha.
// "" = sem status.
const STATUS_OPCOES: { value: string; label: string; classe: string; linha: string }[] = [
  { value: "", label: "Sem status", classe: "bg-gray-100 text-gray-500 border-gray-300", linha: "hover:bg-gray-100" },
  { value: "APROVADO", label: "Aprovado", classe: "bg-green-100 text-green-700 border-green-400", linha: "bg-green-50 hover:bg-green-100" },
  { value: "ERRADO", label: "Errado", classe: "bg-red-100 text-red-700 border-red-400", linha: "bg-red-50 hover:bg-red-100" },
  { value: "REFAZER", label: "Refazer", classe: "bg-amber-100 text-amber-700 border-amber-400", linha: "bg-amber-50 hover:bg-amber-100" },
];

function classeStatus(status: string | null): string {
  return (STATUS_OPCOES.find((o) => o.value === (status ?? ""))?.classe) ?? STATUS_OPCOES[0].classe;
}

function classeLinha(status: string | null): string {
  return (STATUS_OPCOES.find((o) => o.value === (status ?? ""))?.linha) ?? STATUS_OPCOES[0].linha;
}

function formatDate(iso: string): string {
  return iso ? dataBr(iso, true) : "—";
}

type Tipo = "romaneio" | "fatura";

export default function InvoicesPage() {
  const router = useRouter();
  const { setEditPayload } = useSelectedSolfats();
  const { showToast } = useToast();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Ação em andamento (ex.: "040/2026:fatura") e erro de geração.
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState<number | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getInvoiceList()
      .then((data) => setInvoices([...data].sort((a, b) => b.id - a.id)))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Erro ao carregar os invoices.")
      )
      .finally(() => setLoading(false));
  }, []);

  async function ver(numeroExp: string, tipo: Tipo) {
    setBusy(`${numeroExp}:${tipo}`);
    setActionError(null);
    try {
      await openPdfInTab(async () => {
        const inv = await getInvoiceByExp(numeroExp);
        const payload = JSON.parse(inv.payload) as InvoicePayload;
        const config = await getEmpresaConfigSafe();
        const logoUrl = window.location.origin + asset("/logo_empresa.png");
        const { pdf } = await import("@react-pdf/renderer");
        if (tipo === "romaneio") {
          const { RomaneioPDF } = await import("@/components/romaneio/RomaneioPDF");
          return pdf(<RomaneioPDF data={buildRomaneioData(payload, logoUrl, config)} />).toBlob();
        }
        const { FaturaPDF } = await import("@/components/fatura/FaturaPDF");
        return pdf(<FaturaPDF data={buildFaturaData(payload, logoUrl, config)} />).toBlob();
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Erro ao gerar o PDF.");
    } finally {
      setBusy(null);
    }
  }

  // Abre o invoice em modo de edição: carrega o snapshot e vai para a /lista.
  async function editar(numeroExp: string) {
    setBusy(`${numeroExp}:editar`);
    setActionError(null);
    try {
      const inv = await getInvoiceByExp(numeroExp);
      const payload = JSON.parse(inv.payload) as InvoicePayload;
      setEditPayload(payload);
      // #6 — snapshot antigo (sem os campos de exibição enriquecidos) abre com
      // colunas em branco na edição; avisa antes.
      if (payload.linhas.length > 0 && payload.linhas[0].numOrdem === undefined) {
        showToast(
          "Este invoice foi gerado antes da atualização; algumas colunas podem abrir em branco.",
          "aviso"
        );
      }
      router.push("/lista");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Erro ao abrir o invoice para edição.");
      setBusy(null);
    }
  }

  // Gera e baixa o Excel com os itens do invoice (a partir do snapshot).
  async function exportarExcel(numeroExp: string) {
    setBusy(`${numeroExp}:excel`);
    setActionError(null);
    try {
      const inv = await getInvoiceByExp(numeroExp);
      const payload = JSON.parse(inv.payload) as InvoicePayload;
      await baixarItensXlsx(payload);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Erro ao gerar o Excel.");
    } finally {
      setBusy(null);
    }
  }

  // Altera o status com atualização otimista; reverte se o backend recusar.
  async function mudarStatus(id: number, novo: string) {
    const anterior = invoices.find((i) => i.id === id)?.status ?? null;
    const valor = novo || null;
    setStatusBusy(id);
    setActionError(null);
    setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: valor } : i)));
    try {
      await updateInvoiceStatus(id, valor);
      showToast("Status atualizado.", "sucesso"); // #5
    } catch (err) {
      setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: anterior } : i)));
      setActionError(err instanceof Error ? err.message : "Erro ao atualizar o status.");
    } finally {
      setStatusBusy(null);
    }
  }

  const thBase = "border border-gray-300 px-3 py-2 text-center font-semibold whitespace-nowrap";
  const tdBase = "border border-gray-200 px-3 py-2 text-center whitespace-nowrap";

  return (
    <div className="flex flex-col min-h-screen gap-4 bg-gray-200 p-6">
      {/* Barra superior (mesmo padrão da tela inicial / tabela) */}
      <div className="flex justify-center">
        <div className="flex items-center gap-4 w-3/4 p-4 bg-gray-300 rounded shadow">
          <button
            onClick={() => router.push("/")}
            className="rounded bg-blue-500 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-blue-600 active:bg-blue-700"
          >
            ←
          </button>
          <h1 className="text-sm font-semibold text-gray-700">Invoices Gerados</h1>
        </div>
      </div>

      {actionError && <p className="text-center text-sm text-red-600">{actionError}</p>}

      <div className="flex justify-center">
        {loading ? (
          <p className="text-sm text-gray-500 animate-pulse">Carregando invoices...</p>
        ) : error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : invoices.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum invoice gerado ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse bg-white text-xs">
              <thead>
                <tr className="bg-gray-400 text-gray-800">
                  <th className={thBase}>Nº EXP</th>
                  <th className={thBase}>Criado em</th>
                  <th className={thBase}>Criado por</th>
                  <th className={thBase}>Alterado em</th>
                  <th className={thBase}>Alterado por</th>
                  <th className={thBase}>Status</th>
                  <th className={thBase}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className={classeLinha(inv.status)}>
                    <td className={`${tdBase} font-semibold`}>{inv.numeroExp}</td>
                    <td className={tdBase}>{formatDate(inv.criadoEm)}</td>
                    <td className={tdBase}>{inv.criadoPor ?? "—"}</td>
                    <td className={tdBase}>{formatDate(inv.alteradoEm)}</td>
                    <td className={tdBase}>{inv.alteradoPor ?? "—"}</td>
                    <td className={tdBase}>
                      <select
                        value={inv.status ?? ""}
                        onChange={(e) => mudarStatus(inv.id, e.target.value)}
                        disabled={statusBusy === inv.id}
                        className={`rounded border px-2 py-1 text-xs font-semibold focus:outline-none disabled:opacity-50 ${classeStatus(inv.status)}`}
                      >
                        {STATUS_OPCOES.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className={tdBase}>
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => ver(inv.numeroExp, "romaneio")}
                          disabled={busy !== null}
                          className="shrink-0 whitespace-nowrap rounded bg-teal-500 px-3 py-1 font-semibold text-white hover:bg-teal-600 disabled:opacity-50"
                        >
                          {busy === `${inv.numeroExp}:romaneio` ? "..." : "Romaneio"}
                        </button>
                        <button
                          onClick={() => ver(inv.numeroExp, "fatura")}
                          disabled={busy !== null}
                          className="shrink-0 whitespace-nowrap rounded bg-blue-500 px-3 py-1 font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
                        >
                          {busy === `${inv.numeroExp}:fatura` ? "..." : "Fatura"}
                        </button>
                        <button
                          onClick={() => editar(inv.numeroExp)}
                          disabled={busy !== null}
                          className="shrink-0 whitespace-nowrap rounded bg-amber-500 px-3 py-1 font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                        >
                          {busy === `${inv.numeroExp}:editar` ? "..." : "Editar"}
                        </button>
                        <button
                          onClick={() => exportarExcel(inv.numeroExp)}
                          disabled={busy !== null}
                          className="shrink-0 whitespace-nowrap rounded bg-green-600 px-3 py-1 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          {busy === `${inv.numeroExp}:excel` ? "..." : "Excel"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
