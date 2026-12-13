const authModel = require('../models/authModel');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const authController = {
  async login(req, res) {
    const { login, senha, lembrarDeMim } = req.body;

    // Validação dos dados de entrada
    try {
      if (!login || !senha) {
        return res.status(400).json({
          status: 'erro',
          mensagem: 'Login e senha são obrigatórios.'
        });
      }

      const usuario = await authModel.buscarLogin(login);

      if (!usuario) {
        return res.status(401).json({
          status: 'erro',
          mensagem: 'Credenciais inválidas.'
        });
      }

      const senhaValida = await bcrypt.compare(senha, usuario.senha);

      if (!senhaValida) {
        return res.status(401).json({
          status: 'erro',
          mensagem: 'Credenciais inválidas.'
        });
      }

      // Gera o token JWT
      const duracaoSessao = lembrarDeMim === true ? '30d' : '8h';
      const duracaoCookie = lembrarDeMim === true
        ? 30 * 24 * 60 * 60 * 1000
        : 8 * 60 * 60 * 1000;
      const token = jwt.sign(
        { id: usuario.id, login: usuario.login },
        process.env.JWT_SECRET,
        { expiresIn: duracaoSessao }
      );

      // Configura o cookie com o token JWT
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: duracaoCookie
      });

      return res.status(200).json({
        status: 'sucesso',
        mensagem: 'Login efetuado com sucesso!',
        token: token,
        usuario: {
          id: usuario.id,
          nome: usuario.nome,
          login: usuario.login
        }
      });

    } catch (erro) {
      console.error('Erro no login:', erro);
      return res.status(500).json({
        status: 'erro',
        mensagem: 'Erro interno no servidor.'
      });
    }
  },

  async logout(req, res){
    res.clearCookie('token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    });

    return res.status(200).json({
      status: 'sucesso',
      mensagem: 'Logout feito.'
    });
  },

  async session(req, res) {
    try {
      const usuario = await authModel.buscarPorId(req.usuarioId);

      if (!usuario) {
        return res.status(404).json({
          status: 'erro',
          mensagem: 'Utilizador não encontrado.'
        });
      }

      return res.status(200).json({
        status: 'sucesso',
        dados: usuario
      });
    } catch (erro) {
      console.error('Erro ao buscar dados do utilizador:', erro);
      return res.status(500).json({
        status: 'erro',
        mensagem: 'Erro interno no servidor.'
      });
    }
  }
};

module.exports = authController;
