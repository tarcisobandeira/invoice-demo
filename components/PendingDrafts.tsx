"use client";

import { useEffect, useState } from "react";
import type { InvoicePayload } from "@/types/invoice";
import { getDrafts, removeDraft, type DraftInvoice } from "@/lib/draftInvoice";
import { saveInvoice } from "@/hooks/saveInvoice";
import { updateInvoice } from "@/hooks/updateInvoice";
import { buildRomaneioData, buildFaturaData } from "@/lib/invoicePdf";
import { getEmpresaConfigSafe } from "@/hooks/getEmpresaConfig";
import { useToast } from "@/context/ToastContext";
import { asset } from "@/lib/basePath";
import { downloadBlob } from "@/lib/openPdf";

// Banner de rascunhos não enviados (salvos localmente quando o backend falhou).
// Ao reenviar com sucesso, persiste, baixa os PDFs e descarta o rascunho.
export function PendingDrafts() {
  const { showToast } = useToast();
  const [drafts, setDrafts] = useState<DraftInvoice[]>([]);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    setDrafts(getDrafts());
  }, []);

  if (drafts.length === 0) return null;

  async function reenviar() {
    setEnviando(true);
    try {
      const [{ pdf }, { RomaneioPDF }, { FaturaPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/romaneio/RomaneioPDF"),
        import("@/components/fatura/FaturaPDF"),
      ]);
      const logoUrl = window.location.origin + asset("/logo_empresa.png");
      const config = await getEmpresaConfigSafe();
      let ok = 0;
      let falha = 0;

      for (const d of drafts) {
        try {
          if (d.tipo === "edicao") {
            await updateInvoice({
              numeroExp: d.numeroExp,
              payload: d.payload,
              versaoTemplate: d.versaoTemplate,
              alteradoEm: d.alteradoEm,
              alteradoPor: d.alteradoPor,
            });
          } else {
            await saveInvoice({
              numeroExp: d.numeroExp,
              payload: d.payload,
              versaoTemplate: d.versaoTemplate,
              alteradoEm: d.alteradoEm,
              alteradoPor: d.alteradoPor,
              criadoPor: d.criadoPor,
            });
          }
          // Persistiu: agora baixa os PDFs (reconstruídos do payload) e descarta.
          const payload = JSON.parse(d.payload) as InvoicePayload;
          const base = "EXP " + d.numeroExp.replace("/", "-");
          const romaneio = await pdf(<RomaneioPDF data={buildRomaneioData(payload, logoUrl, config)} />).toBlob();
          const fatura = await pdf(<FaturaPDF data={buildFaturaData(payload, logoUrl, config)} />).toBlob();
          downloadBlob(romaneio, `Romaneio ${base}.pdf`);
          downloadBlob(fatura, `Fatura ${base}.pdf`);
          removeDraft(d.numeroExp);
          ok++;
        } catch (err) {
          console.error(`Falha ao reenviar o rascunho EXP ${d.numeroExp}:`, err);
          falha++;
        }
      }

      setDrafts(getDrafts());
      if (ok > 0) showToast(`${ok} documento(s) reenviado(s) e baixado(s).`, "sucesso");
      if (falha > 0) showToast(`${falha} documento(s) ainda não enviado(s). Tente mais tarde.`, "erro");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex justify-center">
      <div className="flex w-3/4 items-center justify-between gap-4 rounded border border-amber-400 bg-amber-100 px-4 py-2">
        <span className="text-xs font-semibold text-amber-800">
          {drafts.length} documento(s) não enviado(s) (sem conexão): {drafts.map((d) => d.numeroExp).join(", ")}
        </span>
        <button
          onClick={reenviar}
          disabled={enviando}
          className="shrink-0 whitespace-nowrap rounded bg-amber-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
        >
          {enviando ? "Enviando..." : "Reenviar"}
        </button>
      </div>
    </div>
  );
}
