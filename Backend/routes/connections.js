const express = require('express');
const router = express.Router();
const connectionService = require('../services/connectionService');
const dbService = require('../services/dbService');

// GET - Listar todas as conexões
router.get('/', (req, res) => {
  try {
    const connections = connectionService.getAllConnections();
    
    // Remover senhas da resposta (segurança)
    const connectionsWithoutPassword = connections.map(conn => {
      const { password, ...connWithoutPass } = conn;
      return connWithoutPass;
    });
    
    res.json({
      success: true,
      count: connectionsWithoutPassword.length,
      data: connectionsWithoutPassword
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar conexões',
      error: error.message
    });
  }
});

// POST - Adicionar nova conexão
router.post('/', (req, res) => {
  try {
    const { name, host, port, user, password, database } = req.body;
    
    // Validação básica
    if (!name || !host || !user || !password || !database) {
      return res.status(400).json({
        success: false,
        message: 'Campos obrigatórios: name, host, user, password, database'
      });
    }
    
    const newConnection = connectionService.addConnection(req.body);
    
    // Remover senha da resposta
    const { password: _, ...connWithoutPass } = newConnection;
    
    res.status(201).json({
      success: true,
      message: 'Conexão adicionada com sucesso!',
      data: connWithoutPass
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao adicionar conexão',
      error: error.message
    });
  }
});

// POST - Testar conexão
router.post('/test', async (req, res) => {
  try {
    const { host, port, user, password, database } = req.body;
    
    if (!host || !user || !password || !database) {
      return res.status(400).json({
        success: false,
        message: 'Campos obrigatórios: host, user, password, database'
      });
    }
    
    const result = await dbService.testConnection(req.body);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao testar conexão',
      error: error.message
    });
  }
});

// DELETE - Deletar conexão
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const deleted = connectionService.deleteConnection(id);
    
    if (deleted) {
      res.json({
        success: true,
        message: 'Conexão deletada com sucesso!'
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Conexão não encontrada'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao deletar conexão',
      error: error.message
    });
  }
});

module.exports = router;