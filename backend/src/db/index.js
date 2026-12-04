import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const url = process.env.DATABASE_URL || "";
const local = url.includes("localhost") || url.includes("127.0.0.1");

// Bancos gerenciados (Neon, DigitalOcean, Render...) exigem conexão criptografada (SSL).
// A DigitalOcean usa um certificado próprio (CA) que o Node não conhece e, se a URL trouxer
// "?sslmode=require", o driver passa a recusar a conexão ("self-signed certificate in certificate chain").
// Por isso tiramos o sslmode da URL e definimos o SSL aqui: a conexão continua criptografada.
function limparSslmode(conexao) {
  try {
    const u = new URL(conexao);
    u.searchParams.delete("sslmode");
    return u.toString();
  } catch {
    return conexao; // URL fora do padrão: deixa como veio
  }
}

export const pool = new Pool({
  connectionString: local ? url : limparSslmode(url),
  ssl: local ? false : { rejectUnauthorized: false }
});

export async function query(text, params) {
  return pool.query(text, params);
}
