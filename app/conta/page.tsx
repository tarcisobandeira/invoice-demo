"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getUsuarioLogado, setUsuarioLogado } from "@/lib/session";
import { IS_DEMO } from "@/lib/mock";
import { updateConta } from "@/hooks/updateConta";
import { useToast } from "@/context/ToastContext";
import type { UsuarioResponse } from "@/types/usuario";

// Tela "Conta": o próprio usuário edita nome e (opcionalmente) a senha.
export default function ContaPage() {
  const router = useRouter();
  const { showToast } = useToast();

  // No demo o usuário já é conhecido no primeiro render (servidor e cliente iguais).
  const [user, setUser] = useState<UsuarioResponse | null>(() =>
    IS_DEMO ? getUsuarioLogado() : null
  );
  const [nome, setNome] = useState(() => (IS_DEMO ? (getUsuarioLogado()?.nome ?? "") : ""));
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (IS_DEMO) return;
    const u = getUsuarioLogado();
    if (!u) {
      router.replace("/login");
      return;
    }
    setUser(u);
    setNome(u.nome ?? "");
  }, [router]);

  if (!user) return null;

  const senhasBatem = senha === confirmarSenha;
  const podeSalvar = !!nome.trim() && senhasBatem && !salvando;

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!senhasBatem) {
      setErro("As senhas não conferem.");
      return;
    }
    setSalvando(true);
    try {
      const atualizado = await updateConta(user!.id, nome.trim(), senha);
      setUsuarioLogado(atualizado); // refresca a sessão (nome novo aparece no menu)
      setSenha("");
      setConfirmarSenha("");
      showToast("Conta atualizada.", "sucesso");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao atualizar a conta.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-start justify-center bg-gray-200 p-6">
      <div className="w-full max-w-md rounded bg-white p-6 shadow">
        <div className="mb-4 flex items-center gap-3">
          <button
            onClick={() => router.push("/")}
            className="rounded bg-blue-500 px-4 py-1.5 text-sm font-semibold text-white shadow hover:bg-blue-600"
          >
            ←
          </button>
          <h1 className="text-base font-bold text-gray-700">Minha conta</h1>
        </div>

        <form onSubmit={salvar} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-gray-500">Login</span>
            <input
              value={user.login}
              readOnly
              className="rounded border border-gray-300 bg-gray-100 px-2 py-1.5 text-sm text-gray-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs text-gray-500">
              Nome<span className="text-red-500"> *</span>
            </span>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>

          {/* Sem senha no modo demo: o usuário demo não tem credencial. */}
          {!IS_DEMO && (
          <>
          <p className="mt-1 border-t pt-2 text-xs font-semibold text-gray-500">
            Trocar senha (deixe em branco para manter)
          </p>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-gray-500">Nova senha</span>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete="new-password"
                className="rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-gray-500">Confirmar senha</span>
              <input
                type="password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                autoComplete="new-password"
                className="rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
              />
            </label>
          </div>

          {confirmarSenha.length > 0 && !senhasBatem && (
            <p className="text-xs text-red-500">As senhas não conferem.</p>
          )}
          </>
          )}
          {erro && <p className="text-xs font-medium text-red-600">{erro}</p>}

          <button
            type="submit"
            disabled={!podeSalvar}
            className="mt-1 rounded bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
          >
            {salvando ? "Salvando..." : "Salvar"}
          </button>
        </form>
      </div>
    </div>
  );
}
