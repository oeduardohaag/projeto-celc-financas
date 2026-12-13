import { useState, useEffect, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Plus, Trash2, Edit3, CreditCardCheck, Wallet, X, Upload, Download, FileSpreadsheet } from 'lucide-react'
import api from '../services/api'
import './Contas.css'
import { usePaginacao } from '../hooks/usePaginacao'
import Paginacao from '../components/Paginacao'
import ModalBase from '../components/ModalBase'
import PopoverFiltro from '../components/PopoverFiltro'
import { formatarData, formatarMoeda } from '../utils/formatacao'
import NumeroAnimado from '../components/NumeroAnimado'
import { AnimatePresence, motion } from 'motion/react'
import ConfirmDialog from '../components/ConfirmDialog'

const categoriasFiltro = ['Dízimo', 'Oferta', 'Transferencia', 'Desp. Administrativa', 'Energia', 'Limpeza', 'Água', 'Subsídio Pastoral']
const metodosFiltro = ['Dinheiro', 'PIX', 'Débito', 'Crédito', 'Boleto']
const statusFiltro = ['Pendente', 'Pago', 'Atrasado']

function resumoSelecao(valores, vazio) {
  if (!valores.length) return vazio
  return valores.length <= 2 ? valores.join(', ') : `${valores.length} selecionados`
}

function formatarMesFiltro(mes) {
  if (!mes) return ''
  const [ano, numeroMes] = mes.split('-')
  return `${numeroMes}/${ano}`
}

function Contas() {
  const { saldos, recarregarSaldos } = useOutletContext()

  // Saldo total = saldo bancário + saldo em dinheiro
  const saldoTotal = (Number(saldos?.saldo_banco) || 0) + (Number(saldos?.saldo_dinheiro) || 0)

  const [contas, setContas] = useState([])
  const [membros, setMembros] = useState([])
  const [modalAberto, setModalAberto] = useState(false)
  const [contaEmEdicao, setContaEmEdicao] = useState(null)
  const [carregando, setCarregando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [confirmacao, setConfirmacao] = useState(null)
  const [confirmando, setConfirmando] = useState(false)
  const [feedbackDialogo, setFeedbackDialogo] = useState(null)
  const [importacaoAberta, setImportacaoAberta] = useState(false)
  const [arquivoImportacao, setArquivoImportacao] = useState(null)
  const [importando, setImportando] = useState(false)
  const [erroImportacao, setErroImportacao] = useState('')
  const [resultadoImportacao, setResultadoImportacao] = useState(null)
  const [retornarImportacaoAposEdicao, setRetornarImportacaoAposEdicao] = useState(false)
  const [contaRevisadaId, setContaRevisadaId] = useState(null)
  const inputImportacaoRef = useRef(null)

  // Campos do formulário
  const [nomeConta, setNomeConta] = useState('')
  const [classificacao, setClassificacao] = useState('Receita')
  const [categoria, setCategoria] = useState('Dízimo')
  const [valor, setValor] = useState('')
  const [metodoPgto, setMetodoPgto] = useState('')
  const [origem, setOrigem] = useState('')
  const [statusConta, setStatusConta] = useState('Pendente')
  const [dataVencimento, setDataVencimento] = useState('')
  const [dataPgto, setDataPgto] = useState('')
  const [membroId, setMembroId] = useState('')

  // Filtros de pesquisa
  const [filtroClassificacao, setFiltroClassificacao] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState([])
  const [filtroMetodoPgto, setFiltroMetodoPgto] = useState([])
  const [filtroStatusConta, setFiltroStatusConta] = useState([])
  const [filtroOrigem, setFiltroOrigem] = useState('')
  const [filtroMesInicio, setFiltroMesInicio] = useState('')
  const [filtroMesFim, setFiltroMesFim] = useState('')

  // Buscar as contas e os membros quanto o componente carrega
  async function carregarDadosIniciais() {
    setCarregando(true)
    try {
      const [respostaContas, respostaMembros] = await Promise.all([
        api.get('/contas'),
        api.get('/membros')
      ])

      const dadosContas = Array.isArray(respostaContas.data)
        ? respostaContas.data
        : (respostaContas.data.contas || respostaContas.data.dados || [])

      const dadosMembros = Array.isArray(respostaMembros.data)
        ? respostaMembros.data
        : (respostaMembros.data.membros || respostaMembros.data.dados || [])

      setContas(dadosContas)
      setMembros(dadosMembros)
    } catch (erro) {
      console.error('Erro ao carregar os dados:', erro)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarDadosIniciais()
  }, [])

  // Abre o modal para cadastro
  function abrirModalCadastro() {
    setRetornarImportacaoAposEdicao(false)
    setContaEmEdicao(null)
    setNomeConta('')
    setClassificacao('Receita')
    setCategoria('Dízimo')
    setValor('')
    setMetodoPgto('')
    setStatusConta('Pendente')
    setOrigem('')
    setDataVencimento('')
    setDataPgto('')
    setMembroId('')
    setModalAberto(true)
  }

  // Abre o modal para edição
  function abrirModalEdicao(conta) {
    setRetornarImportacaoAposEdicao(false)
    setContaEmEdicao(conta)
    setNomeConta(conta.nome_conta || '')
    setClassificacao(conta.classificacao || 'Receita')
    setCategoria(conta.categoria || 'Dízimo')
    setValor(conta.valor || '')
    setMetodoPgto(conta.metodo_pgto || '')
    setStatusConta(conta.status_conta || 'Pendente')
    setOrigem(conta.origem || '')
    setDataVencimento(conta.data_vencimento ? conta.data_vencimento.split('T')[0] : '')
    setDataPgto(conta.data_pgto ? conta.data_pgto.split('T')[0] : '')
    setMembroId(conta.membro_id || '')
    setModalAberto(true)
  }

  function editarContaImportada(conta) {
    setImportacaoAberta(false)
    abrirModalEdicao(conta)
    setRetornarImportacaoAposEdicao(true)
  }

  function fecharModalConta() {
    if (salvando) return
    setModalAberto(false)
    if (retornarImportacaoAposEdicao) {
      setRetornarImportacaoAposEdicao(false)
      setImportacaoAberta(true)
    }
  }

  function baixarModeloImportacao() {
    const cabecalho = 'nome_conta;tipo;categoria;valor;metodo_pgto;status_conta;data_vencimento;data_pgto;origem'
    const exemplo = 'Exemplo de conta;Receita;Dízimo;1250,50;PIX;Pendente;31/12/2026;;Criciúma'
    const arquivo = new Blob([`\uFEFF${cabecalho}\r\n${exemplo}\r\n`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(arquivo)
    const link = document.createElement('a')
    link.href = url
    link.download = 'modelo-importacao-contas.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function importarPlanilha(evento) {
    evento.preventDefault()
    if (!arquivoImportacao || importando) return
    setImportando(true)
    setErroImportacao('')
    setResultadoImportacao(null)
    try {
      const formulario = new FormData()
      formulario.append('arquivo', arquivoImportacao)
      const resposta = await api.post('/contas/importar', formulario, { headers: { 'Content-Type': 'multipart/form-data' } })
      const resultado = resposta.data?.dados || resposta.data
      setResultadoImportacao(resultado)
      if (resultado.importadasCount > 0) {
        await carregarDadosIniciais()
        if (recarregarSaldos) await recarregarSaldos()
      }
    } catch (erro) {
      setErroImportacao(erro.response?.data?.mensagem || 'Não foi possível importar a planilha. Verifique o arquivo e tente novamente.')
    } finally {
      setImportando(false)
    }
  }

  // CADASTRAR OU ATUALIZAR CONTA
  async function salvarConta(evento) {
    evento.preventDefault()
    if (salvando) return

    if (!nomeConta.trim() || !valor || !dataVencimento) {
      setFeedbackDialogo({ tipo: 'warning', title: 'Campos obrigatórios', message: 'Preencha Nome, Valor e Data de Vencimento.' })
      return
    }

    if (!metodoPgto) {
      setFeedbackDialogo({ tipo: 'warning', title: 'Forma de pagamento', message: 'Selecione a forma de pagamento.' })
      return
    }

    const valorNumerico = Number(valor)
    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      setFeedbackDialogo({ tipo: 'warning', title: 'Valor inválido', message: 'O valor deve ser maior que zero.' })
      return
    }

    const dadosPayload = {
      nome_conta: nomeConta.trim(),
      classificacao,
      categoria,
      valor: valorNumerico,
      metodo_pgto: metodoPgto,
      status_conta: statusConta,
      origem,
      data_vencimento: dataVencimento,
      data_pgto: statusConta === 'Pendente' ? null : (dataPgto ? dataPgto : null),
      membro_id: membroId ? Number(membroId) : null,
    }

    setSalvando(true)
    try {
      const contaId = contaEmEdicao?.id || contaEmEdicao?.conta_id
      if (contaEmEdicao) {
        const resposta = await api.put(`/contas/${contaId}`, dadosPayload)
        if (retornarImportacaoAposEdicao && resultadoImportacao) {
          const contaAtualizada = resposta.data?.dados || resposta.data
          const membroAtualizado = membros.find((membro) => String(membro.id || membro.membro_id) === String(contaAtualizada.membro_id))
          setContaRevisadaId(String(contaId))
          setResultadoImportacao((atual) => ({
            ...atual,
            importadas: atual.importadas.map((item) => String(item.conta.id || item.conta.conta_id) === String(contaId)
              ? { ...item, conta: { ...item.conta, ...contaAtualizada, nome_membro: membroAtualizado?.nome || null } }
              : item),
          }))
        }
        setFeedbackDialogo({ tipo: 'success', title: 'Conta atualizada', message: 'As alterações foram salvas com sucesso.' })
      } else {
        await api.post('/contas', dadosPayload)
        setFeedbackDialogo({ tipo: 'success', title: 'Conta cadastrada', message: 'A conta foi cadastrada com sucesso.' })
      }

      setModalAberto(false)
      if (retornarImportacaoAposEdicao) {
        setRetornarImportacaoAposEdicao(false)
        setImportacaoAberta(true)
      }
      carregarDadosIniciais()
      if (recarregarSaldos) recarregarSaldos()
    } catch (erro) {
      console.error('Erro ao salvar conta:', erro)
      setFeedbackDialogo({ tipo: 'error', title: 'Não foi possível salvar', message: erro.response?.data?.erro || 'Erro ao processar a operação.' })
    } finally {
      setSalvando(false)
    }
  }

  // EXCLUIR CONTA
  async function excluirConta(id) {
    setConfirmacao({ tipo: 'excluir', id })
  }

  async function pagarConta(id) {
    setConfirmacao({ tipo: 'pagar', id })
  }

  async function executarConfirmacaoConta() {
    if (!confirmacao || confirmando) return
    setConfirmando(true)
    try {
      if (confirmacao.tipo === 'excluir') {
        await api.delete(`/contas/${confirmacao.id}`)
        setFeedbackDialogo({ tipo: 'success', title: 'Conta excluída', message: 'A conta foi excluída com sucesso.' })
      } else {
        await api.patch(`/contas/${confirmacao.id}/status`, {
          status_conta: 'Pago',
          data_pgto: new Date().toISOString().split('T')[0]
        })
        setFeedbackDialogo({ tipo: 'success', title: 'Pagamento confirmado', message: 'A conta foi marcada como paga.' })
      }
      setConfirmacao(null)
      carregarDadosIniciais()
      if (recarregarSaldos) recarregarSaldos()
    } catch (erro) {
      console.error('Erro ao confirmar ação da conta:', erro)
      setFeedbackDialogo({ tipo: 'error', title: 'Ação não concluída', message: confirmacao.tipo === 'excluir' ? 'Erro ao tentar excluir a conta.' : 'Erro ao tentar pagar a conta.' })
    } finally {
      setConfirmando(false)
    }
  }

  function limparFiltros() {
    setFiltroClassificacao('')
    setFiltroCategoria([])
    setFiltroMetodoPgto([])
    setFiltroStatusConta([])
    setFiltroOrigem('')
    setFiltroMesInicio('')
    setFiltroMesFim('')
  }

  const contasFiltradas = Array.isArray(contas) ? contas.filter((conta) => {
    const matchClassificacao = filtroClassificacao ? conta.classificacao === filtroClassificacao : true
    const matchCategoria = filtroCategoria.length ? filtroCategoria.includes(conta.categoria) : true
    const matchMetodoPgto = filtroMetodoPgto.length ? filtroMetodoPgto.includes(conta.metodo_pgto) : true
    const matchOrigem = filtroOrigem ? conta.origem === filtroOrigem : true
    const matchStatusConta = filtroStatusConta.length ? filtroStatusConta.includes(conta.status_conta) : true

    const mesConta = conta.data_vencimento ? conta.data_vencimento.split('T')[0].substring(0, 7) : ''
    const matchMes = (!filtroMesInicio || (mesConta && mesConta >= filtroMesInicio))
      && (!filtroMesFim || (mesConta && mesConta <= filtroMesFim))

    return matchClassificacao && matchCategoria && matchMetodoPgto && matchStatusConta && matchOrigem && matchMes
  }) : []

  const {
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalItens,
    itensPaginados: contasPaginadas,
  } = usePaginacao(contasFiltradas, 10)

  useEffect(() => {
    setPaginaAtual(1)
  }, [
    filtroClassificacao,
    filtroCategoria,
    filtroMetodoPgto,
    filtroStatusConta,
    filtroOrigem,
    filtroMesInicio,
    filtroMesFim,
    setPaginaAtual,
  ])

  return (
    <main className="contas-page">
      <header className="contas-header">
        <div>
          <span className="page-label">GESTÃO FINANCEIRA</span>
          <h1>Contas</h1>
          <p>Gerencie as contas financeiras da CELC.</p>
        </div>

        <div className="contas-header-acoes">
          <button type="button" className="importar-contas-button" onClick={() => {
            setImportacaoAberta(true)
            setErroImportacao('')
          }}>
            <Upload size={17} />
            Importar Planilha
          </button>
          <button type="button" className="nova-conta-button" onClick={abrirModalCadastro}>
            <Plus size={18} />
            Nova conta
          </button>
        </div>
      </header>

      <section className="contas-resumo">
        <article className="conta-resumo-card">
          <div className="conta-resumo-icon">
            <Wallet size={22} />
          </div>

          <div>
            <span>Saldo total</span>
            <strong className={saldoTotal > 0 ? 'saldo-positivo' : saldoTotal < 0 ? 'saldo-negativo' : ''}><NumeroAnimado valor={saldoTotal} formatar={formatarMoeda} /></strong>
            <small>{contas.length} conta(s) cadastrada(s)</small>
          </div>
        </article>
      </section>

      <section className="contas-lista-section">
        <div className="contas-lista-header">
          <div>
            <h2>Contas a Pagar/Receber</h2>
            <p>Consulte os saldos e gerencie suas contas.</p>
          </div>
        </div>

        <div className="contas-filtros">
          <PopoverFiltro label="Tipo" value={filtroClassificacao} onChange={(e) => setFiltroClassificacao(e.target.value)} options={[
            { value: '', label: 'Todas' }, { value: 'Receita', label: 'Receita' }, { value: 'Despesa', label: 'Despesa' },
          ]} />

          <PopoverFiltro label="Categoria" resumo={resumoSelecao(filtroCategoria, 'Todas')}>
            {categoriasFiltro.map((opcao) => <label className="popover-filtro-opcao" key={opcao}>
              <input type="checkbox" checked={filtroCategoria.includes(opcao)} onChange={() => setFiltroCategoria((atual) => atual.includes(opcao) ? atual.filter((item) => item !== opcao) : [...atual, opcao])} />
              <span>{opcao}</span>
            </label>)}
          </PopoverFiltro>

          <PopoverFiltro label="Forma de Pagamento" resumo={resumoSelecao(filtroMetodoPgto, 'Todas')}>
            {metodosFiltro.map((opcao) => <label className="popover-filtro-opcao" key={opcao}>
              <input type="checkbox" checked={filtroMetodoPgto.includes(opcao)} onChange={() => setFiltroMetodoPgto((atual) => atual.includes(opcao) ? atual.filter((item) => item !== opcao) : [...atual, opcao])} />
              <span>{opcao}</span>
            </label>)}
          </PopoverFiltro>

          <PopoverFiltro label="Status" resumo={resumoSelecao(filtroStatusConta, 'Todos')}>
            {statusFiltro.map((opcao) => <label className="popover-filtro-opcao" key={opcao}>
              <input type="checkbox" checked={filtroStatusConta.includes(opcao)} onChange={() => setFiltroStatusConta((atual) => atual.includes(opcao) ? atual.filter((item) => item !== opcao) : [...atual, opcao])} />
              <span>{opcao}</span>
            </label>)}
          </PopoverFiltro>

          <PopoverFiltro label="Origem" value={filtroOrigem} onChange={(e) => setFiltroOrigem(e.target.value)} options={[
            { value: '', label: 'Todos' }, { value: 'Criciúma', label: 'Criciúma' }, { value: 'Araranguá', label: 'Araranguá' },
          ]} />

          <PopoverFiltro
            label="Mês de Vencimento"
            resumo={filtroMesInicio && filtroMesFim
              ? `${formatarMesFiltro(filtroMesInicio)} – ${formatarMesFiltro(filtroMesFim)}`
              : filtroMesInicio ? `A partir de ${formatarMesFiltro(filtroMesInicio)}`
                : filtroMesFim ? `Até ${formatarMesFiltro(filtroMesFim)}` : 'Todos os meses'}
          >
            <div className="popover-filtro-periodo">
              <label htmlFor="filtro-mes-inicio">Mês de início
                <input id="filtro-mes-inicio" type="month" max={filtroMesFim || undefined} value={filtroMesInicio} onChange={(evento) => setFiltroMesInicio(evento.target.value)} />
              </label>
              <label htmlFor="filtro-mes-fim">Mês de fim
                <input id="filtro-mes-fim" type="month" min={filtroMesInicio || undefined} value={filtroMesFim} onChange={(evento) => setFiltroMesFim(evento.target.value)} />
              </label>
            </div>
          </PopoverFiltro>

          <button
            type="button"
            className="limpar-filtros-button"
            onClick={limparFiltros}
          >
            Limpar
          </button>
        </div>

        <div className="accounts-table-wrapper">
          <table className="accounts-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Tipo</th>
                <th>Categoria</th>
                <th>Valor</th>
                <th>Forma</th>
                <th>Status</th>
                <th>Membro</th>
                <th>Origem</th>
                <th>Vencimento</th>
                <th>Pagamento</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {carregando ? (
                <tr>
                  <td colSpan="11" className="contas-vazias"><span className="loading-inline"><span className="loading-spinner" aria-hidden="true" />Carregando as contas...</span></td>
                </tr>
              ) : (
                contasPaginadas.map((conta) => (
                  <tr key={conta.id || conta.conta_id}>
                    <td>{conta.nome_conta}</td>
                    <td>{conta.classificacao}</td>
                    <td>{conta.categoria}</td>
                    <td>{formatarMoeda(conta.valor)}</td>
                    <td>{conta.metodo_pgto}</td>
                    <td>
                      <span className={`status-badge status-${conta.status_conta?.toLowerCase()}`}>
                        {conta.status_conta}
                      </span>
                    </td>
                    <td>{conta.nome_membro || conta.membro_nome || '-'}</td>
                    <td>{conta.origem}</td>
                    <td>{formatarData(conta.data_vencimento)}</td>
                    <td>{formatarData(conta.data_pgto)}</td>
                    <td className="actions-cell">
                      <button
                        type="button"
                        className="edit-button"
                        onClick={() => abrirModalEdicao(conta)}
                        aria-label={`Atualizar ${conta.nome_conta}`}
                        title="Atualizar"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => excluirConta(conta.id || conta.conta_id)}
                        aria-label={`Excluir ${conta.nome_conta}`}
                        title="Deletar"
                      >
                        <Trash2 size={16} />
                      </button>
                      <button
                        type="button"
                        className="pagar-button"
                        onClick={() => pagarConta(conta.id || conta.conta_id)}
                        aria-label={`Pagar Conta ${conta.nome_conta}`}
                        title="Pagar conta"
                      >
                        <CreditCardCheck size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}

              {!carregando && contasFiltradas.length === 0 && (
                <tr>
                  <td colSpan="11" className="contas-vazias">
                    {contas.length === 0
                      ? 'Nenhuma conta cadastrada.'
                      : 'Nenhuma conta encontrada com os filtros aplicados.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <Paginacao
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            totalItens={totalItens}
            onMudarPagina={setPaginaAtual}
          />
        </div>
      </section >

      <AnimatePresence>
      {importacaoAberta && (
        <ModalBase className="modal-overlay importacao-contas-overlay" onClose={() => { if (!importando) setImportacaoAberta(false) }}>
          <section className="importacao-contas-modal" role="dialog" aria-modal="true" aria-labelledby="importacao-contas-titulo">
            <header className="conta-modal-header">
              <div>
                <h2 id="importacao-contas-titulo">Importar contas por planilha</h2>
                <p>Envie um arquivo Excel ou CSV. Linhas válidas serão importadas mesmo que outras tenham erros.</p>
              </div>
              <button type="button" className="modal-close-button" onClick={() => { if (!importando) setImportacaoAberta(false) }} disabled={importando} aria-label="Fechar importação">
                <X size={21} />
              </button>
            </header>

            <div className="importacao-contas-corpo">
              <div className="importacao-instrucoes">
                <FileSpreadsheet size={22} />
                <div>
                  <strong>Use os cabeçalhos esperados</strong>
                  <p>nome_conta, tipo, categoria, valor, metodo_pgto, status_conta, data_vencimento, data_pgto e origem. As datas devem estar em DD/MM/AAAA.</p>
                </div>
                <button type="button" className="importacao-modelo-button" onClick={baixarModeloImportacao}>
                  <Download size={16} /> Baixar modelo CSV
                </button>
              </div>

              <form className="importacao-upload-form" onSubmit={importarPlanilha}>
                <label htmlFor="arquivo-contas-importacao">Arquivo .xlsx ou .csv</label>
                <input
                  ref={inputImportacaoRef}
                  id="arquivo-contas-importacao"
                  type="file"
                  accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                  onChange={(evento) => {
                    setArquivoImportacao(evento.target.files?.[0] || null)
                    setResultadoImportacao(null)
                    setErroImportacao('')
                  }}
                  disabled={importando}
                />
                <button className="nova-conta-button" type="submit" disabled={!arquivoImportacao || importando}>
                  {importando ? <><span className="loading-spinner" aria-hidden="true" /> Importando...</> : <><Upload size={16} /> Importar arquivo</>}
                </button>
              </form>

              {erroImportacao && <p className="importacao-erro-geral" role="alert">{erroImportacao}</p>}

              {resultadoImportacao && (
                <motion.section className="importacao-resultado" aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 5 }} transition={{ duration: .2 }}>
                  <div className="importacao-resumo">
                    <strong>{resultadoImportacao.importadasCount} importada(s)</strong>
                    <span>{resultadoImportacao.errosCount} linha(s) com erro</span>
                    <small>{resultadoImportacao.totalLinhas} linha(s) processada(s)</small>
                  </div>

                  {!!resultadoImportacao.importadas?.length && (
                    <div className="importacao-lista-secao">
                      <h3>Importadas — revise e vincule um membro se necessário</h3>
                      <div className="importacao-tabela-wrapper">
                        <table className="importacao-tabela">
                          <thead><tr><th>Linha</th><th>Conta</th><th>Tipo</th><th>Categoria</th><th>Valor</th><th>Vencimento</th><th>Membro</th><th>Ação</th></tr></thead>
                          <tbody>{resultadoImportacao.importadas.map(({ linha, conta }) => (
                            <tr key={`${linha}-${conta.id || conta.conta_id}`}>
                              <td>{linha}</td><td className={String(contaRevisadaId) === String(conta.id || conta.conta_id) ? 'importacao-conta-revisada' : ''}>{conta.nome_conta}</td><td>{conta.classificacao}</td><td>{conta.categoria}</td>
                              <td>{formatarMoeda(conta.valor)}</td><td>{formatarData(conta.data_vencimento)}</td><td>{conta.nome_membro || '-'}</td>
                              <td><button type="button" className="importacao-editar-button" onClick={() => editarContaImportada(conta)}><Edit3 size={15} /> Editar</button></td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {!!resultadoImportacao.erros?.length && (
                    <div className="importacao-lista-secao importacao-lista-erros">
                      <h3>Linhas para corrigir na planilha</h3>
                      <div className="importacao-erros-lista">
                        {resultadoImportacao.erros.map((item) => (
                          <article className="importacao-erro-linha" key={item.linha}>
                            <strong>Linha {item.linha}</strong>
                            <ul>{item.mensagens.map((mensagem, indice) => <li key={`${item.linha}-${indice}`}>{mensagem}</li>)}</ul>
                            <details><summary>Ver dados lidos</summary><code>{JSON.stringify(item.dados)}</code></details>
                          </article>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.section>
              )}
            </div>

            <footer className="modal-actions">
              <button type="button" className="modal-cancel-button" onClick={() => { if (!importando) setImportacaoAberta(false) }} disabled={importando}>Fechar</button>
            </footer>
          </section>
        </ModalBase>
      )}
      </AnimatePresence>

      <AnimatePresence>
      {modalAberto && (
        <ModalBase className="modal-overlay" onClose={fecharModalConta}>
          <section
            className="conta-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-titulo"
          >
            <header className="conta-modal-header">
              <div>
                <h2 id="modal-titulo">
                  {contaEmEdicao ? 'Atualizar conta' : 'Nova conta'}
                </h2>
                <p>Preencha os campos conforme as exigencias.</p>
              </div>

              <button
                type="button"
                className="modal-close-button"
                onClick={fecharModalConta}
                disabled={salvando}
                aria-label="Fechar janela"
              >
                <X size={21} />
              </button>
            </header>

            <form className="account-form" onSubmit={salvarConta}>
              <div className="account-form-grid">
                <div className="account-field"><label htmlFor="nome-conta">Nome da Conta (máx. 25 carac.)</label>
                  <input
                    id="nome-conta"
                    type="text"
                    maxLength={25}
                    placeholder="Ex.: Conta principal"
                    value={nomeConta}
                    onChange={(e) => setNomeConta(e.target.value)}
                    required
                  /></div>

                <PopoverFiltro className="account-field" id="classificacao-conta" label="Tipo" value={classificacao} onChange={(e) => setClassificacao(e.target.value)} options={[
                  { value: 'Receita', label: 'Receita' }, { value: 'Despesa', label: 'Despesa' },
                ]} />

                <PopoverFiltro className="account-field" id="categoria-conta" label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)} options={[
                  { value: 'Dízimo', label: 'Dízimo' }, { value: 'Oferta', label: 'Oferta' },
                  { value: 'Transferencia', label: 'Transferência' }, { value: 'Desp. Administrativa', label: 'Desp. Administrativa' },
                  { value: 'Energia', label: 'Energia' }, { value: 'Limpeza', label: 'Limpeza' },
                  { value: 'Água', label: 'Água' }, { value: 'Subsídio Pastoral', label: 'Subsídio Pastoral' },
                ]} />

                <div className="account-field"><label htmlFor="valor-conta">Valor (R$)</label>
                  <input
                    id="valor-conta"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Ex.: 150.00"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    required
                  /></div>

                <PopoverFiltro className="account-field" id="metodo-conta" label="Forma de Pagamento" value={metodoPgto} onChange={(e) => setMetodoPgto(e.target.value)} options={[
                  { value: '', label: 'Selecione o método' }, { value: 'Dinheiro', label: 'Dinheiro' },
                  { value: 'PIX', label: 'PIX' }, { value: 'Débito', label: 'Débito' },
                  { value: 'Crédito', label: 'Crédito' }, { value: 'Boleto', label: 'Boleto' },
                ]} />

                <PopoverFiltro className="account-field" id="status-conta" label="Status" value={statusConta} onChange={(e) => setStatusConta(e.target.value)} options={[
                  { value: 'Pendente', label: 'Pendente' }, { value: 'Pago', label: 'Pago' }, { value: 'Atrasado', label: 'Atrasado' },
                ]} />

                <PopoverFiltro className="account-field" id="origem" label="Origem" value={origem} onChange={(e) => setOrigem(e.target.value)} options={[
                  { value: '', label: 'Selecione a origem' }, { value: 'Criciúma', label: 'Criciúma' },
                  { value: 'Araranguá', label: 'Araranguá' },
                ]} />

                <div className="account-field"><label htmlFor="vencimento-conta">Data de Vencimento</label>
                  <input
                    id="vencimento-conta"
                    type="date"
                    value={dataVencimento}
                    onChange={(e) => setDataVencimento(e.target.value)}
                    required
                  /></div>

                <div className="account-field"><label htmlFor="pgto-conta">Data de Pagamento (Opcional)</label>
                  <input
                    id="pgto-conta"
                    type="date"
                    value={dataPgto}
                    onChange={(e) => setDataPgto(e.target.value)}
                  /></div>

                <PopoverFiltro
                  className="account-field"
                  id="membro-select"
                  label="Membro Responsável (Opcional)"
                  value={membroId}
                  onChange={(e) => setMembroId(e.target.value)}
                  options={[
                    { value: '', label: 'Selecione um membro (opcional)' },
                    ...[...membros].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR')).map((membro) => ({
                      value: membro.id || membro.membro_id,
                      label: membro.nome,
                    })),
                  ]}
                />

              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-cancel-button"
                  onClick={fecharModalConta}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button type="submit" className="modal-save-button" disabled={salvando} aria-busy={salvando}>
                  {salvando && <span className="loading-spinner" aria-hidden="true" />}
                  {salvando ? 'Salvando...' : (contaEmEdicao ? 'Salvar Alterações' : 'Cadastrar conta')}
                </button>
              </div>
            </form>
          </section>
        </ModalBase>
      )}
      </AnimatePresence>
      <ConfirmDialog
        open={Boolean(confirmacao || feedbackDialogo)}
        feedback={feedbackDialogo}
        title={confirmacao?.tipo === 'excluir' ? 'Excluir conta?' : 'Marcar conta como paga?'}
        description={confirmacao?.tipo === 'excluir' ? 'Deseja realmente excluir esta conta? Esta ação não pode ser desfeita.' : 'Confirma que esta conta foi paga? O status e o saldo serão atualizados.'}
        confirmLabel={confirmacao?.tipo === 'excluir' ? 'Excluir conta' : 'Confirmar pagamento'}
        variant={confirmacao?.tipo === 'excluir' ? 'danger' : 'default'}
        loading={confirmando}
        onCancel={() => { setConfirmacao(null); setFeedbackDialogo(null) }}
        onConfirm={() => { setFeedbackDialogo(null); executarConfirmacaoConta() }}
      />
    </main >
  )
}

export default Contas
