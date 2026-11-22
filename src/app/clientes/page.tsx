
"use client";

import { useState } from "react";
import { Users, Plus, Search, Trash2, X } from "lucide-react";

type Cliente = {
  id: number;
  nome: string;
  telefone: string;
  email: string;
  tipo: string;
  observacoes: string;
};

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busca, setBusca] = useState("");
  const [modal, setModal] = useState(false);

  const [form, setForm] = useState({
    nome: "",
    telefone: "",
    email: "",
    tipo: "Pessoa física",
    observacoes: "",
  });

  function salvarCliente() {
    if (!form.nome.trim() || !form.telefone.trim()) {
      alert("Preencha o nome e o telefone.");
      return;
    }

    setClientes((anteriores) => [
      ...anteriores,
      { ...form, id: Date.now() },
    ]);

    setForm({
      nome: "",
      telefone: "",
      email: "",
      tipo: "Pessoa física",
      observacoes: "",
    });

    setModal(false);
  }

  function excluirCliente(id: number) {
    if (confirm("Deseja excluir este cliente?")) {
      setClientes((anteriores) =>
        anteriores.filter((cliente) => cliente.id !== id)
      );
    }
  }

  const filtrados = clientes.filter((cliente) =>
    `${cliente.nome} ${cliente.telefone}`
      .toLowerCase()
      .includes(busca.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Gestão comercial</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">
              Clientes
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Gerencie os clientes da sua empresa.
            </p>
          </div>

          <button
            onClick={() => setModal(true)}
            className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-600"
          >
            <Plus size={18} />
            Novo cliente
          </button>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border bg-white p-5">
            <Users className="mb-3 text-emerald-600" />
            <p className="text-sm text-slate-500">Total de clientes</p>
            <p className="mt-1 text-3xl font-bold">{clientes.length}</p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <Search className="mb-3 text-emerald-600" />
            <p className="text-sm text-slate-500">Clientes encontrados</p>
            <p className="mt-1 text-3xl font-bold">{filtrados.length}</p>
          </div>
        </section>

        <section className="rounded-2xl border bg-white p-5">
          <div className="mb-5 flex items-center gap-3 rounded-xl border px-4">
            <Search size={18} className="text-slate-400" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar por nome ou telefone..."
              className="w-full py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </div>

          {filtrados.length === 0 ? (
            <div className="py-16 text-center">
              <Users size={38} className="mx-auto text-slate-300" />
              <p className="mt-4 font-semibold text-slate-700">
                Nenhum cliente encontrado
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Cadastre seu primeiro cliente para comeÃ§ar.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-800">
                <thead className="border-b text-slate-600 font-semibold">
                  <tr>
                    <th className="p-3 text-slate-800">Nome</th>
                    <th className="p-3 text-slate-800">Telefone</th>
                    <th className="p-3 text-slate-800">Tipo</th>
                    <th className="p-3 text-slate-800">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((cliente) => (
                    <tr key={cliente.id} className="border-b">
                      <td className="p-3 font-medium">{cliente.nome}</td>
                      <td className="p-3 text-slate-800">{cliente.telefone}</td>
                      <td className="p-3 text-slate-800">{cliente.tipo}</td>
                      <td className="p-3 text-slate-800">
                        <button
                          onClick={() => excluirCliente(cliente.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Novo cliente</h2>
              <button onClick={() => setModal(false)}>
                <X />
              </button>
            </div>

            <div className="space-y-4">
              <input
                placeholder="Nome completo *"
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400"
              />

              <input
                placeholder="Telefone / WhatsApp *"
                value={form.telefone}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400"
              />

              <input
                placeholder="E-mail (opcional)"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400"
              />

              <select
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800"
              >
                <option>Pessoa física</option>
                <option>Pessoa jurídica</option>
              </select>

              <textarea
                placeholder="Observações"
                value={form.observacoes}
                onChange={(e) =>
                  setForm({ ...form, observacoes: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400"
                rows={3}
              />

              <button
                onClick={salvarCliente}
                className="w-full rounded-xl bg-emerald-500 p-3 font-semibold text-white hover:bg-emerald-600"
              >
                Salvar cliente
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}


