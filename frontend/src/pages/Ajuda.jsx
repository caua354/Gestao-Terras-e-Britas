import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Icone from "../components/Icone";
import { empresa } from "../empresa";
import { linkWhatsApp } from "../utils/formatar";

const TOPICOS = [
  {
    icone: "vendas",
    titulo: "Como registrar uma venda",
    passos: [
      <>Abra <Link to="/vendas">Vendas</Link> no menu.</>,
      "Escolha o cliente. Se ele ainda não existe, cadastre antes em Clientes.",
      "Escolha se é “À vista” (já pagou) ou “A prazo” (vai pagar depois).",
      "Escolha o material, o serviço ou a máquina e digite a quantidade. Use “Adicionar item” para incluir mais.",
      "Se for entregar em uma obra, escreva o local de entrega.",
      "Confira o total e clique em “Registrar venda”. O estoque diminui sozinho."
    ]
  },
  {
    icone: "dinheiro",
    titulo: "Como receber um pagamento de venda a prazo",
    passos: [
      <>Abra <Link to="/clientes">Clientes</Link> e procure o nome.</>,
      "Clique em “Receber” na linha do cliente.",
      "Escolha a venda, a forma de pagamento (Pix, dinheiro…) e o valor. Pode ser só uma parte.",
      "Confirme. O saldo a receber do cliente diminui na hora."
    ]
  },
  {
    icone: "whatsapp",
    titulo: "Como cobrar um cliente pelo WhatsApp",
    passos: [
      <>Em <Link to="/clientes">Clientes</Link>, clique em “Cobrar” na linha do cliente.</>,
      "O sistema monta o extrato com as vendas em aberto e o total a pagar.",
      "Clique em “Enviar pelo WhatsApp”. A conversa abre com a mensagem pronta; é só apertar enviar."
    ]
  },
  {
    icone: "proposta",
    titulo: "Como mandar uma proposta para o cliente",
    passos: [
      <>Em <Link to="/propostas">Propostas</Link>, clique em “Nova proposta”, preencha o modelo e salve.</>,
      "Abra a proposta salva e clique em “Compartilhar PDF”.",
      "No celular, escolha o WhatsApp e o contato: o PDF vai anexado, sem texto pronto. No computador, o PDF é baixado e você anexa na conversa.",
      "Se o cliente assinar pelo gov.br, use o arquivo PDF baixado. A assinatura no papel continua possível pelo bloco de assinaturas."
    ]
  },
  {
    icone: "estoque",
    titulo: "Como ver quanto material ainda tem",
    passos: [
      <>Abra <Link to="/estoque">Estoque</Link>. Cada material aparece como uma pilha: quanto mais cheia, mais material no pátio.</>,
      "Digite o nome no campo de busca (por exemplo, “terra vermelha”) para achar rápido.",
      "A linha tracejada na pilha mostra o estoque mínimo. Abaixo dela, o material está acabando.",
      "Chegou carga nova? Clique em “Registrar entrada” e digite a quantidade que chegou."
    ]
  },
  {
    icone: "itens",
    titulo: "Como cadastrar um material, serviço ou máquina",
    passos: [
      <>Abra <Link to="/produtos">Catálogo de vendas</Link> e clique em “Novo item”.</>,
      "Escolha o tipo: Material (tem estoque), Serviço (terraplanagem, escavação) ou Locação de máquina.",
      "Escreva o nome, escolha como é vendido (m³, viagem, tonelada, hora…) e o preço. Preço zero aparece como “Sob consulta” no catálogo.",
      "Para materiais, informe quanto tem em estoque e o mínimo para o aviso.",
      "Para tirar um item do catálogo sem apagar o histórico, use “Desativar”."
    ]
  },
  {
    icone: "relatorios",
    titulo: "Como ver quanto vendeu por dia, semana ou mês",
    passos: [
      <>Abra <Link to="/relatorios">Relatórios</Link>.</>,
      "Escolha Dia, Semana ou Mês e quanto tempo olhar para trás.",
      "Cada cor do gráfico é um material. Escolha um material para ver só ele, em valor ou em quantidade.",
      "Abaixo do gráfico aparece o ranking do que mais vendeu."
    ]
  },
  {
    icone: "link",
    titulo: "Como compartilhar o catálogo com os clientes",
    passos: [
      <>No <Link to="/painel">Painel</Link>, clique em “Copiar link”.</>,
      "Cole o link no WhatsApp, no Instagram ou onde quiser.",
      "O cliente escolhe os materiais, vê serviços e máquinas e envia o pedido pelo WhatsApp, sem precisar de senha."
    ]
  },
  {
    icone: "alerta",
    titulo: "Errei uma venda. E agora?",
    passos: [
      <>Em <Link to="/vendas">Vendas</Link> ou <Link to="/historico">Histórico</Link>, clique em “Cancelar venda”.</>,
      "O estoque é devolvido e a venda deixa de contar nos totais.",
      "Só dá para cancelar vendas que ainda não receberam pagamento. Se já houve pagamento, fale com quem administra o sistema."
    ]
  }
];

export default function Ajuda() {
  return (
    <Layout>
      <CabecalhoPagina icone="ajuda" titulo="Ajuda" subtitulo="Passo a passo das tarefas do dia a dia. Clique em um assunto para abrir." />

      <div className="ajuda-lista">
        {TOPICOS.map((t) => (
          <details key={t.titulo} className="ajuda-item">
            <summary>
              <Icone nome={t.icone} tamanho={28} />
              {t.titulo}
            </summary>
            <div className="ajuda-corpo">
              <ol>
                {t.passos.map((passo, i) => (
                  <li key={i}>{passo}</li>
                ))}
              </ol>
            </div>
          </details>
        ))}
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <h2>Ainda com dúvida?</h2>
        <p>Chame a equipe pelo WhatsApp que a gente ajuda.</p>
        <a className="btn btn-whatsapp" href={linkWhatsApp(empresa.whatsapp, "Olá! Preciso de ajuda com o sistema de gestão.")} target="_blank" rel="noreferrer">
          <Icone nome="whatsapp" tamanho={24} /> Falar pelo WhatsApp
        </a>
      </div>
    </Layout>
  );
}
