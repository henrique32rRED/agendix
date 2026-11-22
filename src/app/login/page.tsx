"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/");
    });
  }, [router]);

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setMensagem("");
    setCarregando(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    });

    setCarregando(false);

    if (error) {
      setErro("E-mail ou senha incorretos. Verifique seus dados.");
      return;
    }

    router.replace("/");
  }

  async function recuperarSenha() {
    setErro("");
    setMensagem("");

    if (!email.trim()) {
      setErro("Digite seu e-mail antes de solicitar a recuperação.");
      return;
    }

    setCarregando(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });

    setCarregando(false);

    if (error) {
      setErro("Não foi possível enviar o e-mail. " + error.message);
      return;
    }

    setMensagem("Enviamos um link de recuperação para seu e-mail. Verifique sua caixa de entrada.");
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

        <h2 className="text-xl font-bold text-slate-900">Acessar sua conta</h2>
        <p className="mt-1 text-sm text-slate-500">
          Entre com seu e-mail e senha cadastrados.
        </p>

        <form onSubmit={entrar} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              E-mail
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Senha
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Sua senha"
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={recuperarSenha}
              disabled={carregando}
              className="mt-2 text-sm font-medium text-emerald-600 hover:text-emerald-700"
            >
              Esqueci minha senha
            </button>
          </div>

          {erro && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {erro}
            </p>
          )}

          {mensagem && (
            <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
              {mensagem}
            </p>
          )}

          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-xl bg-emerald-500 p-3 font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
          >
            {carregando ? "Aguarde..." : "Entrar"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Agendix © 2026
        </p>
      </div>
    </main>
  );
}
