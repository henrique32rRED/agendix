
"use client";


import LogoutButton from "@/components/LogoutButton";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  CalendarDays,
  Users,
  Plus,
  Search,
  Clock,
  X,
  ClipboardList,
} from "lucide-react";

type Cliente = {
  id: string;
  name: string;
  phone: string | null;
};

type Atendimento = {
  id: string;
  customer_id: string;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string | null;
  status: string;
};

const menu = [
  ["⌂", "Visão geral", "/"],
  ["◉", "Atendimentos", "/atendimentos"],
  ["♙", "Clientes", "/clientes"],
  ["▤", "Orçamentos", "/orcamentos"],
  ["⚙", "Serviços", "/servicos"],
  ["✧", "Atendente IA", "/atendente"],
];

const statusLabels: Record<string, string> = {
  scheduled: "Agendado",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
};

const statusColors: Record<string, string> = {
  scheduled: "bg-blue-50 text-blue-700",
  confirmed: "bg-emerald-50 text-emerald-700",
  completed: "bg-slate-100 text-slate-700",
  cancelled: "bg-red-50 text-red-700",
};

export default function Atendimentos() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [busca, setBusca] = useState("");
  const [modal, setModal] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const [form, setForm] = useState({
    customer_id: "",
    title: "",
    description: "",
    start_at: "",
    end_at: "",
  });

  async function carregarDados() {
    setCarregando(true);
    setErro("");

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Sua sessão expirou. Faça login novamente.");
      }

      const { data: membro, error: membroError } = await supabase
        .from("company_members")
        .select("company_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (membroError || !membro) {
        throw new Error("Não encontramos uma empresa vinculada à sua conta.");
      }

      setCompanyId(membro.company_id);

      const [clientesResult, atendimentosResult] = await Promise.all([
        supabase
          .from("customers")
          .select("id, name, phone")
          .eq("company_id", membro.company_id)
          .order("name"),

        supabase
          .from("appointments")
          .select("id, customer_id, title, description, start_at, end_at, status")
          .eq("company_id", membro.company_id)
          .order("start_at", { ascending: true }),
      ]);

      if (clientesResult.error) throw clientesResult.error;
      if (atendimentosResult.error) throw atendimentosResult.error;

      setClientes(clientesResult.data || []);
      setAtendimentos(atendimentosResult.data || []);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os dados."
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  async function salvarAtendimento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");

    if (!form.customer_id || !form.title.trim() || !form.start_at) {
      setErro("Preencha o cliente, o serviço e a data do atendimento.");
      return;
    }

    const inicio = new Date(form.start_at);
    const fim = form.end_at ? new Date(form.end_at) : null;

    if (Number.isNaN(inicio.getTime())) {
      setErro("Informe uma data válida.");
      return;
    }

    if (fim && (Number.isNaN(fim.getTime()) || fim <= inicio)) {
      setErro("O horário de término precisa ser posterior ao início.");
      return;
    }

    setSalvando(true);

    const { data, error } = await supabase
      .from("appointments")
      .insert({
        company_id: companyId,
        customer_id: form.customer_id,
        title: form.title.trim(),
        description: form.description.trim() || null,
        start_at: inicio.toISOString(),
        end_at: fim ? fim.toISOString() : null,
        status: "scheduled",
      })
      .select("id, customer_id, title, description, start_at, end_at, status")
      .single();

    setSalvando(false);

    if (error) {
      setErro("Não foi possível salvar o atendimento: " + error.message);
      return;
    }

    setAtendimentos((anteriores) =>
      [...anteriores, data].sort(
        (a, b) =>
          new Date(a.start_at).getTime() -
          new Date(b.start_at).getTime()
      )
    );

    setForm({
      customer_id: "",
      title: "",
      description: "",
      start_at: "",
      end_at: "",
    });

    setModal(false);
  }

  async function alterarStatus(id: string, status: string) {
    const { error } = await supabase
      .from("appointments")
      .update({ status })
      .eq("id", id)
      .eq("company_id", companyId);

    if (error) {
      setErro("Não foi possível atualizar o status.");
      return;
    }

    setAtendimentos((anteriores) =>
      anteriores.map((item) =>
        item.id === id ? { ...item, status } : item
      )
    );
  }

  const filtrados = atendimentos.filter((item) => {
    const cliente = clientes.find((c) => c.id === item.customer_id);
    return `${item.title} ${cliente?.name || ""}`
      .toLowerCase()
      .includes(busca.toLowerCase());
  });

  const clienteNome = (id: string) =>
    clientes.find((cliente) => cliente.id === id)?.name || "Cliente";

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
          {menu.map(([icon, label, href]) => (
            <Link
              key={label}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                href === "/atendimentos"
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
      
        <LogoutButton />
      </aside>

      <section className="min-w-0 flex-1 p-5 md:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Gestão comercial</p>
            <h2 className="mt-1 text-3xl font-bold text-slate-900">
              Atendimentos
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Organize os serviços e acompanhe seus agendamentos.
            </p>
          </div>

          <button
            onClick={() => {
              setErro("");
              setModal(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600"
          >
            <Plus size={18} />
            Novo atendimento
          </button>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <CalendarDays className="mb-3 text-emerald-600" />
            <p className="text-sm text-slate-500">Total de atendimentos</p>
            <p className="mt-1 text-3xl font-bold">{atendimentos.length}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Clock className="mb-3 text-blue-600" />
            <p className="text-sm text-slate-500">Agendados</p>
            <p className="mt-1 text-3xl font-bold">
              {atendimentos.filter((a) => a.status === "scheduled").length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Users className="mb-3 text-purple-600" />
            <p className="text-sm text-slate-500">Clientes atendidos</p>
            <p className="mt-1 text-3xl font-bold">
              {new Set(atendimentos.map((a) => a.customer_id)).size}
            </p>
          </div>
        </section>

        {erro && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {erro}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 px-4">
            <Search size={18} className="text-slate-400" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar por serviço ou cliente..."
              className="w-full py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </div>

          {carregando ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Carregando atendimentos...
            </div>
          ) : filtrados.length === 0 ? (
            <div className="py-16 text-center">
              <ClipboardList size={40} className="mx-auto text-slate-300" />
              <p className="mt-4 font-semibold text-slate-700">
                Nenhum atendimento encontrado
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Seus agendamentos aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-slate-500">
                  <tr>
                    <th className="p-3 font-semibold">Serviço</th>
                    <th className="p-3 font-semibold">Cliente</th>
                    <th className="p-3 font-semibold">Data e horário</th>
                    <th className="p-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((item) => (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="p-3 font-medium text-slate-800">
                        {item.title}
                        {item.description && (
                          <p className="mt-1 max-w-xs truncate text-xs font-normal text-slate-400">
                            {item.description}
                          </p>
                        )}
                      </td>
                      <td className="p-3 text-slate-600">
                        {clienteNome(item.customer_id)}
                      </td>
                      <td className="p-3 text-slate-600">
                        {new Date(item.start_at).toLocaleString("pt-BR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="p-3">
                        <select
                          value={item.status}
                          onChange={(e) =>
                            alterarStatus(item.id, e.target.value)
                          }
                          className={`rounded-full px-3 py-2 text-xs font-semibold outline-none ${
                            statusColors[item.status] || "bg-slate-100"
                          }`}
                        >
                          {Object.entries(statusLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="mt-10 text-center text-xs text-slate-400">
          Agendix · Plataforma de gestão comercial
        </footer>
      </section>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Novo atendimento
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Preencha os dados do agendamento.
                </p>
              </div>
              <button
                onClick={() => setModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X />
              </button>
            </div>

            <form onSubmit={salvarAtendimento} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Cliente *
                </label>
                <select
                  required
                  value={form.customer_id}
                  onChange={(e) =>
                    setForm({ ...form, customer_id: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800"
                >
                  <option value="">Selecione um cliente</option>
                  {clientes.map((cliente) => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.name}
                    </option>
                  ))}
                </select>

                {clientes.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    Cadastre um cliente antes de criar um atendimento.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Serviço *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  placeholder="Ex.: Manutenção, instalação..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Data e horário de início *
                </label>
                <input
                  required
                  type="datetime-local"
                  value={form.start_at}
                  onChange={(e) =>
                    setForm({ ...form, start_at: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Data e horário de término
                </label>
                <input
                  type="datetime-local"
                  value={form.end_at}
                  onChange={(e) =>
                    setForm({ ...form, end_at: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Observações
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Informações adicionais..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400"
                />
              </div>

              <button
                type="submit"
                disabled={salvando || clientes.length === 0}
                className="w-full rounded-xl bg-emerald-500 p-3 font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {salvando ? "Salvando..." : "Salvar atendimento"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
