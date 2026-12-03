const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');

// POST /api/login
router.post('/login', async (req, res) => {
  try {
    const { usuario, senha } = req.body;

    if (!usuario || !senha) {
      return res.status(400).json({ mensagem: 'Informe usuário e senha.' });
    }

    const usuarioNormalizado = usuario.trim().toUpperCase();
    const [rows] = await req.db.query(
      'SELECT id, usuario, nome, senha FROM usuarios WHERE usuario = ? LIMIT 1',
      [usuarioNormalizado]
    );

    if (rows.length === 0) {
      return res.status(401).json({ mensagem: 'Usuário ou senha inválidos.' });
    }

    const user = rows[0];
    const senhaValida = await bcrypt.compare(senha, user.senha);

    if (!senhaValida) {
      return res.status(401).json({ mensagem: 'Usuário ou senha inválidos.' });
    }

    return res.json({
      usuario: {
        id: user.id,
        usuario: user.usuario,
        nome: user.nome
      }
    });
  } catch (error) {
    console.error('Erro no login:', error);
    return res.status(500).json({ mensagem: 'Erro interno no servidor.' });
  }
});

// PUT /api/alterar-senha
router.put('/alterar-senha', async (req, res) => {
  try {
    const { usuario, senhaAtual, novaSenha } = req.body;

    if (!usuario || !senhaAtual || !novaSenha) {
      return res.status(400).json({ mensagem: 'Preencha todos os campos.' });
    }

    const usuarioNormalizado = usuario.trim().toUpperCase();
    const [rows] = await req.db.query(
      'SELECT id, senha FROM usuarios WHERE usuario = ? LIMIT 1',
      [usuarioNormalizado]
    );

    if (rows.length === 0) {
      return res.status(404).json({ mensagem: 'Usuário não encontrado.' });
    }

    const user = rows[0];
    const senhaAtualValida = await bcrypt.compare(senhaAtual, user.senha);

    if (!senhaAtualValida) {
      return res.status(401).json({ mensagem: 'Senha atual incorreta.' });
    }

    const novaSenhaHash = await bcrypt.hash(novaSenha, 10);
    await req.db.query('UPDATE usuarios SET senha = ? WHERE id = ?', [
      novaSenhaHash,
      user.id
    ]);

    return res.json({ mensagem: 'Senha alterada com sucesso!' });
  } catch (error) {
    console.error('Erro ao alterar senha:', error);
    return res.status(500).json({ mensagem: 'Erro interno no servidor.' });
  }
});

module.exports = router;