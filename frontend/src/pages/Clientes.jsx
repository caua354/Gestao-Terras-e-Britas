import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarClientes, criarCliente, obterExtrato } from "../services/clientes";
import { registrarPagamento } from "../services/vendas";

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [endereco, setEndereco] = useState("");

  async function carregarClientes() {
    setCarregando(true);
    try {
      setClientes(await listarClientes());
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarClientes();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");

    if (!nome || !telefone) {
      setErro("Nome e telefone são obrigatórios.");
      return;
    }

    setEnviando(true);
    try {
      await criarCliente({ nome, telefone, endereco: endereco || null });
      setNome("");
      setTelefone("");
      setEndereco("");
      await carregarClientes();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function handleExtrato(clienteId) {
    setErro("");
    setMensagem("");
    try {
      const texto = await obterExtrato(clienteId);
      await navigator.clipboard.writeText(texto);
      setMensagem("Extrato copiado! Cole no WhatsApp para enviar ao cliente.");
    } catch (err) {
      setErro(err.message);
    }
  }

  async function handlePagamento(vendaExemploId, clienteNome) {
    // Simplificação para MVP: pede o ID da venda e o valor pago via prompt.
    // Uma versão futura pode trazer a lista de vendas em aberto do cliente para escolher.
    const vendaId = prompt(`Registrar pagamento de ${clienteNome} — informe o ID da venda:`);
    if (!vendaId) return;
    const valor = prompt("Valor pago (R$):");
    if (!valor) return;

    setErro("");
    try {
      await registrarPagamento(Number(vendaId), Number(valor));
      setMensagem("Pagamento registrado com sucesso.");
      await carregarClientes();
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <div style={{ padding: "32px", maxWidth: "800px" }}>
      <Link to="/painel">&larr; Voltar ao painel</Link>
      <h1>Clientes</h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: "32px" }}>
        <div style={{ display: "grid", gap: "12px", marginBottom: "12px" }}>
          <label>
            Nome *
            <input value={nome} onChange={(e) => setNome(e.target.value)} style={estiloInput} />
          </label>
          <label>
            Telefone *
            <input value={telefone} onChange={(e) => setTelefone(e.target.value)} style={estiloInput} placeholder="(61) 99999-9999" />
          </label>
          <label>
            Endereço (opcional)
            <input value={endereco} onChange={(e) => setEndereco(e.target.value)} style={estiloInput} />
          </label>
        </div>

        {erro && <p style={{ color: "#C0392B" }}>{erro}</p>}
        {mensagem && <p style={{ color: "#27632a" }}>{mensagem}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? "Salvando..." : "Cadastrar cliente"}
        </button>
      </form>

      <h2>Clientes cadastrados</h2>
      {carregando ? (
        <p>Carregando...</p>
      ) : clientes.length === 0 ? (
        <p>Nenhum cliente cadastrado ainda.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={estiloTh}>Nome</th>
              <th style={estiloTh}>Telefone</th>
              <th style={estiloTh}>Saldo devedor</th>
              <th style={estiloTh}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {clientes.map((c) => (
              <tr key={c.id}>
                <td style={estiloTd}>{c.nome}</td>
                <td style={estiloTd}>{c.telefone}</td>
                <td style={estiloTd}>
                  {Number(c.saldo_devedor) > 0 ? (
                    <span style={{ color: "#C0392B", fontWeight: "bold" }}>
                      R$ {Number(c.saldo_devedor).toFixed(2)}
                    </span>
                  ) : (
                    "Em dia"
                  )}
                </td>
                <td style={estiloTd}>
                  <button onClick={() => handleExtrato(c.id)}>Gerar extrato</button>{" "}
                  <button onClick={() => handlePagamento(null, c.nome)}>Registrar pagamento</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const estiloInput = { display: "block", width: "100%", padding: "8px", marginTop: "4px", border: "1px solid #ccc", borderRadius: "4px", boxSizing: "border-box" };
const estiloTh = { textAlign: "left", borderBottom: "2px solid #ddd", padding: "8px" };
const estiloTd = { borderBottom: "1px solid #eee", padding: "8px" };
