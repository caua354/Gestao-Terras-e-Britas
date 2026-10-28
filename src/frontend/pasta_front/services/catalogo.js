import { api } from "./api";

// Chamada pública (sem token): o catálogo é acessível ao cliente final sem login
export const obterCatalogo = (usuarioId) => api(`/catalogo/${usuarioId}`, { publico: true });
