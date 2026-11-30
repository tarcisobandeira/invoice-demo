"use client";

import { useEffect, useState } from "react";
import { getUsuarioLogado } from "@/lib/session";
import { useToast } from "@/context/ToastContext";
import { getUsuarios } from "@/hooks/getUsuarios";
import { updateUsuarioAtivo } from "@/hooks/updateUsuarioAtivo";
import type { UsuarioLista } from "@/types/usuario";

// Lista de usuários (administração). Cada linha permite ativar/desativar o
// usuário — um usuário inativo não consegue logar.
export default function UsuariosPage() {
  const { showToast } = useToast();

  const [usuarios, setUsuarios] = useState<UsuarioLista[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [logadoId, setLogadoId] = useState<number | null>(null);

  useEffect(() => {
    setLogadoId(getUsuarioLogado()?.id ?? null);
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getUsuarios()
      .then((data) => setUsuarios(data))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Erro ao carregar usuários.")
      )
      .finally(() => setLoading(false));
  }, []);

  // Alterna ativo/inativo com atualização otimista; reverte se o backend recusar.
  async function alternar(u: UsuarioLista) {
    const novo = u.ativo ? 0 : 1;
    setBusy(u.id);
    setUsuarios((prev) => prev.map((x) => (x.id === u.id ? { ...x, ativo: novo } : x)));
    try {
      await updateUsuarioAtivo(u.id, novo);
      showToast(novo ? `Usuário "${u.login}" ativado.` : `Usuário "${u.login}" desativado.`, "sucesso");
    } catch (err) {
      setUsuarios((prev) => prev.map((x) => (x.id === u.id ? { ...x, ativo: u.ativo } : x)));
      showToast(err instanceof Error ? err.message : "Erro ao atualizar o usuário.", "erro");
    } finally {
      setBusy(null);
    }
  }

  const thBase = "border border-gray-300 px-3 py-2 text-center font-semibold whitespace-nowrap";
  const tdBase = "border border-gray-200 px-3 py-2 text-center whitespace-nowrap";

  return (
    <div className="w-full max-w-3xl">
        {loading ? (
          <p className="text-center text-sm text-gray-500 animate-pulse">Carregando usuários...</p>
        ) : error ? (
          <p className="text-center text-sm text-red-600">{error}</p>
        ) : usuarios.length === 0 ? (
          <p className="text-center text-sm text-gray-500">Nenhum usuário cadastrado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse bg-white text-xs">
              <thead>
                <tr className="bg-gray-400 text-gray-800">
                  <th className={thBase}>Nome</th>
                  <th className={thBase}>Login</th>
                  <th className={thBase}>Perfil</th>
                  <th className={thBase}>Situação</th>
                  <th className={thBase}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => {
                  const ehProprio = u.id === logadoId;
                  return (
                  <tr key={u.id} className={u.ativo ? "hover:bg-gray-100" : "bg-red-50 hover:bg-red-100"}>
                    <td className={`${tdBase} font-semibold`}>{u.nome}</td>
                    <td className={tdBase}>{u.login}</td>
                    <td className={tdBase}>{u.perfil}</td>
                    <td className={tdBase}>
                      <span
                        className={`rounded border px-2 py-1 font-semibold ${
                          u.ativo
                            ? "border-green-400 bg-green-100 text-green-700"
                            : "border-gray-300 bg-gray-100 text-gray-500"
                        }`}
                      >
                        {u.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className={tdBase}>
                      {ehProprio ? (
                        <span className="text-gray-400" title="Você não pode desativar a própria conta">
                          —
                        </span>
                      ) : (
                        <button
                          onClick={() => alternar(u)}
                          disabled={busy === u.id}
                          className={`rounded px-3 py-1 font-semibold text-white disabled:opacity-50 ${
                            u.ativo
                              ? "bg-red-500 hover:bg-red-600"
                              : "bg-green-500 hover:bg-green-600"
                          }`}
                        >
                          {busy === u.id ? "..." : u.ativo ? "Desativar" : "Ativar"}
                        </button>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}
