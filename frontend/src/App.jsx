import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Painel from "./pages/Painel";
import Produtos from "./pages/Produtos";
import Clientes from "./pages/Clientes";
import Vendas from "./pages/Vendas";
import Catalogo from "./pages/Catalogo";

function RotaProtegida({ children }) {
  const token = localStorage.getItem("sgcc_token");
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/painel" element={<RotaProtegida><Painel /></RotaProtegida>} />
        <Route path="/produtos" element={<RotaProtegida><Produtos /></RotaProtegida>} />
        <Route path="/clientes" element={<RotaProtegida><Clientes /></RotaProtegida>} />
        <Route path="/vendas" element={<RotaProtegida><Vendas /></RotaProtegida>} />
        {/* Rota PÚBLICA — sem RotaProtegida, o cliente final acessa sem login (RF06) */}
        <Route path="/catalogo/:usuarioId" element={<Catalogo />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
