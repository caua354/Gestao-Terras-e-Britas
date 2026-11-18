// Conjunto de ícones do sistema (SVG embutido: não depende de nenhuma biblioteca).
// Cada ícone sempre aparece junto de um texto, para ninguém precisar adivinhar o significado.
const TRACOS = {
  painel: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  itens: <><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></>,
  estoque: <><path d="M2 21h20" /><path d="M4 21 9.5 9l3.5 5 2.5-3L20 21" /><path d="M9.5 9V5" /></>,
  clientes: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.2 3.6-6.5 8-6.5s8 2.3 8 6.5" /></>,
  vendas: <><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.6 12.4a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 7H6" /></>,
  historico: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  relatorios: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  ajuda: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.2a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1 1-1.1 1.9M12 17h.01" /></>,
  sair: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></>,
  alerta: <><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4M12 17h.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
  mais: <><path d="M12 5v14M5 12h14" /></>,
  editar: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>,
  lixeira: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" /></>,
  check: <><path d="M20 6 9 17l-5-5" /></>,
  fechar: <><path d="M18 6 6 18M6 6l12 12" /></>,
  extrato: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h6" /></>,
  dinheiro: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.8" /><path d="M6 12h.01M18 12h.01" /></>,
  caminhao: <><path d="M1 6h13v10H1zM14 10h4l3 3v3h-7" /><circle cx="6" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>,
  terreno: <><path d="M3 20 9 9l4 6 3-4 5 9z" /></>,
  maquina: <><rect x="2" y="16" width="13" height="5" rx="2.5" /><path d="M5 16v-4h7v4M12 12l4-7 4 2-1 6" /></>,
  busca: <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>,
  calendario: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
  voltar: <><path d="M19 12H5M12 19l-7-7 7-7" /></>,
  olho: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  link: <><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></>,
  copiar: <><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></>,
  entrada: <><path d="M12 3v12M7 10l5 5 5-5M4 21h16" /></>,
  cadastro: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
  proposta: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h5" /><path d="m16 18 1.5 1.5L20 16" /></>,
  financeiro: <><path d="M12 3v18M16 7.5c0-1.7-1.8-3-4-3s-4 1.2-4 3 1.6 2.6 4 3 4 1.3 4 3-1.8 3-4 3-4-1.3-4-3" /></>,
  subir: <><path d="M12 19V5M5 12l7-7 7 7" /></>,
  descer: <><path d="M12 5v14M19 12l-7 7-7-7" /></>,
  imprimir: <><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2" /><rect x="6" y="14" width="12" height="7" /></>,
  grafico: <><path d="M3 3v18h18" /><path d="m7 15 4-5 3 3 5-7" /></>,
  desativar: <><circle cx="12" cy="12" r="9" /><path d="m5.6 5.6 12.8 12.8" /></>
};

// O ícone do WhatsApp é cheio (verde) para ser reconhecido de imediato
function Whatsapp({ tamanho }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="icone icone-whatsapp">
      <path fill="currentColor" d="M20.5 3.5A11 11 0 0 0 3.2 17.3L2 22l4.8-1.2A11 11 0 1 0 20.5 3.5z" />
      <path fill="#fff" d="M8.6 7.4c-.3.3-.9 1-.7 2.2.3 1.5 1.5 3.2 3.2 4.6 1.6 1.3 3.1 1.8 4.1 1.7 1-.1 1.6-.9 1.8-1.5.1-.4 0-.7-.3-.9l-1.9-.9c-.3-.1-.6 0-.8.2l-.6.7c-.2.2-.4.3-.7.1-.8-.4-2-1.3-2.7-2.4-.2-.3-.2-.5 0-.7l.5-.6c.2-.2.2-.5.1-.7l-.8-1.9c-.2-.4-.6-.5-.9-.4z" />
    </svg>
  );
}

export default function Icone({ nome, tamanho = 22, className = "" }) {
  if (nome === "whatsapp") return <Whatsapp tamanho={tamanho} />;
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`icone ${className}`}
    >
      {TRACOS[nome] || TRACOS.info}
    </svg>
  );
}
