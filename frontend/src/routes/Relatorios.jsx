import { useState, useEffect, useMemo } from 'react'
import api from '../services/api'
import './Relatorios.css'
import { usePaginacao } from '../hooks/usePaginacao'
import Paginacao from '../components/Paginacao'
import ModalBase from '../components/ModalBase'
import { useExportacaoRelatorio } from '../hooks/useExportacaoRelatorio'
import { formatarMoeda } from '../utils/formatacao'
import PopoverFiltro from '../components/PopoverFiltro'
import NumeroAnimado from '../components/NumeroAnimado'
import { AnimatePresence } from 'motion/react'
import { motion } from 'motion/react'
import { Check } from 'lucide-react'

const opcoesExportacao = [
  { id: 'resumo', nome: 'Resumo financeiro geral' },
  { id: 'saldos', nome: 'Saldos' },
  { id: 'pendencias', nome: 'Pendências e atrasos' },
  { id: 'categoria', nome: 'Agrupamento por categoria' },
  { id: 'metodo', nome: 'Agrupamento por forma de pagamento' },
  { id: 'origem', nome: 'Agrupamento por origem' },
  { id: 'status', nome: 'Agrupamento por status' },
  { id: 'detalhada', nome: 'Tabela detalhada de lançamentos' },
  { id: 'abertas', nome: 'Lista de contas pendentes e atrasadas' },
  { id: 'maiores', nome: 'Maiores movimentações' },
  { id: 'grafico_receitas', nome: 'Distribuição de receitas por categoria' },
  { id: 'grafico_despesas', nome: 'Distribuição de despesas por categoria' },
]

const filtrosExportacao = {
  classificacao: ['Receita', 'Despesa'],
  categorias: ['Dízimo', 'Oferta', 'Transferencia', 'Desp. Administrativa', 'Energia', 'Limpeza', 'Água', 'Subsídio Pastoral'],
  status: ['Pago', 'Pendente', 'Atrasado'],
  metodo: ['Dinheiro', 'PIX', 'Débito', 'Crédito', 'Boleto'],
  origem: ['Criciúma', 'Araranguá'],
}

const meses = [
  { valor: '01', nome: 'Jan' },
  { valor: '02', nome: 'Fev' },
  { valor: '03', nome: 'Mar' },
  { valor: '04', nome: 'Abr' },
  { valor: '05', nome: 'Mai' },
  { valor: '06', nome: 'Jun' },
  { valor: '07', nome: 'Jul' },
  { valor: '08', nome: 'Ago' },
  { valor: '09', nome: 'Set' },
  { valor: '10', nome: 'Out' },
  { valor: '11', nome: 'Nov' },
  { valor: '12', nome: 'Dez' }
]

function Relatorios() {
  const [contas, setContas] = useState([])
  const [membros, setMembros] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [abaExportacao, setAbaExportacao] = useState('informacoes')
  const exportacao = useExportacaoRelatorio(contas)
  const {
    modalExportacao, setModalExportacao, tituloExportacao, setTituloExportacao,
    dataInicioExportacao, setDataInicioExportacao, dataFimExportacao, setDataFimExportacao,
    selecaoFiltrosExportacao, setSelecaoFiltrosExportacao, ocultarMembros, setOcultarMembros,
    informacoesExportacao, setInformacoesExportacao, erroExportacao, gerandoPDF, progressoPDF, exportacaoConcluida, abrirExportacao, exportarPDF,
  } = exportacao

  // Filtros gerais
  const [anoSelecionado, setAnoSelecionado] = useState('todos')
  const [mesSelecionado, setMesSelecionado] = useState('todos')
  const [classificacaoSelecionada, setClassificacaoSelecionada] = useState('todas')
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('todas')
  const [origemSelecionada, setOrigemSelecionada] = useState('todas')

  // Filtro de ano da tabela de membros
  const anoAtual = String(new Date().getFullYear())
  const [anoMatriz, setAnoMatriz] = useState(anoAtual)

  async function carregarDadosRelatorio() {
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
      console.error('Erro ao carregar dados para relatórios:', erro)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarDadosRelatorio()
  }, [])

  function limparFiltros() {
    setAnoSelecionado('todos')
    setMesSelecionado('todos')
    setClassificacaoSelecionada('todas')
    setCategoriaSelecionada('todas')
    setOrigemSelecionada('todas')
  }

  const categoriasDisponiveis = useMemo(
    () => [...new Set(contas.map((c) => c.categoria).filter(Boolean))],
    [contas]
  )

  const anosDisponiveis = useMemo(() => {
    const anos = new Set([anoAtual])
    contas.forEach((c) => {
      const dataRef = c.data_pgto || c.data_vencimento
      if (dataRef) {
        const ano = String(dataRef).split('T')[0].split('-')[0]
        if (ano) anos.add(ano)
      }
    })
    return [...anos].sort((a, b) => b.localeCompare(a))
  }, [contas, anoAtual])

  const contasFiltradas = contas.filter((conta) => {
    const dataRef = conta.data_vencimento || conta.data_pgto || ''
    const anoConta = dataRef ? String(dataRef).split('T')[0].split('-')[0] : ''
    const mesConta = dataRef ? String(dataRef).split('T')[0].split('-')[1] : ''

    const matchAno = anoSelecionado === 'todos' || anoConta === anoSelecionado
    const matchMes = mesSelecionado === 'todos' || mesConta === mesSelecionado
    const matchClassificacao =
      classificacaoSelecionada === 'todas' || conta.classificacao === classificacaoSelecionada
    const matchCategoria =
      categoriaSelecionada === 'todas' || conta.categoria === categoriaSelecionada
    const matchOrigem =
      origemSelecionada === 'todas' || conta.origem === origemSelecionada

    return matchAno && matchMes && matchClassificacao && matchCategoria && matchOrigem
  })

  const contasPagasFiltradas = contasFiltradas.filter((item) => item.status_conta === 'Pago')

  const totalReceitas = contasPagasFiltradas
    .filter((item) => item.classificacao === 'Receita')
    .reduce((total, item) => total + (Number(item.valor) || 0), 0)

  const totalDespesas = contasPagasFiltradas
    .filter((item) => item.classificacao === 'Despesa')
    .reduce((total, item) => total + (Number(item.valor) || 0), 0)

  const saldoLiquido = totalReceitas - totalDespesas

  // Matriz: Dízimos por Membro ao longo dos 12 meses
  const { linhasMembros, totaisPorMes, totalGeralMembros } = useMemo(() => {
    const ehDizimo = (categoria) => {
      const normalizada = String(categoria || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
      return normalizada === 'dizimo'
    }

    const contribuicoesAno = contas.filter((item) => {
      if (item.classificacao !== 'Receita' || !item.membro_id) return false
      if (!ehDizimo(item.categoria)) return false
      if (origemSelecionada !== 'todas' && item.origem !== origemSelecionada) return false

      const dataRef = item.data_pgto || item.data_vencimento
      if (!dataRef) return false
      const [ano] = String(dataRef).split('T')[0].split('-')
      return ano === anoMatriz
    })

    const mapaMembros = new Map()

    membros.forEach((m) => {
      const id = Number(m.id || m.membro_id)
      mapaMembros.set(id, {
        id,
        nome: m.nome,
        meses: Object.fromEntries(meses.map((mes) => [mes.valor, 0])),
        totalAno: 0
      })
    })

    contribuicoesAno.forEach((item) => {
      const id = Number(item.membro_id)
      const dataRef = String(item.data_pgto || item.data_vencimento).split('T')[0]
      const mes = dataRef.split('-')[1]
      const valor = Number(item.valor) || 0

      if (!mapaMembros.has(id)) {
        mapaMembros.set(id, {
          id,
          nome: item.nome_membro || item.membro_nome || `Membro #${id}`,
          meses: Object.fromEntries(meses.map((m) => [m.valor, 0])),
          totalAno: 0
        })
      }

      const registro = mapaMembros.get(id)
      if (registro.meses[mes] !== undefined) {
        registro.meses[mes] += valor
        registro.totalAno += valor
      }
    })

    const linhas = Array.from(mapaMembros.values()).sort((a, b) =>
      a.nome.localeCompare(b.nome, 'pt-BR')
    )

    const totaisMes = Object.fromEntries(meses.map((m) => [m.valor, 0]))
    let totalGeral = 0

    linhas.forEach((linha) => {
      meses.forEach((m) => {
        totaisMes[m.valor] += linha.meses[m.valor]
      })
      totalGeral += linha.totalAno
    })

    return {
      linhasMembros: linhas,
      totaisPorMes: totaisMes,
      totalGeralMembros: totalGeral
    }
  }, [contas, membros, anoMatriz, origemSelecionada])

  const {
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalItens,
    itensPaginados: membrosPaginados,
  } = usePaginacao(linhasMembros, 10)

  useEffect(() => {
    setPaginaAtual(1)
  }, [anoMatriz, origemSelecionada, setPaginaAtual])

  return (
    <main className="relatorios-page">
      <header className="relatorios-header">
        <div className="relatorios-header-conteudo">
          <div>
            <span className="page-label">GESTÃO FINANCEIRA</span>
            <h1>Relatórios</h1>
            <p>Consulte os totais e as contribuições dos membros da CELC.</p>
          </div>
          <motion.button type="button" className="relatorios-exportar-button" onClick={abrirExportacao} whileTap={{ scale: .96 }} whileHover={{ y: -1 }} transition={{ duration: .14 }}>
            Exportar PDF
          </motion.button>
        </div>
      </header>

      <section className="relatorios-section">
        <h2>Resumo financeiro</h2>

        <div className="relatorios-filtros">
          <PopoverFiltro className="relatorios-campo" id="filtro-ano" label="Ano" value={anoSelecionado} onChange={(evento) => setAnoSelecionado(evento.target.value)} options={[
            { value: 'todos', label: 'Todos os anos' },
            ...anosDisponiveis.map((ano) => ({ value: ano, label: ano })),
          ]} />

          <PopoverFiltro className="relatorios-campo" id="filtro-mes" label="Mês" value={mesSelecionado} onChange={(evento) => setMesSelecionado(evento.target.value)} options={[
            { value: 'todos', label: 'Todos os meses' },
            ...meses.map((mes) => ({ value: mes.valor, label: mes.nome })),
          ]} />

          <PopoverFiltro className="relatorios-campo" id="filtro-classificacao" label="Classificação" value={classificacaoSelecionada} onChange={(evento) => setClassificacaoSelecionada(evento.target.value)} options={[
            { value: 'todas', label: 'Todas' },
            { value: 'Receita', label: 'Receita' },
            { value: 'Despesa', label: 'Despesa' },
          ]} />

          <PopoverFiltro className="relatorios-campo" id="filtro-categoria" label="Categoria" value={categoriaSelecionada} onChange={(evento) => setCategoriaSelecionada(evento.target.value)} options={[
            { value: 'todas', label: 'Todas as categorias' },
            ...categoriasDisponiveis.map((categoria) => ({ value: categoria, label: categoria })),
          ]} />

          <PopoverFiltro className="relatorios-campo" id="filtro-origem" label="Origem" value={origemSelecionada} onChange={(evento) => setOrigemSelecionada(evento.target.value)} options={[
            { value: 'todas', label: 'Todas as origens' },
            { value: 'Criciúma', label: 'Criciúma' },
            { value: 'Araranguá', label: 'Araranguá' },
          ]} />

          <button
            type="button"
            className="limpar-filtros-button"
            onClick={limparFiltros}
          >
            Limpar
          </button>

        </div>
      </section>

      <AnimatePresence>
        {modalExportacao && (
          <ModalBase className="exportacao-overlay" onClose={() => setModalExportacao(false)}>
            <section className="exportacao-modal" role="dialog" aria-modal="true" aria-labelledby="exportacao-titulo">
              <header className="exportacao-modal-header">
                <div>
                  <span className="page-label">DOCUMENTO FINANCEIRO</span>
                  <h2 id="exportacao-titulo">Exportar relatório em PDF</h2>
                  <p>Defina o período, os filtros e as informações do documento.</p>
                </div>
                <button type="button" className="exportacao-fechar" aria-label="Fechar" onClick={() => setModalExportacao(false)} disabled={gerandoPDF}>×</button>
              </header>

              <form className="exportacao-form" onSubmit={exportarPDF}>
                <div className="exportacao-campo">
                  <label htmlFor="pdf-titulo">Título do relatório <span>*</span></label>
                  <input id="pdf-titulo" type="text" maxLength="100" required value={tituloExportacao}
                    onChange={(evento) => setTituloExportacao(evento.target.value)} placeholder="Ex.: Prestação de Contas — Membros" />
                </div>

                <fieldset className="exportacao-fieldset">
                  <legend>Período de referência</legend>
                  <div className="exportacao-grade exportacao-grade-datas">
                    <div className="exportacao-campo"><label htmlFor="pdf-data-inicio">Data de início</label><input id="pdf-data-inicio" type="date" value={dataInicioExportacao} onChange={(evento) => setDataInicioExportacao(evento.target.value)} /></div>
                    <div className="exportacao-campo"><label htmlFor="pdf-data-fim">Data de fim</label><input id="pdf-data-fim" type="date" min={dataInicioExportacao || undefined} value={dataFimExportacao} onChange={(evento) => setDataFimExportacao(evento.target.value)} /></div>
                  </div>
                  <small>Deixe uma ou ambas as datas em branco para ampliar todos os registros do sistema.</small>
                </fieldset>

                <fieldset className="exportacao-fieldset">
                  <legend>Filtros de dados <span className="exportacao-opcional">(opcionais)</span></legend>
                  <div className="exportacao-grade">
                    {Object.entries(filtrosExportacao).map(([chave, opcoes]) => {
                      const rotulos = { classificacao: 'Tipo / classificação', categorias: 'Categorias', status: 'Status', metodo: 'Forma de pagamento', origem: 'Origem' }
                      return <div className="exportacao-campo" key={chave}>
                        <span className="exportacao-filtro-titulo">{rotulos[chave]}</span>
                        <div className="exportacao-opcoes-filtro">
                          {opcoes.map((opcao) => <label className={`exportacao-opcao${selecaoFiltrosExportacao[chave].includes(opcao) ? ' selecionada' : ''}`} key={opcao}>
                            <input type="checkbox" checked={selecaoFiltrosExportacao[chave].includes(opcao)}
                              onChange={() => setSelecaoFiltrosExportacao((atual) => ({
                                ...atual,
                                [chave]: atual[chave].includes(opcao)
                                  ? atual[chave].filter((valorSelecionado) => valorSelecionado !== opcao)
                                  : [...atual[chave], opcao],
                              }))} />
                            <span>{opcao}</span>
                          </label>)}
                        </div>
                      </div>
                    })}
                  </div>
                  <label className="exportacao-check exportacao-privacidade"><input type="checkbox" checked={ocultarMembros} onChange={(evento) => setOcultarMembros(evento.target.checked)} /> Ocultar nomes de membros nas movimentações</label>
                </fieldset>

                <div className="exportacao-abas" role="tablist" aria-label="Conteúdo do relatório">
                  <button type="button" role="tab" id="aba-informacoes" aria-selected={abaExportacao === 'informacoes'} aria-controls="painel-informacoes"
                    className={abaExportacao === 'informacoes' ? 'ativa' : ''} onClick={() => setAbaExportacao('informacoes')}>Informações</button>
                  <button type="button" role="tab" id="aba-graficos" aria-selected={abaExportacao === 'graficos'} aria-controls="painel-graficos"
                    className={abaExportacao === 'graficos' ? 'ativa' : ''} onClick={() => setAbaExportacao('graficos')}>Gráficos</button>
                </div>

                {abaExportacao === 'informacoes' ? <fieldset className="exportacao-fieldset" role="tabpanel" id="painel-informacoes" aria-labelledby="aba-informacoes">
                  <legend>Informações financeiras <span>*</span></legend>
                  <div className="exportacao-informacoes">
                    {opcoesExportacao.filter((opcao) => !opcao.id.startsWith('grafico_')).map((opcao) => <label className={`exportacao-opcao${informacoesExportacao.includes(opcao.id) ? ' selecionada' : ''}`} key={opcao.id}>
                      <input type="checkbox" checked={informacoesExportacao.includes(opcao.id)}
                        onChange={() => setInformacoesExportacao((atual) => atual.includes(opcao.id) ? atual.filter((id) => id !== opcao.id) : [...atual, opcao.id])} />
                      <span>{opcao.nome}</span>
                    </label>)}
                  </div>
                </fieldset> : <fieldset className="exportacao-fieldset" role="tabpanel" id="painel-graficos" aria-labelledby="aba-graficos">
                  <legend>
                    Gráficos de distribuição
                  </legend>
                  <p className="exportacao-graficos-ajuda">
                    Escolha quais gráficos de pizza incluir no relatório. Os totais respeitam o período e os filtros definidos acima.
                  </p>
                  <div className="exportacao-informacoes">
                    {opcoesExportacao.filter((opcao) => opcao.id.startsWith('grafico_')).map((opcao) => <label className={`exportacao-opcao${informacoesExportacao.includes(opcao.id) ? ' selecionada' : ''}`} key={opcao.id}>
                      <input type="checkbox" checked={informacoesExportacao.includes(opcao.id)}
                        onChange={() => setInformacoesExportacao((atual) => atual.includes(opcao.id) ? atual.filter((id) => id !== opcao.id) : [...atual, opcao.id])} />
                      <span>{opcao.nome}</span>
                    </label>)}
                  </div>
                </fieldset>}

                {informacoesExportacao.includes('saldos') &&
                  <p className="exportacao-nota">
                    Saldos refletem a posição atual configurada no sistema, pois não há histórico de saldo por período.
                  </p>}
                {erroExportacao &&
                  <p className="exportacao-erro" role="alert">
                    {erroExportacao}
                  </p>}
                <footer className="exportacao-acoes">
                  <button type="button" className="exportacao-cancelar"
                    onClick={() => setModalExportacao(false)}
                    disabled={gerandoPDF}>
                    Cancelar
                  </button>
                  <button type="submit" className={`relatorios-exportar-button pdf-gerar-button${exportacaoConcluida ? ' pdf-gerado' : ''}`}
                    disabled={gerandoPDF || exportacaoConcluida}
                    aria-busy={gerandoPDF}
                    aria-label={exportacaoConcluida ? 'PDF gerado com sucesso' : undefined}
                    style={{ '--pdf-progresso': `${progressoPDF}%` }}
                  >
                    <span className="pdf-gerar-progresso" aria-hidden="true" />
                    <AnimatePresence mode="wait" initial={false}>
                      {exportacaoConcluida
                        ? <motion.span key="pdf-check" className="pdf-gerar-check" initial={{ opacity: 0, scale: .72 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .8 }} transition={{ duration: .18 }}><Check size={20} strokeWidth={3} /></motion.span>
                        : <motion.span key="pdf-label" className="pdf-gerar-texto" initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} transition={{ duration: .14 }}>{gerandoPDF ? `Gerando PDF... ${progressoPDF}%` : 'Gerar PDF'}</motion.span>}
                    </AnimatePresence>
                  </button>
                </footer>
              </form>
              <AnimatePresence>
                {exportacaoConcluida && <motion.div className="exportacao-sucesso-overlay"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .2 }}
                  role="status" aria-live="polite">
                  <motion.div className="exportacao-sucesso-icone"
                    initial={{ scale: .55, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
                    <motion.span initial={{ scale: .55, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: .16, duration: .2 }}>
                      <Check size={42} strokeWidth={3} />
                    </motion.span>
                  </motion.div>
                  <motion.p initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .22, duration: .2 }}>
                    Relatório pronto
                  </motion.p>
                </motion.div>}
              </AnimatePresence>
            </section>
          </ModalBase>
        )}
      </AnimatePresence>

      <section className="relatorios-section">

        <motion.div className="relatorios-resumo" key={`${anoSelecionado}-${mesSelecionado}-${classificacaoSelecionada}-${categoriaSelecionada}-${origemSelecionada}`} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .18 }}>
          <article className="relatorios-card">
            <p>Total de receitas</p>
            <h3 className={totalReceitas > 0 ? 'valor-positivo' : totalReceitas < 0 ? 'valor-negativo' : ''}><NumeroAnimado valor={totalReceitas} formatar={formatarMoeda} /></h3>
            <small>Entradas pagas filtradas</small>
          </article>

          <article className="relatorios-card">
            <p>Total de despesas</p>
            <h3 className={(totalDespesas * -1) > 0 ? 'valor-positivo' : (totalDespesas * -1) < 0 ? 'valor-negativo' : ''}><NumeroAnimado valor={totalDespesas * -1} formatar={formatarMoeda} /></h3>
            <small>Saídas pagas filtradas</small>
          </article>

          <article className="relatorios-card">
            <p>Saldo líquido</p>
            <h3 className={saldoLiquido > 0 ? 'valor-positivo' : saldoLiquido < 0 ? 'valor-negativo' : ''}>
              <NumeroAnimado valor={saldoLiquido} formatar={formatarMoeda} />
            </h3>
            <small>Receitas menos despesas</small>
          </article>
        </motion.div>
      </section>

      <section className="relatorios-section">
        <div className="relatorios-section-header">
          <h2>Dízimos por membro ({anoMatriz})</h2>

          <PopoverFiltro className="relatorios-campo relatorios-campo-ano" id="filtro-ano-matriz" label="Ano" value={anoMatriz} onChange={(evento) => setAnoMatriz(evento.target.value)} options={anosDisponiveis.map((ano) => ({ value: ano, label: ano }))} />
        </div>

        <div className="relatorios-table-wrapper">
          <table className="relatorios-table matriz-membros-table">
            <thead>
              <tr>
                <th className="col-membro-fixa">Membro</th>
                {meses.map((mes) => (
                  <th key={mes.valor}>{mes.nome}</th>
                ))}
                <th className="col-total-anual">Total</th>
              </tr>
            </thead>

            <tbody>
              {carregando ? (
                <tr>
                  <td colSpan="14" className="relatorios-vazio">
                    <span className="loading-inline"><span className="loading-spinner" aria-hidden="true" />Carregando contribuições dos membros...</span>
                  </td>
                </tr>
              ) : membrosPaginados.length === 0 ? (
                <tr>
                  <td colSpan="14" className="relatorios-vazio">
                    Nenhum membro cadastrado.
                  </td>
                </tr>
              ) : (
                membrosPaginados.map((membro) => (
                  <tr key={membro.id}>
                    <td className="col-membro-fixa">{membro.nome}</td>
                    {meses.map((mes) => {
                      const valorMes = membro.meses[mes.valor]
                      return (
                        <td
                          key={mes.valor}
                          className={valorMes > 0 ? 'valor-contribuido' : 'valor-zerado'}
                        >
                          {valorMes > 0 ? formatarMoeda(valorMes) : '-'}
                        </td>
                      )
                    })}
                    <td className="col-total-anual">
                      {formatarMoeda(membro.totalAno)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {!carregando && linhasMembros.length > 0 && (
              <tfoot>
                <tr className="linha-total-geral">
                  <td className="col-membro-fixa">Total Mensal</td>
                  {meses.map((mes) => (
                    <td key={mes.valor}>
                      {totaisPorMes[mes.valor] > 0
                        ? formatarMoeda(totaisPorMes[mes.valor])
                        : '-'}
                    </td>
                  ))}
                  <td className="col-total-anual">
                    {formatarMoeda(totalGeralMembros)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>

          <Paginacao
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            totalItens={totalItens}
            onMudarPagina={setPaginaAtual}
          />
        </div>
      </section>
    </main>
  )
}

export default Relatorios
