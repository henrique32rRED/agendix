
"use client";


import LogoutButton from "@/components/LogoutButton";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Users, Plus, Search, Trash2, X, Pencil } from "lucide-react";

type Cliente = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  customer_type: string;
  notes: string | null;
};

const menu = [
  ["⌂", "Visão geral", "/"],
  ["◉", "Atendimentos", "/atendimentos"],
  ["♙", "Clientes", "/clientes"],
  ["▤", "Orçamentos", "/orcamentos"],
  ["⚙", "Serviços", "/servicos"],
  ["✧", "Atendente IA", "/atendente"],
];

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [busca, setBusca] = useState("");
  const [modal, setModal] = useState(false);
  const [clienteEditando, setClienteEditando] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    customer_type: "Pessoa física",
    notes: "",
  });

  async function carregarClientes() {
    setCarregando(true);
    setErro("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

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

      const { data, error } = await supabase
        .from("customers")
        .select("id, name, phone, email, customer_type, notes")
        .eq("company_id", membro.company_id)
        .order("name");

      if (error) throw error;

      setClientes(data || []);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os clientes."
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarClientes();
  }, []);

  function abrirNovoCliente() {
    setClienteEditando(null);
    setForm({
      name: "",
      phone: "",
      email: "",
      customer_type: "Pessoa física",
      notes: "",
    });
    setErro("");
    setModal(true);
  }

  function abrirEdicao(cliente: Cliente) {
    setClienteEditando(cliente.id);
    setForm({
      name: cliente.name,
      phone: cliente.phone,
      email: cliente.email || "",
      customer_type: cliente.customer_type,
      notes: cliente.notes || "",
    });
    setErro("");
    setModal(true);
  }

  async function salvarCliente(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");

    if (!form.name.trim() || !form.phone.trim()) {
      setErro("Preencha o nome e o telefone.");
      return;
    }

    setSalvando(true);

    const dadosCliente = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      customer_type: form.customer_type,
      notes: form.notes.trim() || null,
    };

    try {
      if (clienteEditando) {
        const { data, error } = await supabase
          .from("customers")
          .update(dadosCliente)
          .eq("id", clienteEditando)
          .eq("company_id", companyId)
          .select("id, name, phone, email, customer_type, notes")
          .single();

        if (error) throw error;

        setClientes((anteriores) =>
          anteriores
            .map((cliente) =>
              cliente.id === clienteEditando ? data : cliente
            )
            .sort((a, b) => a.name.localeCompare(b.name))
        );
      } else {
        const { data, error } = await supabase
          .from("customers")
          .insert({
            company_id: companyId,
            ...dadosCliente,
          })
          .select("id, name, phone, email, customer_type, notes")
          .single();

        if (error) throw error;

        setClientes((anteriores) =>
          [...anteriores, data].sort((a, b) =>
            a.name.localeCompare(b.name)
          )
        );
      }

      setForm({
        name: "",
        phone: "",
        email: "",
        customer_type: "Pessoa física",
        notes: "",
      });

      setClienteEditando(null);
      setModal(false);
    } catch (error) {
      setErro(
        "Não foi possível salvar o cliente: " +
          (error instanceof Error ? error.message : "Erro desconhecido.")
      );
    } finally {
      setSalvando(false);
    }
  }

  async function excluirCliente(id: string) {
    if (!confirm("Deseja realmente excluir este cliente?")) return;

    setErro("");

    const { error } = await supabase
      .from("customers")
      .delete()
      .eq("id", id)
      .eq("company_id", companyId);

    if (error) {
      setErro("Não foi possível excluir o cliente: " + error.message);
      return;
    }

    setClientes((anteriores) =>
      anteriores.filter((cliente) => cliente.id !== id)
    );
  }

  const filtrados = clientes.filter((cliente) =>
    `${cliente.name} ${cliente.phone} ${cliente.email || ""}`
      .toLowerCase()
      .includes(busca.toLowerCase())
  );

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
                href === "/clientes"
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
              Clientes
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Gerencie os clientes da sua empresa.
            </p>
          </div>

          <button
            onClick={abrirNovoCliente}
            className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-600"
          >
            <Plus size={18} />
            Novo cliente
          </button>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Users className="mb-3 text-emerald-600" />
            <p className="text-sm text-slate-500">Total de clientes</p>
            <p className="mt-1 text-3xl font-bold">{clientes.length}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Search className="mb-3 text-emerald-600" />
            <p className="text-sm text-slate-500">Clientes encontrados</p>
            <p className="mt-1 text-3xl font-bold">{filtrados.length}</p>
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
              placeholder="Pesquisar por nome, telefone ou e-mail..."
              className="w-full py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </div>

          {carregando ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Carregando clientes...
            </div>
          ) : filtrados.length === 0 ? (
            <div className="py-16 text-center">
              <Users size={40} className="mx-auto text-slate-300" />
              <p className="mt-4 font-semibold text-slate-700">
                Nenhum cliente encontrado
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Cadastre seu primeiro cliente para começar.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-800">
                <thead className="border-b text-slate-500">
                  <tr>
                    <th className="p-3 font-semibold">Nome</th>
                    <th className="p-3 font-semibold">Telefone</th>
                    <th className="p-3 font-semibold">E-mail</th>
                    <th className="p-3 font-semibold">Tipo</th>
                    <th className="p-3 font-semibold">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((cliente) => (
                    <tr key={cliente.id} className="border-b last:border-0">
                      <td className="p-3 font-medium">{cliente.name}</td>
                      <td className="p-3">{cliente.phone}</td>
                      <td className="p-3">{cliente.email || "—"}</td>
                      <td className="p-3">{cliente.customer_type}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => abrirEdicao(cliente)}
                            className="text-blue-500 hover:text-blue-700"
                            title="Editar cliente"
                          >
                            <Pencil size={18} />
                          </button>

                          <button
                            onClick={() => excluirCliente(cliente.id)}
                            className="text-red-500 hover:text-red-700"
                            title="Excluir cliente"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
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
              <h3 className="text-xl font-bold text-slate-900">
                {clienteEditando ? "Editar cliente" : "Novo cliente"}
              </h3>
              <button
                onClick={() => {
                  setModal(false);
                  setClienteEditando(null);
                  setErro("");
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                <X />
              </button>
            </div>

            <form onSubmit={salvarCliente} className="space-y-4">
              <input
                required
                placeholder="Nome completo *"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800"
              />

              <input
                required
                placeholder="Telefone / WhatsApp *"
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800"
              />

              <input
                type="email"
                placeholder="E-mail (opcional)"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800"
              />

              <select
                value={form.customer_type}
                onChange={(e) =>
                  setForm({ ...form, customer_type: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800"
              >
                <option>Pessoa física</option>
                <option>Pessoa jurídica</option>
              </select>

              <textarea
                rows={3}
                placeholder="Observações"
                value={form.notes}
                onChange={(e) =>
                  setForm({ ...form, notes: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800"
              />

              <button
                type="submit"
                disabled={salvando || !companyId}
                className="w-full rounded-xl bg-emerald-500 p-3 font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                {salvando
                  ? "Salvando..."
                  : clienteEditando
                    ? "Salvar alterações"
                    : "Salvar cliente"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
