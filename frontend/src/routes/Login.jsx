import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import api from '../services/api';
import './Login.css';

function Login({ onEntrar }) {
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrarDeMim, setLembrarDeMim] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    const inicioCarregamento = Date.now();

    try {
      await api.post('/auth/login', { login, senha, lembrarDeMim });

      const tempoRestante = Math.max(0, 800 - (Date.now() - inicioCarregamento));
      if (tempoRestante) await new Promise((resolve) => setTimeout(resolve, tempoRestante));

      if (onEntrar) {
        onEntrar();
      }
    } catch (err) {
      const tempoRestante = Math.max(0, 800 - (Date.now() - inicioCarregamento));
      if (tempoRestante) await new Promise((resolve) => setTimeout(resolve, tempoRestante));
      console.error('Erro no login:', err);
      if (err.response?.status === 429) {
        setErro('Muitas tentativas incorretas. Por favor, aguarde 15 minutos antes de tentar novamente.');
      } else {
        // Trata credenciais inválidas ou erro geral retornado pela API
        setErro(err.response?.data?.erro || 'Usuário ou senha incorretos. Verifique suas credenciais.');
      }
    } finally {
      setCarregando(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-card">
        <section className="login-panel">
          <img className="logo-celc-financas" src="/celc-financas-icon.png" alt="CELC Finanças" />
          <header className="login-header">
            <h1>CELC Finanças</h1>
            <p>Faça login para acessar o sistema</p>
          </header>

          <h1 className="login-mobile-title">CELC Finanças</h1>

          <form onSubmit={handleSubmit} className="login-form">
            <label htmlFor="usuario">Usuário</label>
            <input
              id="usuario"
              type="text"
              placeholder="Digite o seu usuário"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              required
            />

            <label htmlFor="senha">Senha</label>
            <div className="login-password-field">
              <input
                id="senha"
                type={mostrarSenha ? 'text' : 'password'}
                placeholder="Digite a sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setMostrarSenha(!mostrarSenha)}
                className="mostrar-senha"
              >
                {mostrarSenha ? <Eye size={18} /> : <EyeOff size={18} />}
              </button>
            </div>

            <label className="login-remember" htmlFor="lembrar-de-mim">
              <input
                id="lembrar-de-mim"
                type="checkbox"
                checked={lembrarDeMim}
                onChange={(e) => setLembrarDeMim(e.target.checked)}
              />
              <span>Lembrar de mim</span>
            </label>

            {erro && <div className="login-error">{erro}</div>}

            <button type="submit" className="login-button" disabled={carregando} aria-busy={carregando}>
              <span className="login-button-label">{carregando ? 'Entrando...' : 'Entrar'}</span>
            </button>
          </form>
          <p className="login-footer">CELC Finanças · Acesso restrito</p>
        </section>

        <aside className="login-image-panel" aria-label="Comunidade CELC em louvor">
          <img src="/celc-louvando.png" alt="Comunidade reunida em um momento de louvor" />
          <div className="login-image-overlay" />
          <div className="login-image-caption">
            <span>COMUNIDADE EVANGÉLICA LUTERANA DE CRICIÚMA</span>
            <h2>Cuidando com responsabilidade dos recursos da nossa comunidade.</h2>
          </div>
        </aside>
      </div>
    </main>
  );
}

export default Login;
