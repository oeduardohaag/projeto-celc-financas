import { useState, useEffect } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import api from '../services/api'
import NumeroAnimado from './NumeroAnimado'
import { motion } from 'motion/react'
import ConfirmDialog from './ConfirmDialog'

import {
  Settings,
  LogOut,
  Wallet,
  FileText,
  ChartNoAxesCombined,
  Users,
} from 'lucide-react'

import './LayoutFinanceiro.css'


// Formata os valores para Real
function formatarReais(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

function LayoutFinanceiro() {
  const navigate = useNavigate()

  // Saldos calculados pelo backend (saldo inicial + movimentações pagas)
  const [saldos, setSaldos] = useState({ saldo_banco: 0, saldo_dinheiro: 0 })

  // Lista de contas/transações vindas da API
  const [contas, setContas] = useState([])
  const [confirmarLogout, setConfirmarLogout] = useState(false)
  const [saindo, setSaindo] = useState(false)

  async function carregarSaldos() {
    try {
      const { data } = await api.get('/contas/dashboard/saldos')
      if (data && data.resumo) {
        setSaldos(data.resumo) // Garante que lê a propriedade correta enviada pelo backend
      }
    } catch (erro) {
      console.error('Erro ao carregar saldos:', erro)
    }
  }

  async function sairDaConta() {
    if (saindo) return
    setSaindo(true)
    try {
      await api.post('/auth/logout')
    } catch (erro) {
      console.error('Erro ao terminar sessão:', erro)
    } finally {
      navigate('/login', { replace: true })
    }
  }

  const linksPrincipais = [
    { to: '/contas', texto: 'Contas', Icone: Wallet },
    { to: '/membros', texto: 'Membros', Icone: Users },
    { to: '/relatorios', texto: 'Relatórios', Icone: FileText },
    { to: '/graficos', texto: 'Gráficos', Icone: ChartNoAxesCombined },
  ]

  // Busca os saldos ao carregar o layout
  useEffect(() => {
    carregarSaldos()
  }, [])

  // Retorna à tela de login.

  return (
    <div className="finance-app">

      <aside className="finance-sidebar">

        <NavLink to="/contas" className="finance-logo">
          CELC <span>Finanças</span>
        </NavLink>

        <p className="finance-menu-title">
          MENU PRINCIPAL
        </p>

        <nav className="finance-menu">

          <NavLink
            to="/contas"
            className={({ isActive }) =>
              isActive ? 'finance-link active' : 'finance-link'
            }
          >
            <Wallet size={19} />
            <span>Contas</span>
          </NavLink>

          <NavLink
            to="/membros"
            className={({ isActive }) =>
              isActive ? 'finance-link active' : 'finance-link'
            }
          >
            <Users size={19} />
            <span>Membros</span>
          </NavLink>

          <NavLink
            to="/relatorios"
            className={({ isActive }) =>
              isActive ? 'finance-link active' : 'finance-link'
            }
          >
            <FileText size={19} />
            <span>Relatórios</span>
          </NavLink>

          <NavLink
            to="/graficos"
            className={({ isActive }) =>
              isActive ? 'finance-link active' : 'finance-link'
            }
          >
            <ChartNoAxesCombined size={19} />
            <span>Gráficos</span>
          </NavLink>

        </nav>

        <div className="finance-settings-area">

          <NavLink
            to="/configuracoes"
            title="Configurações"
            aria-label="Configurações"
            className={({ isActive }) =>
              isActive
                ? 'finance-link finance-settings-link active'
                : 'finance-link finance-settings-link'
            }
          >
            <Settings size={20} />
          </NavLink>

          <button
            type="button"
            title="Sair da conta"
            aria-label="Sair da conta"
            className="finance-logout finance-logout-button"
            onClick={() => setConfirmarLogout(true)}
          >
            <LogOut size={20} />
          </button>

        </div>

      </aside>

      <nav className="finance-bottom-nav" aria-label="Navegação principal">
        {linksPrincipais.map(({ to, texto, Icone }) => (
          <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'finance-bottom-link active' : 'finance-bottom-link'}>
            {({ isActive }) => <>
              <motion.span className="finance-bottom-icon-wrap" whileTap={{ scale: .94 }} transition={{ duration: .16 }}>
                {isActive && <motion.span className="finance-bottom-indicator" layoutId="finance-bottom-active-indicator" aria-hidden="true" transition={{ type: 'spring', stiffness: 420, damping: 36, mass: .7 }} />}
                <Icone size={21} strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
              </motion.span>
              <span className="finance-bottom-label">{texto}</span>
            </>}
          </NavLink>
        ))}
      </nav>

      <main className="finance-main">

        <header className="finance-header">

          <div>
            <span>CONTROLE FINANCEIRO</span>
            <h1>CELC Finanças</h1>
          </div>

          <div className="finance-header-actions">

            <div className="finance-header-balance">
              <span>Saldo Bancário</span>

              <strong className={Number(saldos.saldo_banco) > 0 ? 'saldo-positivo' : Number(saldos.saldo_banco) < 0 ? 'saldo-negativo' : ''}>
                <NumeroAnimado valor={saldos.saldo_banco} formatar={formatarReais} />
              </strong>
            </div>

            <div className="finance-header-balance">
              <span>Saldo em Dinheiro</span>

              <strong className={Number(saldos.saldo_dinheiro) > 0 ? 'saldo-positivo' : Number(saldos.saldo_dinheiro) < 0 ? 'saldo-negativo' : ''}>
                <NumeroAnimado valor={saldos.saldo_dinheiro} formatar={formatarReais} />
              </strong>
            </div>

          </div>

          <nav className="finance-mobile-actions" aria-label="Ações da conta">
            <NavLink to="/configuracoes" aria-label="Configurações" title="Configurações">
              <Settings size={19} />
            </NavLink>
            <button type="button" onClick={() => setConfirmarLogout(true)} aria-label="Sair da conta" title="Sair">
              <LogOut size={19} />
            </button>
          </nav>

        </header>

        <div className="finance-content">

          <Outlet
            context={{
              contas,
              setContas,
              saldos,
              recarregarSaldos: carregarSaldos,
            }}
          />

        </div>

      </main>

      <ConfirmDialog open={confirmarLogout} title="Sair da conta?" description="Deseja realmente encerrar sua sessão?" confirmLabel="Sair" variant="danger" loading={saindo} onCancel={() => setConfirmarLogout(false)} onConfirm={sairDaConta} />
    </div>
  )
}

export default LayoutFinanceiro
