"use client";
/**
 * Tela /lista: edita os solfats selecionados (USD, ordem do cliente, paletes, data do documento) e gera
 * Romaneio + Fatura. Salva no backend antes de baixar os PDFs; se falhar, guarda rascunho local.
 * Também abre um invoice existente em modo edição (snapshot vindo de /invoices).
 */

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSelectedSolfats } from "@/context/SelectedSolfatsContext";
import { useToast } from "@/context/ToastContext";
import { ListaHeader } from "@/components/lista/ListaHeader";
import { ListaTable, groupConsecutive } from "@/components/lista/ListaTable";
import { InfoModal, type ModalFormData } from "@/components/InfoModal";
import { selectionFromPayload, paletsFromPayload } from "@/lib/editInvoice";
import { saveDraft, removeDraft } from "@/lib/draftInvoice";
import { downloadBlob } from "@/lib/openPdf";
import { saveInvoice } from "@/hooks/saveInvoice";
import { updateInvoice } from "@/hooks/updateInvoice";
import { getUsuarioLogado } from "@/lib/session";
import { getEmpresaConfigSafe } from "@/hooks/getEmpresaConfig";
import { getSolfatsUsadosSafe, type SolfatsUsados } from "@/hooks/getSolfatsUsados";
import { asset } from "@/lib/basePath";
import { SplitM2Modal } from "@/components/lista/SplitM2Modal";
import { buildRomaneioData, buildFaturaData, parseNum } from "@/lib/invoicePdf";
import { DEFAULT_EMPRESA_CONFIG, type EmpresaConfig } from "@/types/empresaConfig";
import { VERSAO_TEMPLATE, type InvoicePayload } from "@/types/invoice";

type Palet = { id: string; rowIds: number[] };

// Data local "YYYY-MM-DD" (toISOString usaria UTC e viraria o dia após as 21h no Brasil).
function hojeLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function ListaPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    selectedSolfats, removeSolfat, updateSolfatFields, bulkUpdateSolfatFields, clearAll,
    editPayload, setEditPayload, replaceSelection,
  } = useSelectedSolfats();

  // Modo edição: captura o snapshot no mount. O flag do context é limpo logo em
  // seguida (no efeito), então uma visita normal posterior à /lista não herda o
  // modo edição. Estado local é estável e imune ao double-mount do Strict Mode.
  const [editSnapshot] = useState<InvoicePayload | null>(() => editPayload);
  const editando = editSnapshot !== null;

  // "pronto" segura a sincronização de paletes até a seleção estar hidratada.
  // No fluxo normal já começa pronto; em edição só libera após remontar as linhas
  // (senão o efeito de sync rodaria com a seleção vazia e apagaria o agrupamento).
  const [pronto, setPronto] = useState(() => editPayload === null);

  // Campo de data para retroajuste (padrão = hoje)
  const [dataGerada, setDataGerada] = useState(hojeLocal);

  useEffect(() => {
    if (editSnapshot) {
      replaceSelection(selectionFromPayload(editSnapshot)); // remonta as linhas
      setEditPayload(null); // consome o flag do context
      setPronto(true);
      // Se editando, usa a data do snapshot
      const dataSnap = (editSnapshot.geradoEm || '').split('T')[0];
      setDataGerada(dataSnap || hojeLocal());
    }
    // Só no mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ordem fixa: numOrdem ASC (numérica, "9999" antes de "45016") → nPacking ASC
  const sortedSolfats = useMemo(
    () =>
      [...selectedSolfats].sort(
        (a, b) =>
          a.numOrdem.localeCompare(b.numOrdem, undefined, { numeric: true }) ||
          a.nPacking - b.nPacking
      ),
    [selectedSolfats]
  );

  const groups = groupConsecutive(sortedSolfats);

  // Cascata: IDs a partir da linha clicada (inclusive), na ordem de exibição.
  // Itens derivados de split (id < 0) só atualizam a si próprios; também são
  // excluídos da cascata de itens originais para preservar o USD diferente.
  function cascadeIds(fromId: number): number[] {
    if (fromId < 0) return [fromId];
    const idx = sortedSolfats.findIndex((s) => s.id === fromId);
    if (idx === -1) return [fromId];
    return sortedSolfats.slice(idx).filter((s) => s.id > 0).map((s) => s.id);
  }

  // ── Divisão de item por M² ──────────────────────────────────────────────────

  const [splitModalSolfatId, setSplitModalSolfatId] = useState<number | null>(null);
  const splitSolfat =
    splitModalSolfatId !== null
      ? (selectedSolfats.find((s) => s.id === splitModalSolfatId) ?? null)
      : null;

  function splitSolfatByM2(solfatId: number, m2Destacar: number, usdNovo: string) {
    const idx = selectedSolfats.findIndex((s) => s.id === solfatId);
    if (idx === -1) return;
    const solfat = selectedSolfats[idx];
    if (m2Destacar <= 0 || m2Destacar >= solfat.m2) return;

    const ratio = m2Destacar / solfat.m2;
    const novoId = -Date.now();

    const qPalletsNovo = Math.round(solfat.qPallets * ratio);
    const qtdBobinaNew = Math.round(solfat.qtdBobina * ratio);

    const novoSolfat = {
      ...solfat,
      id: novoId,
      _splitDe: solfatId,
      m2: m2Destacar,
      pLiquido: parseFloat((solfat.pLiquido * ratio).toFixed(4)),
      pBruto: parseFloat((solfat.pBruto * ratio).toFixed(4)),
      qPallets: qPalletsNovo,
      qtdBobina: qtdBobinaNew,
      usd: usdNovo,
    };

    const solfatAtualizado = {
      ...solfat,
      m2: parseFloat((solfat.m2 - m2Destacar).toFixed(4)),
      pLiquido: parseFloat((solfat.pLiquido * (1 - ratio)).toFixed(4)),
      pBruto: parseFloat((solfat.pBruto * (1 - ratio)).toFixed(4)),
      qPallets: solfat.qPallets - qPalletsNovo,
      qtdBobina: solfat.qtdBobina - qtdBobinaNew,
    };

    const novaLista = [...selectedSolfats];
    novaLista[idx] = solfatAtualizado;
    novaLista.splice(idx + 1, 0, novoSolfat);
    replaceSelection(novaLista);
    setSplitModalSolfatId(null);
  }

  // ── Agrupamento de paletes (HTML5 drag) ────────────────────────────────────

  const [palets, setPalets] = useState<Palet[]>(() =>
    editSnapshot
      ? paletsFromPayload(editSnapshot) // restaura o agrupamento salvo
      : selectedSolfats.map((s) => ({ id: `P${s.id}`, rowIds: [s.id] }))
  );
  const [mergeDraggingId, setMergeDraggingId] = useState<number | null>(null);
  const [mergeHoverId, setMergeHoverId] = useState<number | null>(null);

  // Sincroniza paletes quando solfats são adicionados ou removidos.
  // Enquanto "pronto" for false (hidratação da edição em curso), não mexe — senão
  // apagaria o agrupamento restaurado ao ver a seleção ainda vazia.
  useEffect(() => {
    if (!pronto) return;
    setPalets((prev) => {
      const currentIds = new Set(selectedSolfats.map((s) => s.id));
      const cleaned = prev
        .map((p) => ({ ...p, rowIds: p.rowIds.filter((id) => currentIds.has(id)) }))
        .filter((p) => p.rowIds.length > 0);
      const existing = new Set(cleaned.flatMap((p) => p.rowIds));
      const newPalets = selectedSolfats
        .filter((s) => !existing.has(s.id))
        .map((s) => ({ id: `P${s.id}`, rowIds: [s.id] }));
      return [...cleaned, ...newPalets];
    });
  }, [selectedSolfats, pronto]);

  function mergePalets(fromRowId: number, toRowId: number) {
    if (fromRowId === toRowId) return;
    setPalets((prev) => {
      const fromPalet = prev.find((p) => p.rowIds.includes(fromRowId));
      const toPalet = prev.find((p) => p.rowIds.includes(toRowId));
      if (!fromPalet || !toPalet || fromPalet.id === toPalet.id) return prev;
      return prev
        .map((p) => {
          if (p.id === fromPalet.id) return { ...p, rowIds: p.rowIds.filter((id) => id !== fromRowId) };
          if (p.id === toPalet.id) return { ...p, rowIds: [...p.rowIds, fromRowId] };
          return p;
        })
        .filter((p) => p.rowIds.length > 0);
    });
  }

  function splitFromPalet(rowId: number) {
    setPalets((prev) => {
      const idx = prev.findIndex((p) => p.rowIds.includes(rowId));
      if (idx === -1 || prev[idx].rowIds.length <= 1) return prev;
      const updated = prev.map((p) =>
        p.id === prev[idx].id ? { ...p, rowIds: p.rowIds.filter((id) => id !== rowId) } : p
      );
      updated.splice(idx + 1, 0, { id: `solo-${rowId}-${Date.now()}`, rowIds: [rowId] });
      return updated;
    });
  }

  const paletPorRow = useMemo(() => {
    const m = new Map<number, Palet>();
    for (const p of palets) for (const id of p.rowIds) m.set(id, p);
    return m;
  }, [palets]);

  // Atribui label e cor na ordem de exibição (sortedSolfats), evitando que
  // a posição do palete no array interno vaze como número visível.
  const rowPaletData: Record<number, { colorIndex: number; label: string }> = {};
  const paletDisplayMap: Record<string, number> = {}; // paletId → índice de exibição (0-based)
  let displayIdx = 0;

  for (const solfat of sortedSolfats) {
    const palet = paletPorRow.get(solfat.id);
    if (!palet || palet.rowIds.length <= 1) {
      rowPaletData[solfat.id] = { colorIndex: -1, label: "" };
    } else {
      if (paletDisplayMap[palet.id] === undefined) {
        paletDisplayMap[palet.id] = displayIdx++;
      }
      const idx = paletDisplayMap[palet.id];
      rowPaletData[solfat.id] = {
        colorIndex: idx % 2,
        label: String(idx + 1), // 1, 2, 3… na ordem da tabela
      };
    }
  }

  // Ao remover uma linha dividida, devolve os valores proporcionais à origem.
  function handleRemoveSolfat(id: number) {
    const item = selectedSolfats.find((s) => s.id === id);
    if (item?._splitDe != null) {
      const novaLista = selectedSolfats
        .filter((s) => s.id !== id)
        .map((s) =>
          s.id === item._splitDe
            ? {
                ...s,
                m2: parseFloat((s.m2 + item.m2).toFixed(4)),
                pLiquido: parseFloat((s.pLiquido + item.pLiquido).toFixed(4)),
                pBruto: parseFloat((s.pBruto + item.pBruto).toFixed(4)),
                qPallets: s.qPallets + item.qPallets,
                qtdBobina: s.qtdBobina + item.qtdBobina,
              }
            : s
        );
      replaceSelection(novaLista);
      return;
    }
    removeSolfat(id);
  }

  // ── Totais ─────────────────────────────────────────────────────────────────

  const totalM2 = selectedSolfats.reduce((s, r) => s + (r.m2 ?? 0), 0);
  const totalPallets = selectedSolfats.reduce((s, r) => s + (r.qPallets ?? 0), 0);
  const totalPLiquido = selectedSolfats.reduce((s, r) => s + (r.pLiquido ?? 0), 0);
  const totalPBruto = selectedSolfats.reduce((s, r) => s + (r.pBruto ?? 0), 0);
  const totalBobina = selectedSolfats.reduce((s, r) => s + (r.qtdBobina ?? 0), 0);

  // Campo manual obrigatório por linha (USD)
  const camposPendentes = selectedSolfats.some(
    (s) => !(s.usd ?? "").trim()
  );

  // ── Modal + geração de PDF ──────────────────────────────────────────────────

  const [showModal, setShowModal] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Config da empresa (exportador, embarque, banco, incoterms). Carrega uma vez; se
  // o backend falhar, usa o default (valores que eram fixos). Usada no modal e na
  // geração dos PDFs.
  const [config, setConfig] = useState<EmpresaConfig>(DEFAULT_EMPRESA_CONFIG);
  useEffect(() => {
    getEmpresaConfigSafe().then(setConfig);
  }, []);

  // Solfats selecionados que já constam em outros EXP (aviso; não trava).
  const [usados, setUsados] = useState<SolfatsUsados>({});
  useEffect(() => {
    const ids = selectedSolfats.map((s) => s.id);
    if (ids.length === 0) {
      setUsados({});
      return;
    }
    let ativo = true;
    getSolfatsUsadosSafe(ids).then((m) => {
      if (ativo) setUsados(m);
    });
    return () => {
      ativo = false;
    };
  }, [selectedSolfats]);

  // Pré-preenche o campo manual "USD" com o precoUnitario sugerido pelo backend.
  // Só age quando o campo nunca foi tocado (usd === undefined); depois disso o
  // valor é do usuário — inclusive quando ele apaga (vira "") — e não é mexido.
  useEffect(() => {
    const pendentes = selectedSolfats.filter(
      (s) => s.usd === undefined && s.precoUnitario != null
    );
    if (pendentes.length === 0) return;
    for (const s of pendentes) {
      updateSolfatFields(s.id, {
        usd: s.precoUnitario!.toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 4,
        }),
      });
    }
  }, [selectedSolfats, updateSolfatFields]);

  // Itens selecionados que já constam em OUTROS EXP (na edição, ignora o próprio).
  const expAtual = editando ? editSnapshot?.numeroExp : null;
  const reusados = selectedSolfats
    .map((s) => ({ s, exps: (usados[s.id] ?? []).filter((e) => e !== expAtual) }))
    .filter((x) => x.exps.length > 0);

  async function gerarArquivos(formData: ModalFormData) {
    // #8 — confirma antes de sobrescrever um documento existente.
    if (
      editando &&
      !window.confirm(`Isto vai substituir o documento EXP ${formData.expNumero}. Continuar?`)
    ) {
      return;
    }
    setGenerating(true);
    try {
      const [{ pdf }, { RomaneioPDF }, { FaturaPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/romaneio/RomaneioPDF"),
        import("@/components/fatura/FaturaPDF"),
      ]);

      // Constrói o payload no mesmo formato que será salvo (reutiliza a lógica de
      // paletes do banco de dados). Depois usa buildRomaneioData e buildFaturaData
      // para garantir consistência com o fluxo de visualização pelo histórico.
      const pad = (n: number) => String(n).padStart(2, "0");
      const now = new Date();
      // Usa a data selecionada no campo + hora atual
      const [year, month, day] = dataGerada.split('-').map(Number);
      const geradoEm = `${year}-${pad(month)}-${pad(day)}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

      const linhas = sortedSolfats.map((s) => {
        return {
          solfatId: s.id,
          paleteId: paletPorRow.get(s.id)?.id ?? `solo-${s.id}`,
          nPacking: s.nPacking,
          numOrdem: s.numOrdem,
          codItem: s.codItem,
          numPedido: s.numPedido,
          descricao: s.descricao,
          qtdBobina: s.qtdBobina,
          qPallets: s.qPallets,
          pLiquido: s.pLiquido,
          pBruto: s.pBruto,
          m2: s.m2 ?? 0,
          m3: s.m3 ?? 0.78,
          unidadeCusto: s.unidadeCusto ?? "",
          codFornecedor: s.codFornecedor ?? "",
          numOrdemCompraCliente: s.numOrdemCompraCliente ?? "",
          classificacaoFiscal: s.classificacaoFiscal ?? "",
          usd: s.usd ?? "",
          tamanhoPalete: s.tamanhoPalete ?? "",
        };
      });

      const payload: InvoicePayload = {
        numeroExp: formData.expNumero,
        versaoTemplate: VERSAO_TEMPLATE,
        geradoEm,
        modal: {
          expNumero: formData.expNumero,
          prazoDias: formData.prazoDias,
          via: formData.via,
          incoterm: formData.incoterm,
          desconto: parseNum(formData.desconto),
          objIdCliente: editando
            ? editSnapshot?.modal.objIdCliente ?? null
            : selectedSolfats[0]?.clientes?.objId ?? null,
          localDesembarque: formData.localDesembarque,
          importadorNome: formData.importadorNome,
          importadorDoc: formData.importadorDoc,
          importadorEndereco: formData.importadorEndereco,
          importadorTelefone: formData.importadorTelefone,
        },
        linhas,
      };

      const logoUrl = window.location.origin + asset("/logo_empresa.png");

      // Usa as mesmas funções de construção de dados do fluxo de histórico
      // (garante consistência entre os dois fluxos).
      const romaneioData = buildRomaneioData(payload, logoUrl, config);
      const faturaData = buildFaturaData(payload, logoUrl, config);

      const romaneioBlob = await pdf(
        <RomaneioPDF data={romaneioData} />
      ).toBlob();

      const faturaBlob = await pdf(
        <FaturaPDF data={faturaData} />
      ).toBlob();

      const base = formData.expNumero
        ? "EXP " + formData.expNumero.replace("/", "-")
        : "documento";
      const payloadStr = JSON.stringify(payload);
      const usuario = getUsuarioLogado()?.login ?? null;

      // Persiste PRIMEIRO. Só quando o backend confirma é que os PDFs são baixados
      // e a tela é limpa — assim nunca fica um PDF sem registro no banco.
      let persistido = true;
      let rascunhoSalvo = false;
      try {
        if (editando) {
          await updateInvoice({
            numeroExp: formData.expNumero,
            payload: payloadStr,
            versaoTemplate: VERSAO_TEMPLATE,
            alteradoEm: geradoEm, // carimbo desta edição
            alteradoPor: usuario,
          });
        } else {
          await saveInvoice({
            numeroExp: formData.expNumero,
            payload: payloadStr,
            versaoTemplate: VERSAO_TEMPLATE,
            alteradoEm: geradoEm, // carimbo desta geração
            alteradoPor: usuario,
            criadoPor: usuario,
            // criadoEm não é enviado: a tabela no banco preenche automaticamente.
          });
        }
      } catch (err) {
        persistido = false;
        console.error("Falha ao salvar o snapshot da fatura:", err);
        // Guarda um rascunho local para reenviar depois (sem conexão / erro).
        rascunhoSalvo = saveDraft({
          numeroExp: formData.expNumero,
          payload: payloadStr,
          versaoTemplate: VERSAO_TEMPLATE,
          alteradoEm: geradoEm,
          alteradoPor: usuario,
          criadoPor: usuario,
          tipo: editando ? "edicao" : "novo",
          salvoEm: geradoEm,
        });
      }

      setShowModal(false);

      // #2a / #2b — falhou: NÃO baixa os PDFs nem limpa a tela. Rascunho salvo.
      if (!persistido) {
        showToast(
          rascunhoSalvo
            ? "Não foi possível salvar no servidor (sem conexão?). Um rascunho foi guardado neste navegador — reenvie na tela inicial quando a conexão voltar. Os PDFs não foram baixados."
            : "Não foi possível salvar no servidor (sem conexão?) e o navegador não permitiu guardar um rascunho. Os dados continuam na tela — tente gerar de novo. Os PDFs não foram baixados.",
          "erro"
        );
        return;
      }

      // #3 — sucesso: baixa os PDFs, descarta rascunho antigo, limpa e volta.
      removeDraft(formData.expNumero);
      downloadBlob(romaneioBlob, `Romaneio ${base}.pdf`);
      downloadBlob(faturaBlob, `Fatura ${base}.pdf`);
      showToast(
        editando ? `Invoice EXP ${formData.expNumero} atualizado.` : "Arquivos gerados com sucesso.",
        "sucesso"
      );
      clearAll();
      router.push("/");
    } catch (err) {
      // #1 — falha ao gerar os PDFs (import/render).
      console.error("Falha ao gerar os arquivos:", err);
      showToast("Não foi possível gerar os arquivos. Tente novamente.", "erro");
    } finally {
      setGenerating(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col min-h-screen gap-4 bg-gray-200 p-6">
      {splitSolfat && (
        <SplitM2Modal
          solfat={splitSolfat}
          onConfirm={(m2, usd) => splitSolfatByM2(splitSolfat.id, m2, usd)}
          onClose={() => setSplitModalSolfatId(null)}
        />
      )}
      {showModal && (
        <InfoModal
          initialData={
            editando && editSnapshot
              ? {
                  // reabre com tudo preenchido (inclui Nº EXP); desconto é number
                  // no snapshot e string no form.
                  ...editSnapshot.modal,
                  desconto: editSnapshot.modal.desconto
                    ? editSnapshot.modal.desconto.toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    : "",
                }
              : {
                  importadorNome: selectedSolfats[0]?.clientes?.razaoSocial ?? "",
                  importadorDoc: selectedSolfats[0]?.clientes?.usr_rut ?? "",
                  importadorTelefone: selectedSolfats[0]?.clientes?.telefone ?? "",
                }
          }
          objIdCliente={
            editando
              ? editSnapshot?.modal.objIdCliente ?? null
              : selectedSolfats[0]?.clientes?.objId ?? null
          }
          incoterms={config.incoterms}
          generating={generating}
          editando={editando}
          onClose={() => setShowModal(false)}
          onGenerate={gerarArquivos}
        />
      )}
      {editando && (
        <div className="flex justify-center">
          <div className="w-3/4 rounded bg-amber-100 border border-amber-300 px-4 py-2 text-xs font-semibold text-amber-800">
            Editando o invoice EXP {editSnapshot?.numeroExp} — ao gerar, o documento existente será atualizado.
          </div>
        </div>
      )}
      {reusados.length > 0 && (
        <div className="flex justify-center">
          <div className="w-3/4 rounded border border-orange-300 bg-orange-50 px-4 py-2 text-xs text-orange-800">
            <span className="font-semibold">
              {reusados.length} item(ns) já usado(s) em outro(s) EXP:
            </span>
            <ul className="mt-1 list-disc pl-5">
              {reusados.map(({ s, exps }) => (
                <li key={s.id}>
                  Packing {s.nPacking} — {exps.join(", ")}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Campo de data para retroajuste */}
      <div className="flex justify-center">
        <div className="w-3/4 rounded bg-blue-50 border border-blue-300 px-4 py-3 flex items-center gap-4 text-sm">
          <label className="font-semibold text-blue-800 whitespace-nowrap">Data do Documento:</label>
          <input
            type="date"
            value={dataGerada}
            onChange={(e) => setDataGerada(e.target.value)}
            className="px-3 py-1 border border-blue-300 rounded focus:outline-none focus:border-blue-500"
          />
          <span className="text-xs text-blue-600 flex-1">
            (padrão: hoje — mude se o documento é retroativo)
          </span>
        </div>
      </div>

      <ListaHeader
        count={selectedSolfats.length}
        cancelar={editando}
        onBack={
          editando
            ? () => {
                clearAll(); // descarta a edição
                router.push("/invoices");
              }
            : () => router.push("/")
        }
        onGerarRomaneio={() => setShowModal(true)}
        gerarDisabled={selectedSolfats.length === 0 || camposPendentes}
        gerarDisabledReason="Preencha USD em todas as linhas antes de gerar."
      />

      <div className="flex justify-center">
        {selectedSolfats.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum solfat selecionado.</p>
        ) : (
          <div className="overflow-x-auto">
            <ListaTable
              groups={groups}
              cascadeIds={cascadeIds}
              removeSolfat={handleRemoveSolfat}
              bulkUpdateSolfatFields={bulkUpdateSolfatFields}
              totalM2={totalM2}
              totalPallets={totalPallets}
              totalPLiquido={totalPLiquido}
              totalPBruto={totalPBruto}
              totalBobina={totalBobina}
              rowPaletData={rowPaletData}
              mergeDraggingId={mergeDraggingId}
              mergeHoverId={mergeHoverId}
              onMergeDragStart={(rowId, e) => {
                e.dataTransfer.setData("mergeRowId", String(rowId));
                setMergeDraggingId(rowId);
              }}
              onMergeDragEnd={() => { setMergeDraggingId(null); setMergeHoverId(null); }}
              onMergeHover={setMergeHoverId}
              onMerge={mergePalets}
              onSplit={splitFromPalet}
              onSplitM2={setSplitModalSolfatId}
            />
          </div>
        )}
      </div>
    </div>
  );
}
