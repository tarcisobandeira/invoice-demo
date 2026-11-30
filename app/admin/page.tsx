"use client";

import { useState } from "react";
import { saveUsuario } from "@/hooks/saveUsuario";
import { PERFIS } from "@/types/usuario";

// Aba "Novo usuário" da administração (/admin, só perfil ADMIN): cadastra
// usuários do sistema. Acessível pelo menu do usuário → Administração.

interface FormState {
  nome: string;
  login: string;
  senha: string;
  confirmarSenha: string;
  perfil: string;
}

const VAZIO: FormState = {
  nome: "",
  login: "",
  senha: "",
  confirmarSenha: "",
  perfil: PERFIS[0],
};

export default function AdminPage() {
  const [form, setForm] = useState<FormState>(VAZIO);
  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  function upd(k: keyof FormState) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [k]: e.target.value }));
  }

  const senhasBatem = form.senha === form.confirmarSenha;
  const podeSalvar =
    !!form.nome.trim() &&
    !!form.login.trim() &&
    !!form.senha.trim() &&
    senhasBatem &&
    !saving;

  async function cadastrar(e: React.FormEvent) {
    e.preventDefault();
    setOk(null);
    setErro(null);
    if (!senhasBatem) {
      setErro("As senhas não conferem.");
      return;
    }
    setSaving(true);
    try {
      await saveUsuario({
        nome: form.nome.trim(),
        login: form.login.trim(),
        senha: form.senha,
        perfil: form.perfil,
      });
      setOk(`Usuário "${form.login.trim()}" cadastrado com sucesso.`);
      setForm(VAZIO);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao cadastrar usuário.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded bg-white p-6 shadow">
        <p className="mb-4 text-xs text-gray-500">Cadastro de usuários do sistema.</p>

        <form onSubmit={cadastrar} className="flex flex-col gap-3">
          <Field
            label="Nome"
            required
            placeholder="Nome completo"
            value={form.nome}
            onChange={upd("nome")}
          />
          <Field
            label="Login"
            required
            placeholder="usuario.login"
            autoComplete="off"
            value={form.login}
            onChange={upd("login")}
          />

          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Senha"
              type="password"
              required
              autoComplete="new-password"
              value={form.senha}
              onChange={upd("senha")}
            />
            <Field
              label="Confirmar senha"
              type="password"
              required
              autoComplete="new-password"
              value={form.confirmarSenha}
              onChange={upd("confirmarSenha")}
            />
          </div>

          {form.confirmarSenha.length > 0 && !senhasBatem && (
            <p className="text-xs text-red-500">As senhas não conferem.</p>
          )}

          <SelectField
            label="Perfil"
            value={form.perfil}
            onChange={upd("perfil")}
            options={[...PERFIS]}
          />

          {ok && <p className="text-xs font-medium text-green-600">{ok}</p>}
          {erro && <p className="text-xs font-medium text-red-600">{erro}</p>}

          <button
            type="submit"
            disabled={!podeSalvar}
            className="mt-1 rounded bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
          >
            {saving ? "Cadastrando..." : "Cadastrar usuário"}
          </button>
        </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-gray-500">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: string[];
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-gray-500">{label}</span>
      <select
        value={value}
        onChange={onChange}
        className="rounded border border-gray-300 bg-white px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
