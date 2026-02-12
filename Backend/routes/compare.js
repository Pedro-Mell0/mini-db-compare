const express = require('express');
const router = express.Router();
const compareService = require('../services/compareService');
const connectionService = require('../services/connectionService');

// POST - Comparar dois bancos
router.post('/', async (req, res) => {
    try {
        const { originId, targetId } = req.body;

        if (!originId || !targetId) {
            return res.status(400).json({
                success: false,
                message: 'IDs de origem e destino são obrigatórios'
            });
        }

        const originConn = connectionService.getConnectionById(originId);
        const targetConn = connectionService.getConnectionById(targetId);

        if (!originConn) {
            return res.status(404).json({ success: false, message: 'Conexão de origem não encontrada' });
        }
        if (!targetConn) {
            return res.status(404).json({ success: false, message: 'Conexão de destino não encontrada' });
        }

        const result = await compareService.compareDatabases(originConn, targetConn);

        if (result.success) {
            res.json(result);
        } else {
            res.status(500).json(result);
        }

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Erro interno ao comparar',
            error: error.message
        });
    }
});

module.exports = router;
