import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Cadastro from "./pages/Cadastro";
import Painel from "./pages/Painel";
import Produtos from "./pages/Produtos";
import Estoque from "./pages/Estoque";
import Clientes from "./pages/Clientes";
import Vendas from "./pages/Vendas";
import Historico from "./pages/Historico";
import Relatorios from "./pages/Relatorios";
import Financeiro from "./pages/Financeiro";
import Propostas from "./pages/Propostas";
import Cadastros from "./pages/Cadastros";
import Ajuda from "./pages/Ajuda";
import Catalogo from "./pages/Catalogo";

// Telas internas: sem login, volta para a tela de login
function RotaProtegida({ children }) {
  const token = localStorage.getItem("sgcc_token");
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rotas públicas */}
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/catalogo/:usuarioId" element={<Catalogo />} />

        {/* Rotas do painel (exigem login) */}
        <Route path="/painel" element={<RotaProtegida><Painel /></RotaProtegida>} />
        <Route path="/produtos" element={<RotaProtegida><Produtos /></RotaProtegida>} />
        <Route path="/estoque" element={<RotaProtegida><Estoque /></RotaProtegida>} />
        <Route path="/clientes" element={<RotaProtegida><Clientes /></RotaProtegida>} />
        <Route path="/vendas" element={<RotaProtegida><Vendas /></RotaProtegida>} />
        <Route path="/historico" element={<RotaProtegida><Historico /></RotaProtegida>} />
        <Route path="/relatorios" element={<RotaProtegida><Relatorios /></RotaProtegida>} />
        <Route path="/financeiro" element={<RotaProtegida><Financeiro /></RotaProtegida>} />
        <Route path="/cadastros" element={<RotaProtegida><Cadastros /></RotaProtegida>} />
        <Route path="/propostas" element={<RotaProtegida><Propostas /></RotaProtegida>} />
        <Route path="/ajuda" element={<RotaProtegida><Ajuda /></RotaProtegida>} />

        <Route path="/" element={<Navigate to="/painel" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
