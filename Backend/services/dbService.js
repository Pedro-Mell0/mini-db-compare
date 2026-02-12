const mysql = require('mysql2/promise');

// Testar conexão com o banco
const testConnection = async (connectionData) => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: connectionData.host,
      port: connectionData.port || 3306,
      user: connectionData.user,
      password: connectionData.password,
      database: connectionData.database
    });
    
    await connection.ping();
    
    return {
      success: true,
      message: 'Conexão estabelecida com sucesso!'
    };
    
  } catch (error) {
    return {
      success: false,
      message: 'Falha na conexão',
      error: error.message
    };
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

// Conectar no banco
const connectToDatabase = async (connectionData) => {
  try {
    const connection = await mysql.createConnection({
      host: connectionData.host,
      port: connectionData.port || 3306,
      user: connectionData.user,
      password: connectionData.password,
      database: connectionData.database
    });
    
    return connection;
  } catch (error) {
    throw new Error(`Erro ao conectar: ${error.message}`);
  }
};

// Buscar todas as tabelas
const getTables = async (connection) => {
  try {
    const [rows] = await connection.query('SHOW TABLES');
    const tables = rows.map(row => Object.values(row)[0]);
    return tables;
  } catch (error) {
    throw new Error(`Erro ao buscar tabelas: ${error.message}`);
  }
};

// Buscar estrutura de uma tabela
const getTableStructure = async (connection, tableName) => {
  try {
    const [columns] = await connection.query(`DESCRIBE ${tableName}`);
    return columns;
  } catch (error) {
    throw new Error(`Erro ao buscar estrutura da tabela ${tableName}: ${error.message}`);
  }
};

module.exports = {
  testConnection,
  connectToDatabase,
  getTables,
  getTableStructure
};