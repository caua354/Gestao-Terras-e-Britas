import { useEffect, useMemo, useState } from "react";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import Confirmar from "../components/Confirmar";
import Icone from "../components/Icone";
import { listarProdutos, criarProduto, atualizarProduto, alternarAtivo, excluirProduto } from "../services/produtos";
import {
  TIPOS, UNIDADES, UNIDADES_POR_TIPO, UNIDADE_PADRAO, tipoInfo, unidadeInfo,
  quantidadeComUnidade, precoPorUnidade, simboloUnidade
} from "../utils/formatar";

const FORM_VAZIO = {
  tipo: "material", nome: "", unidade: "m3", preco: "",
  quantidade_estoque: "", estoque_minimo: "5", capacidade: "", descricao: "", foto_url: ""
};

const paraNumero = (v) => Number(String(v).replace(",", "."));

export default function Produtos() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const [tentou, setTentou] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [busca, setBusca] = useState("");
  const [confirmacao, setConfirmacao] = useState(null); // { acao: "excluir" | "desativar", item }

  async function carregar() {
    try {
      setItens(await listarProdutos());
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const controlaEstoque = form.tipo === "material";
  const unidade = unidadeInfo(form.unidade);

  // Validação na própria tela: o botão só envia quando está tudo certo
  const erros = useMemo(() => {
    const e = {};
    if (!form.nome.trim()) e.nome = "Escreva o nome do item.";
    if (form.preco === "" || Number.isNaN(paraNumero(form.preco)) || paraNumero(form.preco) < 0) {
      e.preco = "Informe o preço. Use 0 se o valor for “sob consulta”.";
    }
    if (controlaEstoque) {
      const qtd = paraNumero(form.quantidade_estoque);
      if (form.quantidade_estoque === "" || Number.isNaN(qtd) || qtd < 0) e.quantidade_estoque = "Informe quanto tem em estoque (pode ser 0).";
      else if (unidade.inteira && !Number.isInteger(qtd)) e.quantidade_estoque = `Em ${unidade.plural}, use número inteiro.`;
      const min = paraNumero(form.estoque_minimo);
      if (form.estoque_minimo === "" || Number.isNaN(min) || min < 0) e.estoque_minimo = "Informe o mínimo (pode ser 0).";
      else if (unidade.inteira && !Number.isInteger(min)) e.estoque_minimo = `Em ${unidade.plural}, use número inteiro.`;
      if (form.capacidade !== "" && !(paraNumero(form.capacidade) > 0)) e.capacidade = "A capacidade precisa ser maior que zero.";
    }
    return e;
  }, [form, controlaEstoque, unidade]);

  function atualizar(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }));
  }

  function escolherTipo(tipo) {
    setForm((atual) => ({
      ...atual,
      tipo,
      unidade: UNIDADES_POR_TIPO[tipo].includes(atual.unidade) ? atual.unidade : UNIDADE_PADRAO[tipo]
    }));
  }

  function abrirNovo() {
    setErro("");
    setSucesso("");
    setEditandoId(null);
    setForm(FORM_VAZIO);
    setTentou(false);
    setMostrarForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function iniciarEdicao(item) {
    setErro("");
    setSucesso("");
    setEditandoId(item.id);
    setTentou(false);
    setForm({
      tipo: item.tipo,
      nome: item.nome,
      unidade: item.unidade,
      preco: String(item.preco),
      quantidade_estoque: item.controla_estoque ? String(Number(item.quantidade_estoque)) : "",
      estoque_minimo: item.controla_estoque ? String(Number(item.estoque_minimo)) : "5",
      capacidade: item.capacidade ? String(Number(item.capacidade)) : "",
      descricao: item.descricao || "",
      foto_url: item.foto_url || ""
    });
    setMostrarForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function fecharForm() {
    setMostrarForm(false);
    setEditandoId(null);
    setForm(FORM_VAZIO);
    setTentou(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setSucesso("");
    setTentou(true);
    if (Object.keys(erros).length > 0) {
      setErro("Confira os campos marcados em vermelho.");
      return;
    }

    const payload = {
      tipo: form.tipo,
      nome: form.nome.trim(),
      unidade: form.unidade,
      preco: paraNumero(form.preco),
      controla_estoque: controlaEstoque,
      quantidade_estoque: controlaEstoque ? paraNumero(form.quantidade_estoque) : 0,
      estoque_minimo: controlaEstoque ? paraNumero(form.estoque_minimo) : 0,
      capacidade: controlaEstoque && form.capacidade !== "" ? paraNumero(form.capacidade) : null,
      descricao: form.descricao.trim() || null,
      foto_url: form.foto_url.trim() || null
    };

    setEnviando(true);
    try {
      if (editandoId) {
        await atualizarProduto(editandoId, payload);
        setSucesso(`“${payload.nome}” foi atualizado.`);
      } else {
        await criarProduto(payload);
        setSucesso(`“${payload.nome}” foi cadastrado e já aparece no catálogo.`);
      }
      fecharForm();
      await carregar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarAcao() {
    const { acao, item } = confirmacao;
    setConfirmacao(null);
    setErro("");
    setSucesso("");
    try {
      if (acao === "excluir") {
        await excluirProduto(item.id);
        setSucesso(`“${item.nome}” foi excluído.`);
      } else {
        await alternarAtivo(item.id, !item.ativo);
        setSucesso(item.ativo ? `“${item.nome}” foi desativado e saiu do catálogo.` : `“${item.nome}” voltou para o catálogo.`);
      }
      await carregar();
    } catch (err) {
      setErro(err.message);
    }
  }

  const visiveis = itens.filter((i) => {
    if (filtroTipo !== "todos" && i.tipo !== filtroTipo) return false;
    return !busca.trim() || i.nome.toLowerCase().includes(busca.trim().toLowerCase());
  });

  return (
    <Layout>
      <CabecalhoPagina icone="itens" titulo="Catálogo de vendas" subtitulo="Só o que gera receita: materiais, serviços e locação de máquinas cobrados dos clientes. Máquinas e equipamentos da empresa ficam em Frota e recursos.">
        {!mostrarForm && (
          <button type="button" className="btn btn-primario" onClick={abrirNovo}>
            <Icone nome="mais" tamanho={22} /> Novo item
          </button>
        )}
      </CabecalhoPagina>

      <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
      {!mostrarForm && <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>}

      {mostrarForm && (
        <form onSubmit={handleSubmit} className="card" noValidate>
          <h2>{editandoId ? "Editar item" : "Novo item"}</h2>

          <h3 style={{ marginTop: 0 }}>1. O que você vai cadastrar?</h3>
          <div className="seletor-tipo" role="radiogroup" aria-label="Tipo de item">
            {TIPOS.map((t) => (
              <button
                key={t.valor}
                type="button"
                role="radio"
                aria-checked={form.tipo === t.valor}
                className="opcao-tipo"
                onClick={() => escolherTipo(t.valor)}
              >
                <Icone nome={t.icone} tamanho={34} />
                <strong>{t.nome}</strong>
                <span>{t.ajuda}</span>
              </button>
            ))}
          </div>

          {form.tipo === "locacao" && (
            <p className="microcopy">Cadastre aqui os serviços de locação cobrados do cliente (ex: valor da hora ou diária para venda).</p>
          )}

          <h3>2. Dados do item</h3>
          <div className="form-grid">
            <Campo rotulo="Nome" obrigatorio erro={tentou ? erros.nome : ""}>
              <input className="input" value={form.nome} onChange={(e) => atualizar("nome", e.target.value)} placeholder={form.tipo === "material" ? "Ex.: Terra vermelha" : form.tipo === "servico" ? "Ex.: Terraplanagem" : "Ex.: Retroescavadeira"} aria-invalid={tentou && !!erros.nome} />
            </Campo>
            <Campo rotulo="Vendido por" obrigatorio dica="Como o cliente compra: por m³, viagem, hora…">
              <select className="input" value={form.unidade} onChange={(e) => atualizar("unidade", e.target.value)}>
                {UNIDADES.filter((u) => UNIDADES_POR_TIPO[form.tipo].includes(u.valor)).map((u) => (
                  <option key={u.valor} value={u.valor}>{u.nome}</option>
                ))}
              </select>
            </Campo>
            <Campo rotulo="Preço (R$)" obrigatorio erro={tentou ? erros.preco : ""} dica={`Preço por ${simboloUnidade(form.unidade)}. Use 0 para “sob consulta”.`}>
              <input className="input" type="number" inputMode="decimal" step="0.01" min="0" value={form.preco} onChange={(e) => atualizar("preco", e.target.value)} aria-invalid={tentou && !!erros.preco} />
            </Campo>
          </div>

          {controlaEstoque && (
            <>
              <h3>3. Estoque</h3>
              <div className="form-grid">
                <Campo rotulo="Quanto tem agora" obrigatorio sufixo={simboloUnidade(form.unidade)} erro={tentou ? erros.quantidade_estoque : ""}>
                  <input className="input com-sufixo" type="number" inputMode="decimal" step={unidade.inteira ? "1" : "0.01"} min="0" value={form.quantidade_estoque} onChange={(e) => atualizar("quantidade_estoque", e.target.value)} aria-invalid={tentou && !!erros.quantidade_estoque} />
                </Campo>
                <Campo rotulo="Avisar quando chegar em" obrigatorio sufixo={simboloUnidade(form.unidade)} erro={tentou ? erros.estoque_minimo : ""} dica="Estoque mínimo: abaixo disso o sistema avisa.">
                  <input className="input com-sufixo" type="number" inputMode="decimal" step={unidade.inteira ? "1" : "0.01"} min="0" value={form.estoque_minimo} onChange={(e) => atualizar("estoque_minimo", e.target.value)} aria-invalid={tentou && !!erros.estoque_minimo} />
                </Campo>
                <Campo rotulo="Capacidade do pátio" sufixo={simboloUnidade(form.unidade)} erro={tentou ? erros.capacidade : ""} dica="Opcional. Quanto cabe no máximo; deixa a pilha do estoque mais fiel.">
                  <input className="input com-sufixo" type="number" inputMode="decimal" step="0.01" min="0" value={form.capacidade} onChange={(e) => atualizar("capacidade", e.target.value)} aria-invalid={tentou && !!erros.capacidade} />
                </Campo>
              </div>
            </>
          )}

          <h3>{controlaEstoque ? "4." : "3."} Para o catálogo</h3>
          <div className="form-grid">
            <Campo rotulo="Descrição" dica="Aparece para o cliente no catálogo.">
              <input className="input" value={form.descricao} onChange={(e) => atualizar("descricao", e.target.value)} placeholder="Ex.: Entrega por caminhão basculante" />
            </Campo>
            <Campo rotulo="Endereço da foto" dica="Opcional. Cole o link (URL) de uma imagem.">
              <input className="input" value={form.foto_url} onChange={(e) => atualizar("foto_url", e.target.value)} placeholder="https://..." />
            </Campo>
          </div>

          <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

          <div className="acoes">
            <button type="submit" className="btn btn-primario" disabled={enviando}>
              <Icone nome="check" tamanho={22} /> {enviando ? "Salvando…" : editandoId ? "Salvar alterações" : "Cadastrar item"}
            </button>
            <button type="button" className="btn" onClick={fecharForm}>Cancelar</button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="barra-filtros">
          <div className="busca">
            <Icone nome="busca" tamanho={22} />
            <input className="input" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar pelo nome…" aria-label="Buscar item pelo nome" />
          </div>
          <div className="chips" role="group" aria-label="Filtrar por tipo">
            <button type="button" className="chip" aria-pressed={filtroTipo === "todos"} onClick={() => setFiltroTipo("todos")}>Todos</button>
            {TIPOS.map((t) => (
              <button key={t.valor} type="button" className="chip" aria-pressed={filtroTipo === t.valor} onClick={() => setFiltroTipo(t.valor)}>{t.plural}</button>
            ))}
          </div>
        </div>

        {carregando ? (
          <Carregando texto="Carregando os itens…" />
        ) : itens.length === 0 ? (
          <EstadoVazio icone="itens" titulo="Nenhum item cadastrado ainda" texto="Cadastre o primeiro material, serviço ou máquina. Eles aparecem automaticamente no catálogo para os clientes.">
            <button type="button" className="btn btn-primario" onClick={abrirNovo}><Icone nome="mais" tamanho={22} /> Cadastrar o primeiro item</button>
          </EstadoVazio>
        ) : visiveis.length === 0 ? (
          <EstadoVazio icone="busca" titulo="Nada encontrado" texto="Tente outro nome ou escolha “Todos” nos filtros." />
        ) : (
          <div className="tabela-wrap">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="num">Preço</th>
                  <th className="num">Em estoque</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {visiveis.map((p) => (
                  <tr key={p.id} className={p.ativo ? "" : "linha-inativa"}>
                    <td>
                      <div className="celula-item">
                        <Icone nome={tipoInfo(p.tipo).icone} tamanho={28} />
                        <div>
                          <strong>{p.nome}</strong>
                          <small>{tipoInfo(p.tipo).nome}</small>
                        </div>
                      </div>
                    </td>
                    <td className="num">{precoPorUnidade(p.preco, p.unidade)}</td>
                    <td className="num">{p.controla_estoque ? quantidadeComUnidade(p.quantidade_estoque, p.unidade) : "—"}</td>
                    <td>
                      {!p.ativo ? (
                        <span className="badge badge-neutro">Desativado</span>
                      ) : p.estoque_baixo ? (
                        <span className="badge badge-aviso"><Icone nome="alerta" tamanho={16} /> Acabando</span>
                      ) : (
                        <span className="badge badge-ok"><Icone nome="check" tamanho={16} /> No catálogo</span>
                      )}
                    </td>
                    <td>
                      <div className="acoes">
                        <button type="button" className="btn btn-pequeno" onClick={() => iniciarEdicao(p)}><Icone nome="editar" tamanho={18} /> Editar</button>
                        <button type="button" className="btn btn-pequeno" onClick={() => setConfirmacao({ acao: "desativar", item: p })}>
                          <Icone nome={p.ativo ? "desativar" : "check"} tamanho={18} /> {p.ativo ? "Desativar" : "Reativar"}
                        </button>
                        <button type="button" className="btn btn-pequeno btn-perigo" onClick={() => setConfirmacao({ acao: "excluir", item: p })}><Icone nome="lixeira" tamanho={18} /> Excluir</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Confirmar
        aberto={!!confirmacao}
        perigo={confirmacao?.acao === "excluir"}
        titulo={
          confirmacao?.acao === "excluir"
            ? `Excluir “${confirmacao?.item.nome}”?`
            : confirmacao?.item.ativo ? `Desativar “${confirmacao?.item.nome}”?` : `Reativar “${confirmacao?.item.nome}”?`
        }
        texto={
          confirmacao?.acao === "excluir"
            ? "O item some de vez. Se ele já foi vendido, o sistema não deixa excluir; nesse caso use “Desativar”."
            : confirmacao?.item.ativo
              ? "Ele sai do catálogo e das novas vendas, mas o histórico de vendas continua intacto. Você pode reativar quando quiser."
              : "Ele volta para o catálogo e para as novas vendas."
        }
        rotuloConfirmar={confirmacao?.acao === "excluir" ? "Sim, excluir" : confirmacao?.item.ativo ? "Sim, desativar" : "Sim, reativar"}
        onConfirmar={confirmarAcao}
        onCancelar={() => setConfirmacao(null)}
      />
    </Layout>
  );
}
