"use client";
/**
 * Tela de login (única rota pública). Em caso de sucesso grava o usuário na sessão local e vai para a tela inicial.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/hooks/login";
import { setUsuarioLogado } from "@/lib/session";
import { asset } from "@/lib/basePath";

export default function LoginPage() {
  const router = useRouter();
  const [loginStr, setLoginStr] = useState("");
  const [senha, setSenha] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const podeEntrar = !!loginStr.trim() && !!senha.trim() && !entrando;

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEntrando(true);
    try {
      const usuario = await login(loginStr.trim(), senha);
      setUsuarioLogado(usuario);
      router.push("/");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao entrar.");
    } finally {
      setEntrando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-200 p-6">
      <div className="w-full max-w-sm rounded bg-white p-6 shadow">
        <div className="mb-5 flex flex-col items-center gap-2 text-center">
          {/* Mesmo ícone da aba do navegador (/logo.png), com sombra suave
              projetada para a diagonal inferior direita */}
          <img
            src={asset("/logo.png")}
            alt="InVoice"
            className="h-14 w-14 object-contain"
            style={{ filter: "drop-shadow(3px 3px 2px rgba(0, 0, 0, 0.25))" }}
          />
          <h1 className="text-lg font-bold text-gray-700">Bem-vindo</h1>
          <p className="text-xs text-gray-500">Entre para continuar</p>
        </div>

        <form onSubmit={entrar} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-gray-500">Login</span>
            <input
              type="text"
              value={loginStr}
              onChange={(e) => setLoginStr(e.target.value)}
              autoComplete="username"
              className="rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs text-gray-500">Senha</span>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              className="rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>

          {erro && <p className="text-xs font-medium text-red-600">{erro}</p>}

          <button
            type="submit"
            disabled={!podeEntrar}
            className="mt-1 rounded bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
          >
            {entrando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
