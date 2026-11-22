"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function RedefinirSenha() {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");

    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    if (senha !== confirmacao) {
      setErro("As senhas não coincidem.");
      return;
    }

    setCarregando(true);

    const { data } = await supabase.auth.getSession();

    if (!data.session) {
      setErro("Link inválido ou expirado. Solicite uma nova recuperação.");
      setCarregando(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: senha,
    });

    setCarregando(false);

    if (error) {
      setErro(error.message);
      return;
    }

    setSucesso(true);
    setTimeout(() => router.replace("/"), 2000);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-[#101c35]">
            agendix<span className="text-emerald-500">.</span>
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Gestão inteligente de negócios
          </p>
        </div>

        <h2 className="text-xl font-bold text-slate-900">Criar nova senha</h2>
        <p className="mt-1 text-sm text-slate-500">
          Escolha uma nova senha para acessar sua conta.
        </p>

        {sucesso ? (
          <p className="mt-6 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-700">
            Senha alterada com sucesso! Redirecionando para o painel...
          </p>
        ) : (
          <form onSubmit={salvar} className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Nova senha
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite sua nova senha"
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Confirmar nova senha
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmacao}
                onChange={(e) => setConfirmacao(e.target.value)}
                placeholder="Digite novamente"
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>

            {erro && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {erro}
              </p>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="w-full rounded-xl bg-emerald-500 p-3 font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
            >
              {carregando ? "Salvando..." : "Salvar nova senha"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-slate-400">
          Agendix © 2026
        </p>
      </div>
    </main>
  );
}
