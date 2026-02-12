const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const connectionFilePath = path.join(__dirname, '../data/connections.json');

// Ler todas as conexões
const getAllConnections = () => {
  try {
    const data = fs.readFileSync(connectionFilePath, 'utf8');
    return JSON.parse(data).connections;
  } catch (error) {
    console.error('Erro ao ler connections.json:', error);
    return [];
  }
};

// Salvar conexões no arquivo
const saveConnections = (connections) => {
  try {
    const data = { connections };
    fs.writeFileSync(connectionFilePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Erro ao salvar connections.json:', error);
    return false;
  }
};

// Adicionar nova conexão
const addConnection = (connectionData) => {
  const connections = getAllConnections();
  
  const newConnection = {
    id: uuidv4(),
    name: connectionData.name,
    host: connectionData.host,
    port: connectionData.port || 3306,
    user: connectionData.user,
    password: connectionData.password,
    database: connectionData.database,
    createdAt: new Date().toISOString()
  };
  
  connections.push(newConnection);
  saveConnections(connections);
  
  return newConnection;
};

// Buscar conexão por ID
const getConnectionById = (id) => {
  const connections = getAllConnections();
  return connections.find(conn => conn.id === id);
};

// Deletar conexão
const deleteConnection = (id) => {
  const connections = getAllConnections();
  const filteredConnections = connections.filter(conn => conn.id !== id);
  
  if (connections.length === filteredConnections.length) {
    return false; // Não encontrou a conexão
  }
  
  saveConnections(filteredConnections);
  return true;
};

module.exports = {
  getAllConnections,
  addConnection,
  getConnectionById,
  deleteConnection
};