
"use client";


import LogoutButton from "@/components/LogoutButton";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Cliente = {
  id: string;
  name: string;
};

type Item = {
  id?: string;
  description: string;
  quantity: number;
  unit_price: number;
};

type Orcamento = {
  id: string;
  customer_id: string;
  title: string;
  description: string | null;
  total_amount: number;
  status: string;
  valid_until: string | null;
  notes?: string | null;
  created_at: string;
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
  pending: "Pendente",
  approved: "Aprovado",
  rejected: "Recusado",
  cancelled: "Cancelado",
};

const statusColors: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  cancelled: "bg-slate-100 text-slate-600",
};

function moeda(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function escaparHTML(valor: string) {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export default function OrcamentosPage() {
  const [companyId, setCompanyId] = useState("");
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [erro, setErro] = useState("");
  const [orcamentoEditando, setOrcamentoEditando] = useState<string | null>(null);
  const [itensOriginais, setItensOriginais] = useState<Item[]>([]);

  const [clienteId, setClienteId] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [validade, setValidade] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [itens, setItens] = useState<Item[]>([
    { description: "", quantity: 1, unit_price: 0 },
  ]);

  const total = itens.reduce(
    (soma, item) =>
      soma + Number(item.quantity) * Number(item.unit_price),
    0
  );

  async function carregarDados() {
    setCarregando(true);

    const {
      data: { user },
      error: erroUsuario,
    } = await supabase.auth.getUser();

    if (erroUsuario || !user) {
      setErro("Usuário não autenticado.");
      setCarregando(false);
      return;
    }

    const { data: membro, error: erroMembro } = await supabase
      .from("company_members")
      .select("company_id")
      .eq("user_id", user.id)
      .single();

    if (erroMembro || !membro) {
      setErro("Não foi possível localizar sua empresa.");
      setCarregando(false);
      return;
    }

    setCompanyId(membro.company_id);

    const [resultadoClientes, resultadoOrcamentos] = await Promise.all([
      supabase
        .from("customers")
        .select("id, name")
        .eq("company_id", membro.company_id)
        .order("name"),

      supabase
        .from("quotes")
        .select(
          "id, customer_id, title, description, total_amount, status, valid_until, notes, created_at"
        )
        .eq("company_id", membro.company_id)
        .order("created_at", { ascending: false }),
    ]);

    if (resultadoClientes.error) {
      console.error(resultadoClientes.error);
      setErro("Erro ao carregar clientes.");
    } else {
      setClientes(resultadoClientes.data ?? []);
    }

    if (resultadoOrcamentos.error) {
      console.error(resultadoOrcamentos.error);
      setErro("Erro ao carregar orçamentos.");
    } else {
      setOrcamentos(resultadoOrcamentos.data ?? []);
    }

    setCarregando(false);
  }

  useEffect(() => {
    carregarDados();
  }, []);

  function limparFormulario() {
    setErro("");
    setClienteId("");
    setTitulo("");
    setDescricao("");
    setValidade("");
    setObservacoes("");
    setItens([{ description: "", quantity: 1, unit_price: 0 }]);
    setItensOriginais([]);
    setOrcamentoEditando(null);
  }

  function abrirNovoOrcamento() {
    limparFormulario();
    setModalAberto(true);
  }

  async function abrirEdicao(orcamento: Orcamento) {
    setErro("");

    const { data: itensBanco, error } = await supabase
      .from("quote_items")
      .select("id, description, quantity, unit_price")
      .eq("quote_id", orcamento.id)
      .order("created_at");

    if (error) {
      console.error(error);
      setErro("Não foi possível carregar os itens deste orçamento.");
      return;
    }

    const lista: Item[] = (itensBanco ?? []).map((item) => ({
      id: item.id,
      description: item.description,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
    }));

    setOrcamentoEditando(orcamento.id);
    setClienteId(orcamento.customer_id);
    setTitulo(orcamento.title);
    setDescricao(orcamento.description ?? "");
    setValidade(orcamento.valid_until ?? "");
    setObservacoes(orcamento.notes ?? "");
    setItens(lista.length > 0 ? lista : [
      { description: "", quantity: 1, unit_price: 0 },
    ]);
    setItensOriginais(lista);
    setErro("");
    setModalAberto(true);
  }

  function adicionarItem() {
    setItens((anteriores) => [
      ...anteriores,
      { description: "", quantity: 1, unit_price: 0 },
    ]);
  }

  function atualizarItem(
    index: number,
    campo: keyof Item,
    valor: string
  ) {
    setItens((anteriores) =>
      anteriores.map((item, i) => {
        if (i !== index) return item;

        if (campo === "description") {
          return { ...item, description: valor };
        }

        return { ...item, [campo]: Number(valor) };
      })
    );
  }

  function removerItem(index: number) {
    if (itens.length === 1) return;
    setItens((anteriores) => anteriores.filter((_, i) => i !== index));
  }

  async function salvarOrcamento() {
    setErro("");

    if (!companyId || !clienteId || !titulo.trim()) {
      setErro("Preencha o cliente e o título do orçamento.");
      return;
    }

    if (
      itens.length === 0 ||
      itens.some(
        (item) =>
          !item.description.trim() ||
          !Number.isFinite(item.quantity) ||
          item.quantity <= 0 ||
          !Number.isFinite(item.unit_price) ||
          item.unit_price < 0
      )
    ) {
      setErro("Confira a descrição, a quantidade e o preço de todos os itens.");
      return;
    }

    setSalvando(true);

    try {
      if (!orcamentoEditando) {
        const { data: novoOrcamento, error: erroOrcamento } = await supabase
          .from("quotes")
          .insert({
            company_id: companyId,
            customer_id: clienteId,
            title: titulo.trim(),
            description: descricao.trim() || null,
            total_amount: total,
            status: "pending",
            valid_until: validade || null,
            notes: observacoes.trim() || null,
          })
          .select("id")
          .single();

        if (erroOrcamento || !novoOrcamento) {
          throw erroOrcamento ?? new Error("Não foi possível criar o orçamento.");
        }

        const { error: erroItens } = await supabase
          .from("quote_items")
          .insert(
            itens.map((item) => ({
              quote_id: novoOrcamento.id,
              description: item.description.trim(),
              quantity: item.quantity,
              unit_price: item.unit_price,
            }))
          );

        if (erroItens) {
          console.error(erroItens);
          setErro(
            "O orçamento foi criado, mas houve erro ao salvar os itens. Confira no Supabase antes de criar outro."
          );
          await carregarDados();
          return;
        }
      } else {
        // Atualiza os itens existentes e adiciona os novos.
        // Os itens removidos só são excluídos depois das gravações.

        const itensMantidos = itens.filter((item) => item.id);
        const itensNovos = itens.filter((item) => !item.id);

        for (const item of itensMantidos) {
          const { error } = await supabase
            .from("quote_items")
            .update({
              description: item.description.trim(),
              quantity: item.quantity,
              unit_price: item.unit_price,
            })
            .eq("id", item.id!)
            .eq("quote_id", orcamentoEditando);

          if (error) throw error;
        }

        if (itensNovos.length > 0) {
          const { error } = await supabase
            .from("quote_items")
            .insert(
              itensNovos.map((item) => ({
                quote_id: orcamentoEditando,
                description: item.description.trim(),
                quantity: item.quantity,
                unit_price: item.unit_price,
              }))
            );

          if (error) throw error;
        }

        const idsMantidos = new Set(
          itens.filter((item) => item.id).map((item) => item.id)
        );

        const idsRemovidos = itensOriginais
          .filter((item) => item.id && !idsMantidos.has(item.id))
          .map((item) => item.id!);

        if (idsRemovidos.length > 0) {
          const { error } = await supabase
            .from("quote_items")
            .delete()
            .eq("quote_id", orcamentoEditando)
            .in("id", idsRemovidos);

          if (error) throw error;
        }

        const { error: erroAtualizacao } = await supabase
          .from("quotes")
          .update({
            customer_id: clienteId,
            title: titulo.trim(),
            description: descricao.trim() || null,
            total_amount: total,
            valid_until: validade || null,
            notes: observacoes.trim() || null,
          })
          .eq("id", orcamentoEditando)
          .eq("company_id", companyId);

        if (erroAtualizacao) throw erroAtualizacao;
      }

      setModalAberto(false);
      limparFormulario();
      await carregarDados();
    } catch (error) {
      console.error("Erro ao salvar orçamento:", error);
      setErro(
        "Ocorreu um erro ao salvar. Confira os dados e tente novamente. Se estava editando, confira os itens no banco antes de repetir."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function alterarStatus(id: string, status: string) {
    const { error } = await supabase
      .from("quotes")
      .update({ status })
      .eq("id", id)
      .eq("company_id", companyId);

    if (error) {
      alert("Não foi possível atualizar o status.");
      console.error(error);
      return;
    }

    await carregarDados();
  }

  async function excluirOrcamento(id: string) {
    const confirmar = window.confirm(
      "Tem certeza que deseja excluir este orçamento?"
    );

    if (!confirmar) return;

    const { error } = await supabase
      .from("quotes")
      .delete()
      .eq("id", id)
      .eq("company_id", companyId);

    if (error) {
      alert("Não foi possível excluir o orçamento.");
      console.error(error);
      return;
    }

    await carregarDados();
  }

  function nomeCliente(id: string) {
    return clientes.find((cliente) => cliente.id === id)?.name ?? "Cliente";
  }

  async function gerarPdf(orcamento: Orcamento) {
    // Abre a janela imediatamente para evitar bloqueio do navegador.
    const janela = window.open("", "_blank");

    if (!janela) {
      alert("O navegador bloqueou a janela do PDF. Permita pop-ups para este site e tente novamente.");
      return;
    }

    janela.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Orçamento | Agendix</title>
          <style>
            * { box-sizing: border-box; }
            body { margin: 0; padding: 32px; color: #1e293b; font-family: Arial, Helvetica, sans-serif; background: #f1f5f9; }
            .document { max-width: 850px; margin: 0 auto; padding: 42px; background: #fff; border-radius: 12px; }
            .top { display: flex; justify-content: space-between; gap: 20px; align-items: flex-start; padding-bottom: 24px; border-bottom: 3px solid #10b981; }
            .brand { color: #101c35; font-size: 30px; font-weight: 800; letter-spacing: -1px; }
            .brand span { color: #10b981; }
            .muted { color: #64748b; font-size: 12px; }
            h1 { margin: 30px 0 8px; color: #101c35; font-size: 25px; }
            h2 { margin: 26px 0 12px; color: #101c35; font-size: 14px; text-transform: uppercase; letter-spacing: .06em; }
            .meta { text-align: right; font-size: 12px; line-height: 1.8; }
            .client { margin-top: 24px; padding: 16px; border: 1px solid #e2e8f0; border-radius: 8px; }
            .client strong { display: block; margin-bottom: 5px; color: #101c35; }
            .description { line-height: 1.6; white-space: pre-wrap; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
            th { padding: 12px 10px; color: #475569; background: #f8fafc; text-align: left; }
            td { padding: 13px 10px; border-bottom: 1px solid #e2e8f0; }
            .right { text-align: right; }
            .total { display: flex; justify-content: flex-end; margin-top: 18px; }
            .total div { min-width: 230px; padding: 16px; color: #fff; background: #101c35; border-radius: 8px; }
            .total span { display: block; color: #cbd5e1; font-size: 12px; }
            .total strong { display: block; margin-top: 5px; color: #6ee7b7; font-size: 23px; }
            .notes { padding: 14px; background: #f8fafc; border-radius: 8px; line-height: 1.6; white-space: pre-wrap; }
            .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 75px; text-align: center; font-size: 12px; }
            .line { padding-top: 9px; border-top: 1px solid #94a3b8; }
            .actions { max-width: 850px; margin: 18px auto; text-align: center; }
            button { padding: 12px 22px; color: white; background: #059669; border: 0; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; }
            @media print { body { padding: 0; background: white; } .document { max-width: none; padding: 12mm; border-radius: 0; } .actions { display: none; } }
            @media (max-width: 600px) { body { padding: 10px; } .document { padding: 22px; } .top { flex-direction: column; } .meta { text-align: left; } .signatures { gap: 18px; } }
          </style>
        </head>
        <body>
          <div class="actions"><button onclick="window.print()">Imprimir / Salvar como PDF</button></div>
          <main class="document" id="documento"><p>Carregando orçamento...</p></main>
        </body>
      </html>
    `);
    janela.document.close();

    const { data: itensBanco, error } = await supabase
      .from("quote_items")
      .select("description, quantity, unit_price")
      .eq("quote_id", orcamento.id)
      .order("created_at");

    if (error) {
      console.error("Erro ao carregar itens para o PDF:", error);
      janela.close();
      alert("Não foi possível carregar os itens deste orçamento.");
      return;
    }

    const cliente = escaparHTML(nomeCliente(orcamento.customer_id));
    const tituloPdf = escaparHTML(orcamento.title);
    const descricaoPdf = escaparHTML(orcamento.description ?? "");
    const observacoesPdf = escaparHTML(orcamento.notes ?? "");
    const statusPdf = escaparHTML(statusLabels[orcamento.status] ?? orcamento.status);
    const dataEmissao = new Date(orcamento.created_at).toLocaleDateString("pt-BR");
    const dataValidade = orcamento.valid_until
      ? new Date(`${orcamento.valid_until}T12:00:00`).toLocaleDateString("pt-BR")
      : "Não definida";

    const linhas = (itensBanco ?? []).map((item) => {
      const quantidade = Number(item.quantity);
      const valorUnitario = Number(item.unit_price);
      const subtotal = quantidade * valorUnitario;
      return `
        <tr>
          <td>${escaparHTML(item.description)}</td>
          <td class="right">${quantidade.toLocaleString("pt-BR")}</td>
          <td class="right">${moeda(valorUnitario)}</td>
          <td class="right">${moeda(subtotal)}</td>
        </tr>
      `;
    }).join("");

    janela.document.getElementById("documento")!.innerHTML = `
      <header class="top">
        <div>
          <div class="brand">agendix<span>.</span></div>
          <div class="muted">Gestão inteligente de negócios</div>
        </div>
        <div class="meta">
          <strong>ORÇAMENTO Nº ${escaparHTML(orcamento.id.slice(0, 8).toUpperCase())}</strong><br />
          Emissão: ${dataEmissao}<br />
          Validade: ${dataValidade}<br />
          Status: ${statusPdf}
        </div>
      </header>
      <h1>${tituloPdf}</h1>
      <section class="client">
        <strong>PROPOSTA PARA</strong>
        ${cliente}
      </section>
      ${descricaoPdf ? `<section><h2>Descrição do serviço</h2><div class="description">${descricaoPdf}</div></section>` : ""}
      <section>
        <h2>Serviços e materiais</h2>
        <table>
          <thead><tr><th>Descrição</th><th class="right">Qtd.</th><th class="right">Valor unit.</th><th class="right">Subtotal</th></tr></thead>
          <tbody>${linhas || `<tr><td colspan="4">Nenhum item cadastrado.</td></tr>`}</tbody>
        </table>
        <div class="total"><div><span>VALOR TOTAL</span><strong>${moeda(Number(orcamento.total_amount))}</strong></div></div>
      </section>
      ${observacoesPdf ? `<section><h2>Condições e observações</h2><div class="notes">${observacoesPdf}</div></section>` : ""}
      <div class="signatures">
        <div class="line">Assinatura do responsável</div>
        <div class="line">Assinatura do cliente</div>
      </div>
    `;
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
          {menu.map(([icon, label, href]) => (
            <Link
              key={label}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                href === "/orcamentos"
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
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Orçamentos
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Crie propostas e acompanhe os valores dos seus serviços.
            </p>
          </div>

          <button
            onClick={abrirNovoOrcamento}
            disabled={clientes.length === 0}
            className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Novo orçamento
          </button>
        </header>

        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total de orçamentos", value: orcamentos.length },
            {
              label: "Pendentes",
              value: orcamentos.filter((o) => o.status === "pending").length,
            },
            {
              label: "Aprovados",
              value: orcamentos.filter((o) => o.status === "approved").length,
            },
            {
              label: "Valor aprovado",
              value: moeda(
                orcamentos
                  .filter((o) => o.status === "approved")
                  .reduce((soma, o) => soma + Number(o.total_amount), 0)
              ),
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="mt-4 text-2xl font-bold text-slate-900">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {erro && !modalAberto && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {erro}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h3 className="font-bold text-slate-900">Todos os orçamentos</h3>
            <p className="mt-1 text-xs text-slate-400">
              Clique em visualizar para consultar ou editar uma proposta.
            </p>
          </div>

          {carregando ? (
            <p className="p-10 text-center text-sm text-slate-400">
              Carregando orçamentos...
            </p>
          ) : orcamentos.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-4xl">📋</p>
              <p className="mt-3 font-semibold text-slate-700">
                Nenhum orçamento cadastrado
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Clique em Novo orçamento para criar sua primeira proposta.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Orçamento</th>
                    <th className="px-5 py-4 font-semibold">Cliente</th>
                    <th className="px-5 py-4 font-semibold">Valor</th>
                    <th className="px-5 py-4 font-semibold">Validade</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {orcamentos.map((orcamento) => (
                    <tr key={orcamento.id} className="border-t border-slate-100">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {orcamento.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {new Date(orcamento.created_at).toLocaleDateString("pt-BR")}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {nomeCliente(orcamento.customer_id)}
                      </td>

                      <td className="px-5 py-4 font-semibold">
                        {moeda(Number(orcamento.total_amount))}
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {orcamento.valid_until
                          ? new Date(`${orcamento.valid_until}T12:00:00`).toLocaleDateString("pt-BR")
                          : "Não definida"}
                      </td>

                      <td className="px-5 py-4">
                        <select
                          value={orcamento.status}
                          onChange={(e) => alterarStatus(orcamento.id, e.target.value)}
                          className={`rounded-full px-3 py-2 text-xs font-semibold outline-none ${statusColors[orcamento.status] ?? "bg-slate-100"}`}
                        >
                          {Object.entries(statusLabels).map(([valor, label]) => (
                            <option key={valor} value={valor}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => abrirEdicao(orcamento)}
                            className="font-medium text-blue-600 hover:text-blue-800"
                          >
                            Visualizar / editar
                          </button>

                          <button
                            onClick={() => gerarPdf(orcamento)}
                            className="font-medium text-emerald-600 hover:text-emerald-800"
                          >
                            Gerar PDF
                          </button>

                          <button
                            onClick={() => excluirOrcamento(orcamento.id)}
                            className="font-medium text-red-500 hover:text-red-700"
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <footer className="mt-10 text-center text-xs text-slate-400">
          Agendix · Plataforma de gestão comercial
        </footer>
      </section>

      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-6 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {orcamentoEditando ? "Visualizar / editar orçamento" : "Novo orçamento"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Consulte ou altere os dados e os itens desta proposta.
                </p>
              </div>

              <button
                onClick={() => {
                  setModalAberto(false);
                  limparFormulario();
                }}
                className="rounded-lg px-3 py-2 text-xl text-slate-400 hover:bg-slate-100"
                aria-label="Fechar formulário"
              >
                ×
              </button>
            </div>

            {erro && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {erro}
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Cliente *
                <p className="mt-1 text-xs font-normal text-slate-400">
                  Selecione o cliente desta proposta.
                </p>
                <select
                  value={clienteId}
                  onChange={(e) => setClienteId(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-normal outline-none focus:border-emerald-500"
                >
                  <option value="">Selecione um cliente</option>
                  {clientes.map((cliente) => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-medium text-slate-700">
                Título do orçamento *
                <p className="mt-1 text-xs font-normal text-slate-400">
                  Nome para identificar a proposta.
                </p>
                <input
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex.: Reforma de banco automotivo"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 font-normal outline-none focus:border-emerald-500"
                />
              </label>

              <label className="text-sm font-medium text-slate-700">
                Validade da proposta
                <p className="mt-1 text-xs font-normal text-slate-400">
                  Último dia em que a proposta poderá ser aceita.
                </p>
                <input
                  type="date"
                  value={validade}
                  onChange={(e) => setValidade(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 font-normal outline-none focus:border-emerald-500"
                />
              </label>

              <label className="text-sm font-medium text-slate-700">
                Descrição
                <p className="mt-1 text-xs font-normal text-slate-400">
                  Resuma o trabalho que será realizado.
                </p>
                <input
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex.: Reforma completa dos bancos"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 font-normal outline-none focus:border-emerald-500"
                />
              </label>
            </div>

            <div className="mt-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-slate-900">
                    Serviços e materiais
                  </h4>
                  <p className="mt-1 text-xs text-slate-400">
                    Altere os itens, quantidades e preços. O total será recalculado.
                  </p>
                </div>

                <button
                  onClick={adicionarItem}
                  className="text-sm font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  + Adicionar item
                </button>
              </div>

              <div className="space-y-4">
                {itens.map((item, index) => (
                  <div
                    key={item.id ?? `novo-${index}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-700">
                        Item {index + 1}
                      </p>
                      <button
                        onClick={() => removerItem(index)}
                        disabled={itens.length === 1}
                        className="text-sm font-medium text-red-500 hover:text-red-700 disabled:opacity-30"
                      >
                        Remover
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px_150px]">
                      <label className="text-xs font-semibold text-slate-600">
                        Serviço ou material
                        <input
                          value={item.description}
                          onChange={(e) =>
                            atualizarItem(index, "description", e.target.value)
                          }
                          placeholder="Ex.: Mão de obra"
                          className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-emerald-500"
                        />
                      </label>

                      <label className="text-xs font-semibold text-slate-600">
                        Quantidade
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={item.quantity}
                          onChange={(e) =>
                            atualizarItem(index, "quantity", e.target.value)
                          }
                          className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-emerald-500"
                        />
                      </label>

                      <label className="text-xs font-semibold text-slate-600">
                        Valor por unidade (R$)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) =>
                            atualizarItem(index, "unit_price", e.target.value)
                          }
                          className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-emerald-500"
                        />
                      </label>
                    </div>

                    <div className="mt-3 border-t border-slate-100 pt-3 text-right text-sm">
                      <span className="text-slate-500">Subtotal: </span>
                      <span className="font-semibold text-slate-800">
                        {moeda(item.quantity * item.unit_price)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <label className="mt-6 block text-sm font-medium text-slate-700">
              Observações
              <p className="mt-1 text-xs font-normal text-slate-400">
                Condições de pagamento, prazo, garantia e outros detalhes.
              </p>
              <textarea
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                rows={3}
                placeholder="Ex.: 50% na entrada e restante na entrega."
                className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 font-normal outline-none focus:border-emerald-500"
              />
            </label>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
              <div>
                <p className="text-sm text-slate-500">Valor total da proposta</p>
                <p className="text-2xl font-bold text-emerald-600">
                  {moeda(total)}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Soma de todos os serviços e materiais.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setModalAberto(false);
                    limparFormulario();
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>

                <button
                  onClick={salvarOrcamento}
                  disabled={salvando}
                  className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {salvando
                    ? "Salvando..."
                    : orcamentoEditando
                      ? "Salvar alterações"
                      : "Salvar orçamento"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
