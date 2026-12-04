import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";
import { hojeSP } from "../dominio.js";
import { gerarXlsx } from "../utils/xlsx.js";

const router = Router();
router.use(autenticar);

// Datas gravadas com o fuso da sessão do banco voltam para o horário de Brasília (mesmo padrão dos relatórios)
const LOCAL = (coluna) => `to_char((${coluna} AT TIME ZONE current_setting('TimeZone')) AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI:SS')`;

const ROTULO_TIPO_VENDA = { a_vista: "À vista", fiado: "A prazo" };
const ROTULO_STATUS = { aberto: "Em aberto", parcial: "Pago em parte", quitado: "Quitado", cancelado: "Cancelada" };
const ROTULO_ITEM = { material: "Material", servico: "Serviço", locacao: "Locação de máquina" };
const ROTULO_CATEGORIA = {
  combustivel: "Combustível", manutencao: "Manutenção", funcionarios: "Funcionários",
  pecas: "Peças", materiais: "Materiais", impostos: "Impostos e taxas", outros: "Outros"
};
const ROTULO_FORMA = { pix: "Pix", dinheiro: "Dinheiro", transferencia: "Transferência", cartao: "Cartão" };
const ROTULO_CADASTRO = { equipamento: "Equipamento", funcionario: "Funcionário", material: "Material" };
const ROTULO_UNIDADE = { un: "un", m3: "m³", t: "t", viagem: "viagem", hora: "hora", diaria: "diária", mes: "mês", servico: "serviço" };

const num = (v) => Number(v || 0);
const soma = (lista, campo) => Math.round(lista.reduce((t, x) => t + num(x[campo]), 0) * 100) / 100;

// GET /backup/planilha — baixa um .xlsx com TUDO que o comerciante registrou (backup manual)
router.get("/backup/planilha", async (req, res) => {
  const u = req.usuarioId;
  try {
    const [vendas, itens, pagamentos, gastos, clientes, produtos] = await Promise.all([
      pool.query(
        `SELECT v.id, ${LOCAL("v.data_venda")} AS data, c.nome AS cliente, c.telefone, v.tipo, v.status, v.valor_total,
                COALESCE((SELECT SUM(p.valor) FROM pagamentos p WHERE p.venda_id = v.id), 0) AS total_pago,
                to_char(v.data_vencimento, 'YYYY-MM-DD') AS vencimento, v.local_entrega, v.observacao
         FROM vendas v JOIN clientes c ON c.id = v.cliente_id
         WHERE v.usuario_id = $1 ORDER BY v.data_venda, v.id`, [u]),
      pool.query(
        `SELECT v.id AS venda_id, ${LOCAL("v.data_venda")} AS data, c.nome AS cliente, v.status,
                pr.nome AS item, pr.tipo, pr.unidade, iv.quantidade, iv.preco_unitario, iv.de_obra
         FROM itens_venda iv
         JOIN vendas v ON v.id = iv.venda_id
         JOIN clientes c ON c.id = v.cliente_id
         JOIN produtos pr ON pr.id = iv.produto_id
         WHERE v.usuario_id = $1 ORDER BY v.data_venda, v.id, iv.id`, [u]),
      pool.query(
        `SELECT p.id, p.venda_id, ${LOCAL("p.data_pagamento")} AS data, c.nome AS cliente, p.valor, p.forma_pagamento, v.status
         FROM pagamentos p
         JOIN vendas v ON v.id = p.venda_id
         JOIN clientes c ON c.id = v.cliente_id
         WHERE v.usuario_id = $1 ORDER BY p.data_pagamento, p.id`, [u]),
      pool.query(
        `SELECT d.id, to_char(d.data_despesa, 'YYYY-MM-DD') AS data, d.descricao, d.categoria, d.valor, d.forma_pagamento,
                ca.nome AS vinculo_nome, ca.tipo AS vinculo_tipo, d.observacao
         FROM despesas d LEFT JOIN cadastros ca ON ca.id = d.cadastro_id
         WHERE d.usuario_id = $1 ORDER BY d.data_despesa, d.id`, [u]),
      pool.query(
        `SELECT c.id, c.nome, c.telefone, c.endereco, c.cpf_cnpj, c.ativo,
                COALESCE((SELECT SUM(v.valor_total - COALESCE((SELECT SUM(p.valor) FROM pagamentos p WHERE p.venda_id = v.id), 0))
                          FROM vendas v
                          WHERE v.cliente_id = c.id AND v.tipo = 'fiado' AND v.status IN ('aberto', 'parcial')), 0) AS saldo_devedor
         FROM clientes c WHERE c.usuario_id = $1 ORDER BY c.nome`, [u]),
      pool.query(
        `SELECT id, nome, tipo, unidade, preco, quantidade_estoque, estoque_minimo, controla_estoque, ativo
         FROM produtos WHERE usuario_id = $1 ORDER BY nome`, [u])
    ]);

    // ---------- Resumo ----------
    const vendasValidas = vendas.rows.filter((v) => v.status !== "cancelado");
    const totalVendido = soma(vendasValidas, "valor_total");
    // Dinheiro recebido = vendas à vista + pagamentos de vendas a prazo (mesma regra do balanço do Financeiro)
    const recebidoVista = soma(vendasValidas.filter((v) => v.tipo === "a_vista"), "valor_total");
    const recebidoPrazo = soma(pagamentos.rows.filter((p) => p.status !== "cancelado"), "valor");
    const totalRecebido = Math.round((recebidoVista + recebidoPrazo) * 100) / 100;
    const totalGasto = soma(gastos.rows, "valor");
    const aReceber = soma(clientes.rows, "saldo_devedor");

    const gastosPorCategoria = {};
    for (const g of gastos.rows) gastosPorCategoria[g.categoria] = (gastosPorCategoria[g.categoria] || 0) + num(g.valor);

    const resumoLinhas = [
      ["Planilha gerada em", hojeSP().split("-").reverse().join("/"), ""],
      ["", "", ""],
      ["VENDAS E RECEBIMENTOS", "", ""],
      ["Total vendido (sem canceladas)", totalVendido, `${vendasValidas.length} vendas`],
      ["Total recebido (à vista + pagamentos)", totalRecebido, ""],
      ["Ainda a receber dos clientes", aReceber, ""],
      ["", "", ""],
      ["GASTOS", "", ""],
      ["Total gasto", totalGasto, `${gastos.rows.length} lançamentos`],
      ...Object.entries(gastosPorCategoria)
        .sort((a, b) => b[1] - a[1])
        .map(([cat, v]) => [`   ${ROTULO_CATEGORIA[cat] || cat}`, Math.round(v * 100) / 100, ""]),
      ["", "", ""],
      ["RESULTADO", "", ""],
      [{ v: "Recebido − Gasto (saldo)", negrito: true }, { v: Math.round((totalRecebido - totalGasto) * 100) / 100, negrito: true }, ""]
    ];
    // Na coluna "Valor" os números viram R$; a data de geração, por ser texto, aparece como está
    const abaResumo = {
      nome: "Resumo",
      colunas: [{ titulo: "Item", largura: 44 }, { titulo: "Valor", tipo: "moeda", largura: 20 }, { titulo: "Observação", largura: 22 }],
      linhas: resumoLinhas
    };

    const abas = [
      abaResumo,
      {
        nome: "Vendas",
        colunas: [
          { titulo: "Nº", tipo: "numero", largura: 7 }, { titulo: "Data", tipo: "datahora", largura: 18 },
          { titulo: "Cliente", largura: 28 }, { titulo: "Telefone", largura: 16 }, { titulo: "Pagamento", largura: 12 },
          { titulo: "Situação", largura: 15 }, { titulo: "Valor total", tipo: "moeda", largura: 15 },
          { titulo: "Já pago", tipo: "moeda", largura: 15 }, { titulo: "Falta pagar", tipo: "moeda", largura: 15 },
          { titulo: "Vencimento", tipo: "data", largura: 13 }, { titulo: "Local de entrega", largura: 28 }, { titulo: "Observação", largura: 30 }
        ],
        linhas: vendas.rows.map((v) => [
          v.id, v.data, v.cliente, v.telefone, ROTULO_TIPO_VENDA[v.tipo] || v.tipo, ROTULO_STATUS[v.status] || v.status,
          num(v.valor_total), num(v.total_pago),
          v.status === "cancelado" ? 0 : Math.round((num(v.valor_total) - num(v.total_pago)) * 100) / 100,
          v.vencimento, v.local_entrega, v.observacao
        ])
      },
      {
        nome: "Itens vendidos",
        colunas: [
          { titulo: "Venda nº", tipo: "numero", largura: 10 }, { titulo: "Data", tipo: "datahora", largura: 18 },
          { titulo: "Cliente", largura: 28 }, { titulo: "Situação da venda", largura: 17 }, { titulo: "Item", largura: 28 },
          { titulo: "Tipo", largura: 18 }, { titulo: "Unidade", largura: 10 }, { titulo: "Quantidade", tipo: "numero", largura: 12 },
          { titulo: "Preço unitário", tipo: "moeda", largura: 15 }, { titulo: "Subtotal", tipo: "moeda", largura: 15 },
          { titulo: "Retirado em obra?", largura: 17 }
        ],
        linhas: itens.rows.map((i) => [
          i.venda_id, i.data, i.cliente, ROTULO_STATUS[i.status] || i.status, i.item, ROTULO_ITEM[i.tipo] || i.tipo,
          ROTULO_UNIDADE[i.unidade] || i.unidade, num(i.quantidade), num(i.preco_unitario),
          Math.round(num(i.quantidade) * num(i.preco_unitario) * 100) / 100, i.de_obra ? "Sim" : "Não"
        ])
      },
      {
        nome: "Pagamentos recebidos",
        colunas: [
          { titulo: "Nº", tipo: "numero", largura: 7 }, { titulo: "Venda nº", tipo: "numero", largura: 10 },
          { titulo: "Data", tipo: "datahora", largura: 18 }, { titulo: "Cliente", largura: 28 },
          { titulo: "Valor", tipo: "moeda", largura: 15 }, { titulo: "Forma", largura: 15 }
        ],
        linhas: pagamentos.rows.map((p) => [p.id, p.venda_id, p.data, p.cliente, num(p.valor), ROTULO_FORMA[p.forma_pagamento] || ""])
      },
      {
        nome: "Gastos",
        colunas: [
          { titulo: "Nº", tipo: "numero", largura: 7 }, { titulo: "Data", tipo: "data", largura: 13 },
          { titulo: "Descrição", largura: 36 }, { titulo: "Tipo de gasto", largura: 18 }, { titulo: "Valor", tipo: "moeda", largura: 15 },
          { titulo: "Como pagou", largura: 15 }, { titulo: "Equipamento / funcionário / material", largura: 34 }, { titulo: "Observação", largura: 30 }
        ],
        linhas: gastos.rows.map((g) => [
          g.id, g.data, g.descricao, ROTULO_CATEGORIA[g.categoria] || g.categoria, num(g.valor), ROTULO_FORMA[g.forma_pagamento] || "",
          g.vinculo_nome ? `${g.vinculo_nome} (${ROTULO_CADASTRO[g.vinculo_tipo] || g.vinculo_tipo})` : "", g.observacao
        ])
      },
      {
        nome: "Clientes",
        colunas: [
          { titulo: "Nº", tipo: "numero", largura: 7 }, { titulo: "Nome", largura: 30 }, { titulo: "Telefone", largura: 16 },
          { titulo: "Endereço", largura: 34 }, { titulo: "CPF/CNPJ", largura: 20 }, { titulo: "Ativo?", largura: 9 },
          { titulo: "Saldo devedor", tipo: "moeda", largura: 16 }
        ],
        linhas: clientes.rows.map((c) => [c.id, c.nome, c.telefone, c.endereco, c.cpf_cnpj, c.ativo === false ? "Não" : "Sim", num(c.saldo_devedor)])
      },
      {
        nome: "Itens do catálogo",
        colunas: [
          { titulo: "Nº", tipo: "numero", largura: 7 }, { titulo: "Nome", largura: 30 }, { titulo: "Tipo", largura: 18 },
          { titulo: "Unidade", largura: 10 }, { titulo: "Preço", tipo: "moeda", largura: 15 },
          { titulo: "Estoque atual", tipo: "numero", largura: 14 }, { titulo: "Estoque mínimo", tipo: "numero", largura: 15 },
          { titulo: "Controla estoque?", largura: 17 }, { titulo: "Ativo?", largura: 9 }
        ],
        linhas: produtos.rows.map((p) => [
          p.id, p.nome, ROTULO_ITEM[p.tipo] || p.tipo, ROTULO_UNIDADE[p.unidade] || p.unidade, num(p.preco),
          p.controla_estoque ? num(p.quantidade_estoque) : "", p.controla_estoque ? num(p.estoque_minimo) : "",
          p.controla_estoque ? "Sim" : "Não", p.ativo === false ? "Não" : "Sim"
        ])
      }
    ];

    const arquivo = gerarXlsx(abas);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="sgcc-backup-${hojeSP()}.xlsx"`);
    res.setHeader("Cache-Control", "no-store");
    return res.send(arquivo);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao gerar a planilha de backup." });
  }
});

export default router;
