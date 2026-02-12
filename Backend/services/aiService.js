const { GoogleGenerativeAI } = require('@google/generative-ai');

// Inicializar cliente Google Gemini
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

/**
 * Analisar diferenças entre bancos e gerar sugestões
 */
const analyzeDifferences = async (comparisonResult) => {
  const { details, databases } = comparisonResult;

  // Construir prompt dinâmico
  const prompt = buildAnalysisPrompt(databases, details);

  try {
    // Usar Gemini 1.5 Pro
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text();

    // Extrair JSON da resposta
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    throw new Error('IA não retornou formato JSON válido');

  } catch (error) {
    console.error('Erro ao chamar IA:', error);
    throw new Error(`Erro na análise de IA: ${error.message}`);
  }
};

/**
 * Construir prompt dinâmico baseado nas diferenças
 */
const buildAnalysisPrompt = (databases, details) => {
  const { onlyInOrigin, onlyInTarget, structureDifferences } = details;

  let prompt = `Você é um especialista em bancos de dados MySQL. Analise as seguintes diferenças encontradas entre dois bancos de dados e forneça sugestões profissionais de padronização.

**BANCO ORIGEM:** ${databases.origin}
**BANCO DESTINO:** ${databases.target}

---

## DIFERENÇAS ENCONTRADAS:

`;

  // Tabelas apenas na origem
  if (onlyInOrigin.length > 0) {
    prompt += `\n### Tabelas que existem APENAS na ORIGEM:\n`;
    onlyInOrigin.forEach(table => {
      prompt += `- ${table}\n`;
    });
  }

  // Tabelas apenas no destino
  if (onlyInTarget.length > 0) {
    prompt += `\n### Tabelas que existem APENAS no DESTINO:\n`;
    onlyInTarget.forEach(table => {
      prompt += `- ${table}\n`;
    });
  }

  // Diferenças de estrutura
  if (structureDifferences.length > 0) {
    prompt += `\n### Diferenças de ESTRUTURA em tabelas comuns:\n\n`;
    
    structureDifferences.forEach(diff => {
      prompt += `**Tabela: ${diff.tableName}**\n`;
      
      if (diff.onlyInOrigin.length > 0) {
        prompt += `  - Colunas apenas na ORIGEM:\n`;
        diff.onlyInOrigin.forEach(col => {
          prompt += `    * ${col.name} (${col.type})\n`;
        });
      }

      if (diff.onlyInTarget.length > 0) {
        prompt += `  - Colunas apenas no DESTINO:\n`;
        diff.onlyInTarget.forEach(col => {
          prompt += `    * ${col.name} (${col.type})\n`;
        });
      }

      if (diff.typeDifferences.length > 0) {
        prompt += `  - Colunas com TIPOS DIFERENTES:\n`;
        diff.typeDifferences.forEach(type => {
          prompt += `    * ${type.column}: ORIGEM=${type.originType} vs DESTINO=${type.targetType}\n`;
        });
      }

      prompt += `\n`;
    });
  }

  prompt += `
---

## TAREFA:

Para CADA diferença encontrada, forneça uma sugestão de como resolver. Retorne APENAS um JSON válido (sem markdown, sem explicações extras) no seguinte formato:

{
  "suggestions": [
    {
      "id": "diff_1",
      "type": "table_missing|column_missing|type_mismatch",
      "table": "nome_da_tabela",
      "column": "nome_da_coluna (ou null se for tabela inteira)",
      "location": "only_in_origin|only_in_target",
      "action": "add_to_target|add_to_origin|remove_from_origin|remove_from_target|standardize_type|keep_both",
      "reasoning": "Explicação clara e técnica do motivo da sugestão",
      "sql": "ALTER TABLE ... (comando SQL específico)",
      "risk": "low|medium|high",
      "impact": "Descrição do impacto da mudança"
    }
  ],
  "summary": {
    "totalDifferences": 10,
    "criticalIssues": 2,
    "recommendedBase": "origin|target",
    "recommendedBaseReason": "Explicação de qual banco usar como base"
  }
}

**IMPORTANTE:**
- Retorne APENAS o JSON, sem texto adicional
- Seja específico e técnico
- Gere comandos SQL prontos para executar
- Considere integridade referencial
- Avalie riscos de cada mudança
- Recomende qual banco deve ser a "base" para padronização
`;

  return prompt;
};

module.exports = {
  analyzeDifferences
};