
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Stat = {
  label: string;
  value: string;
  icon: string;
  detail: string;
};

type Activity = {
  id: string;
  type: "customer" | "appointment";
  title: string;
  description: string;
  created_at: string;
  status?: string;
};

const menu = [
  ["⌂", "Visão geral", "/"],
  ["◉", "Atendimentos", "/atendimentos"],
  ["♙", "Clientes", "/clientes"],
  ["▤", "Orçamentos", "/orcamentos"],
  ["⚙", "Serviços", "/servicos"],
  ["✧", "Atendente IA", "/atendente"],
];

export default function Home() {
  const [stats, setStats] = useState<Stat[]>([
    {
      label: "Atendimentos hoje",
      value: "...",
      icon: "💬",
      detail: "Consultando dados...",
    },
    {
      label: "Clientes cadastrados",
      value: "...",
      icon: "👥",
      detail: "Consultando dados...",
    },
    {
      label: "Orçamentos pendentes",
      value: "—",
      icon: "📋",
      detail: "Módulo em desenvolvimento",
    },
    {
      label: "Serviços em andamento",
      value: "—",
      icon: "🔧",
      detail: "Módulo em desenvolvimento",
    },
  ]);

  const [activities, setActivities] = useState<Activity[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(true);

  useEffect(() => {
    let ativo = true;

    async function carregarDashboard() {
      const {
        data: { user },
        error: erroUsuario,
      } = await supabase.auth.getUser();

      if (erroUsuario || !user) {
        console.error("Erro ao identificar usuário:", erroUsuario);
        if (ativo) setLoadingActivities(false);
        return;
      }

      const { data: membro, error: erroMembro } = await supabase
        .from("company_members")
        .select("company_id")
        .eq("user_id", user.id)
        .single();

      if (erroMembro || !membro) {
        console.error("Erro ao localizar empresa:", erroMembro);
        if (ativo) setLoadingActivities(false);
        return;
      }

      const agora = new Date();

      const inicioHoje = new Date(
        agora.getFullYear(),
        agora.getMonth(),
        agora.getDate()
      );

      const inicioAmanha = new Date(
        agora.getFullYear(),
        agora.getMonth(),
        agora.getDate() + 1
      );

      const [clientes, atendimentos, clientesRecentes, atendimentosRecentes] =
        await Promise.all([
          supabase
            .from("customers")
            .select("*", { count: "exact", head: true })
            .eq("company_id", membro.company_id),

          supabase
            .from("appointments")
            .select("*", { count: "exact", head: true })
            .eq("company_id", membro.company_id)
            .gte("start_at", inicioHoje.toISOString())
            .lt("start_at", inicioAmanha.toISOString()),

          supabase
            .from("customers")
            .select("id, name, created_at")
            .eq("company_id", membro.company_id)
            .order("created_at", { ascending: false })
            .limit(5),

          supabase
            .from("appointments")
            .select("id, title, status, created_at")
            .eq("company_id", membro.company_id)
            .order("created_at", { ascending: false })
            .limit(5),
        ]);

      if (clientes.error) {
        console.error("Erro ao consultar clientes:", clientes.error);
      }

      if (atendimentos.error) {
        console.error("Erro ao consultar atendimentos:", atendimentos.error);
      }

      if (clientesRecentes.error) {
        console.error(
          "Erro ao consultar clientes recentes:",
          clientesRecentes.error
        );
      }

      if (atendimentosRecentes.error) {
        console.error(
          "Erro ao consultar atendimentos recentes:",
          atendimentosRecentes.error
        );
      }

      if (!ativo) return;

      setStats([
        {
          label: "Atendimentos hoje",
          value: String(atendimentos.count ?? 0),
          icon: "💬",
          detail: "Agendamentos para hoje",
        },
        {
          label: "Clientes cadastrados",
          value: String(clientes.count ?? 0),
          icon: "👥",
          detail: "Clientes registrados",
        },
        {
          label: "Orçamentos pendentes",
          value: "—",
          icon: "📋",
          detail: "Módulo em desenvolvimento",
        },
        {
          label: "Serviços em andamento",
          value: "—",
          icon: "🔧",
          detail: "Módulo em desenvolvimento",
        },
      ]);

      const listaClientes: Activity[] = (clientesRecentes.data ?? []).map(
        (cliente) => ({
          id: cliente.id,
          type: "customer",
          title: `Novo cliente: ${cliente.name}`,
          description: "Cliente cadastrado na empresa",
          created_at: cliente.created_at,
        })
      );

      const listaAtendimentos: Activity[] = (
        atendimentosRecentes.data ?? []
      ).map((atendimento) => ({
        id: atendimento.id,
        type: "appointment",
        title: `Novo atendimento: ${atendimento.title}`,
        description: `Status atual: ${atendimento.status}`,
        created_at: atendimento.created_at,
        status: atendimento.status,
      }));

      const listaCompleta = [...listaClientes, ...listaAtendimentos]
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        )
        .slice(0, 6);

      setActivities(listaCompleta);
      setLoadingActivities(false);
    }

    carregarDashboard();

    return () => {
      ativo = false;
    };
  }, []);

  function formatarData(data: string) {
    return new Date(data).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-800 md:flex">
      <aside className="w-full bg-[#101c35] p-6 text-white md:min-h-screen md:w-64 md:shrink-0">
        <div className="mb-10">
          <h1 className="text-3xl font-bold tracking-tight">
            agendix<span className="text-emerald-400">.</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Gestão inteligente de negócios
          </p>
        </div>

        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Menu principal
        </p>

        <nav className="space-y-2">
          {menu.map(([icon, label, href], index) => (
            <Link
              key={label}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                index === 0
                  ? "bg-emerald-500 text-white"
                  : "text-slate-300 hover:bg-white/10"
              }`}
            >
              <span className="text-lg">{icon}</span>
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-12 rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm font-semibold">Agendix IA</p>
          <p className="mt-2 text-xs leading-5 text-slate-400">
            Seu atendimento inteligente estará disponível aqui.
          </p>
          <span className="mt-3 inline-block rounded-full bg-amber-400/10 px-3 py-1 text-xs text-amber-300">
            Em configuração
          </span>
        </div>

        <div className="mt-10 border-t border-white/10 pt-5 text-xs text-slate-500">
          AGENDIX © 2026
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-5 md:p-9">
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">
              Painel administrativo
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Visão geral
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500" />
            Ambiente de desenvolvimento
          </div>
        </header>

        <div className="mb-8 rounded-2xl bg-[#142442] p-7 text-white shadow-sm">
          <p className="text-sm text-emerald-300">
            Bem-vindo ao Agendix
          </p>
          <h3 className="mt-2 text-2xl font-bold">
            Sua empresa, mais organizada.
          </h3>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
            Gerencie clientes, acompanhe orçamentos e organize seus serviços
            em um único lugar.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">{stat.label}</p>
                <span className="text-xl">{stat.icon}</span>
              </div>

              <p className="mt-5 text-3xl font-bold text-slate-900">
                {stat.value}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                {stat.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                Atividade recente
              </h3>
              <span className="text-xs text-slate-400">
                Últimos registros
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {loadingActivities ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Carregando atividades...
                </p>
              ) : activities.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-3xl">📭</p>
                  <p className="mt-3 font-medium text-slate-700">
                    Nenhuma atividade registrada
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Os novos clientes e atendimentos aparecerão aqui.
                  </p>
                </div>
              ) : (
                activities.map((activity) => (
                  <div
                    key={`${activity.type}-${activity.id}`}
                    className="flex items-start gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                      {activity.type === "customer" ? "👤" : "📅"}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-800">
                        {activity.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {activity.description}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatarData(activity.created_at)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-bold text-slate-900">
              Próximas etapas
            </h3>

            <div className="mt-5 space-y-5">
              {[
                "Configurar cadastro de clientes",
                "Desenvolver controle de orçamentos",
                "Criar gerenciamento de serviços",
                "Integrar atendente inteligente",
              ].map((item, index) => (
                <div key={item} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-sm font-semibold text-emerald-700">
                    {index + 1}
                  </span>
                  <p className="text-sm text-slate-600">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <footer className="mt-10 text-center text-xs text-slate-400">
          Agendix · Plataforma de gestão comercial
        </footer>
      </section>
    </main>
  );
}
