const dbService = require('./dbService');

const compareDatabases = async (originConnData, targetConnData) => {
    let originConnection;
    let targetConnection;

    try {
        // 1. Conectar nos dois bancos
        originConnection = await dbService.connectToDatabase(originConnData);
        targetConnection = await dbService.connectToDatabase(targetConnData);

        // 2. Buscar tabelas de ambos
        const originTables = await dbService.getTables(originConnection);
        const targetTables = await dbService.getTables(targetConnection);

        // 3. Comparar listas de tabelas
        const tablesOnlyInOrigin = originTables.filter(t => !targetTables.includes(t));
        const tablesOnlyInTarget = targetTables.filter(t => !originTables.includes(t));
        const commonTables = originTables.filter(t => targetTables.includes(t));

        const differences = [];

        // 4. Comparar estruturas das tabelas comuns
        for (const table of commonTables) {
            const originStructure = await dbService.getTableStructure(originConnection, table);
            const targetStructure = await dbService.getTableStructure(targetConnection, table);

            const tableDiffs = compareTableStructure(table, originStructure, targetStructure);
            if (tableDiffs.length > 0) {
                differences.push({
                    table,
                    diffs: tableDiffs
                });
            }
        }

        return {
            success: true,
            summary: {
                totalDifferences: tablesOnlyInOrigin.length + tablesOnlyInTarget.length + differences.length,
                onlyInOrigin: tablesOnlyInOrigin.length,
                onlyInTarget: tablesOnlyInTarget.length,
                structureMismatches: differences.length
            },
            details: {
                onlyInOrigin: tablesOnlyInOrigin,
                onlyInTarget: tablesOnlyInTarget,
                structureDifferences: differences
            }
        };

    } catch (error) {
        return {
            success: false,
            message: 'Erro durante a comparação',
            error: error.message
        };
    } finally {
        if (originConnection) await originConnection.end();
        if (targetConnection) await targetConnection.end();
    }
};

const compareTableStructure = (tableName, originColumns, targetColumns) => {
    const diffs = [];

    // Mapa de colunas para facilitar busca
    const originColMap = new Map(originColumns.map(c => [c.Field, c]));
    const targetColMap = new Map(targetColumns.map(c => [c.Field, c]));

    // Colunas apenas na origem
    originColumns.forEach(col => {
        if (!targetColMap.has(col.Field)) {
            diffs.push(`Coluna '${col.Field}' existe apenas na origem`);
        } else {
            // Comparar detalhes da coluna (Tipo, Null, Key, Default, Extra)
            const targetCol = targetColMap.get(col.Field);
            if (col.Type !== targetCol.Type) {
                diffs.push(`Coluna '${col.Field}': Tipo diferente (Origem: ${col.Type}, Destino: ${targetCol.Type})`);
            }
            if (col.Null !== targetCol.Null) {
                diffs.push(`Coluna '${col.Field}': Nullable diferente (Origem: ${col.Null}, Destino: ${targetCol.Null})`);
            }
            if (col.Key !== targetCol.Key) {
                diffs.push(`Coluna '${col.Field}': Key diferente (Origem: ${col.Key}, Destino: ${targetCol.Key})`);
            }
            // Ignorar diferenças sutis em Default se necessário, mas por enquanto comparar exato
            if (String(col.Default) !== String(targetCol.Default)) {
                // Tratar null vs "NULL" string se necessário, mas simples comparação de string é ok para MVP
                // Às vezes o driver retorna null objeto vs string 'NULL', mas vamos simplificar
                if (col.Default != targetCol.Default) {
                    diffs.push(`Coluna '${col.Field}': Default diferente (Origem: ${col.Default}, Destino: ${targetCol.Default})`);
                }
            }
        }
    });

    // Colunas apenas no destino
    targetColumns.forEach(col => {
        if (!originColMap.has(col.Field)) {
            diffs.push(`Coluna '${col.Field}' existe apenas no destino`);
        }
    });

    return diffs;
};

module.exports = {
    compareDatabases
};
