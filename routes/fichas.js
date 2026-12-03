const express = require('express');
const router = express.Router();

// No topo de routes/fichas.js:
const { enviarPdfFicha } = require('../services/fichaPdfService');

// Adicione esta rota (pode colocar logo abaixo de router.get('/:id', ...)):
// GET /api/fichas/:id/pdf - Gera e devolve o PDF da ficha
router.get('/:id/pdf', async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await req.db.query(
      `
      SELECT
        id,
        codigo,
        DATE_FORMAT(data_cadastro, '%Y-%m-%d') AS dataCadastro,
        nome,
        cpf,
        DATE_FORMAT(data_nascimento, '%Y-%m-%d') AS dataNascimento,
        contato,
        beneficio_pretendido AS beneficioPretendido,
        dados
      FROM fichas_triagem
      WHERE id = ?
      `,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Ficha não encontrada.' });
    }

    const ficha = rows[0];
    if (typeof ficha.dados === 'string') {
      ficha.dados = JSON.parse(ficha.dados);
    }

    enviarPdfFicha(ficha, res);
  } catch (error) {
    console.error('Erro ao gerar PDF da ficha:', error);
    res.status(500).json({ message: 'Erro ao gerar relatório PDF.' });
  }
});

// GET /api/fichas - Listagem para a grid com filtro opcional (?busca=)
router.get('/', async (req, res) => {
  try {
    const { busca } = req.query;

    let sql = `
      SELECT
        id,
        codigo,
        DATE_FORMAT(data_cadastro, '%Y-%m-%d') AS dataCadastro,
        nome,
        cpf,
        DATE_FORMAT(data_nascimento, '%Y-%m-%d') AS dataNascimento,
        contato,
        beneficio_pretendido AS beneficioPretendido
      FROM fichas_triagem
    `;
    const params = [];

    if (busca && busca.trim() !== '') {
      const termo = `%${busca.trim()}%`;
      sql += ` WHERE codigo LIKE ? OR nome LIKE ? OR cpf LIKE ?`;
      params.push(termo, termo, termo);
    }

    sql += ` ORDER BY id DESC`;

    const [rows] = await req.db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error('Erro ao listar fichas:', error);
    res.status(500).json({ message: 'Erro ao listar fichas de triagem.' });
  }
});

// GET /api/fichas/:id - Busca ficha completa (incluindo o JSON dados) para edição ou PDF
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await req.db.query(
      `
      SELECT
        id,
        codigo,
        DATE_FORMAT(data_cadastro, '%Y-%m-%d') AS dataCadastro,
        nome,
        cpf,
        DATE_FORMAT(data_nascimento, '%Y-%m-%d') AS dataNascimento,
        contato,
        beneficio_pretendido AS beneficioPretendido,
        dados
      FROM fichas_triagem
      WHERE id = ?
      `,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Ficha não encontrada.' });
    }

    const ficha = rows[0];
    if (typeof ficha.dados === 'string') {
      ficha.dados = JSON.parse(ficha.dados);
    }

    res.json(ficha);
  } catch (error) {
    console.error('Erro ao buscar ficha:', error);
    res.status(500).json({ message: 'Erro ao buscar detalhes da ficha.' });
  }
});

// POST /api/fichas - Criação de nova ficha e geração automática do código
router.post('/', async (req, res) => {
  try {
    const {
      dataCadastro,
      nome,
      cpf,
      dataNascimento,
      contato,
      beneficioPretendido,
      dados
    } = req.body;

    if (!nome || !nome.trim()) {
      return res.status(400).json({ message: 'O nome completo é obrigatório.' });
    }

    const dataCadFormatada = dataCadastro || new Date().toISOString().split('T')[0];
    const dataNascFormatada = dataNascimento && dataNascimento.trim() !== '' ? dataNascimento : null;
    const dadosJson = JSON.stringify(dados || {});

    const [result] = await req.db.query(
      `
      INSERT INTO fichas_triagem
        (data_cadastro, nome, cpf, data_nascimento, contato, beneficio_pretendido, dados)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        dataCadFormatada,
        nome.trim(),
        cpf || null,
        dataNascFormatada,
        contato || null,
        beneficioPretendido || null,
        dadosJson
      ]
    );

    const novoId = result.insertId;
    const codigoGerado = String(novoId).padStart(5, '0');

    await req.db.query(`UPDATE fichas_triagem SET codigo = ? WHERE id = ?`, [codigoGerado, novoId]);

    res.status(201).json({
      id: novoId,
      codigo: codigoGerado,
      message: 'Ficha salva com sucesso.'
    });
  } catch (error) {
    console.error('Erro ao criar ficha:', error);
    res.status(500).json({ message: 'Erro ao salvar a ficha.' });
  }
});

// PUT /api/fichas/:id - Atualização de ficha existente
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nome,
      cpf,
      dataNascimento,
      contato,
      beneficioPretendido,
      dados
    } = req.body;

    if (!nome || !nome.trim()) {
      return res.status(400).json({ message: 'O nome completo é obrigatório.' });
    }

    const dataNascFormatada = dataNascimento && dataNascimento.trim() !== '' ? dataNascimento : null;
    const dadosJson = JSON.stringify(dados || {});

    const [result] = await req.db.query(
      `
      UPDATE fichas_triagem
      SET
        nome = ?,
        cpf = ?,
        data_nascimento = ?,
        contato = ?,
        beneficio_pretendido = ?,
        dados = ?
      WHERE id = ?
      `,
      [
        nome.trim(),
        cpf || null,
        dataNascFormatada,
        contato || null,
        beneficioPretendido || null,
        dadosJson,
        id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Ficha não encontrada.' });
    }

    res.json({ message: 'Ficha atualizada com sucesso.' });
  } catch (error) {
    console.error('Erro ao atualizar ficha:', error);
    res.status(500).json({ message: 'Erro ao atualizar a ficha.' });
  }
});

// DELETE /api/fichas/:id - Exclusão de ficha
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await req.db.query(`DELETE FROM fichas_triagem WHERE id = ?`, [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Ficha não encontrada.' });
    }

    res.json({ message: 'Ficha excluída com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir ficha:', error);
    res.status(500).json({ message: 'Erro ao excluir a ficha.' });
  }
});

module.exports = router;