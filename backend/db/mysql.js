// Pool de conexões com o MySQL (mysql2/promise).
// O pool reaproveita conexões abertas em vez de abrir uma nova a cada consulta.
import mysql from 'mysql2/promise';

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  // O MySQL 8 usa o login "caching_sha2_password", que pede a chave pública do
  // servidor. Como a conexão é com o MySQL local (localhost), é seguro permitir.
  allowPublicKeyRetrieval: true
});

// Testa a conexão ao iniciar e mostra uma mensagem clara se algo estiver errado
export const testarConexao = async () => {
  try {
    await db.query('SELECT 1');
    console.log(`Conectado ao MySQL (banco "${process.env.DB_NAME}")`);
  } catch (erro) {
    console.error(`\n⚠️  Não foi possível conectar ao MySQL: ${erro.message}`);
    console.error('   Confira se o MySQL está ligado, se o banco.sql foi executado e se');
    console.error('   DB_USER e DB_PASSWORD no arquivo .env estão corretos.\n');
  }
};

export default db;
