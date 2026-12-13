import { useState } from 'react'
import api from '../services/api'
import { gerarRelatorioPDF } from '../utils/gerarRelatorioPDF'

const filtrosIniciais = { classificacao: [], categorias: [], status: [], metodo: [], origem: [] }

export function useExportacaoRelatorio(contas) {
  const [modalExportacao, setModalExportacao] = useState(false)
  const [tituloExportacao, setTituloExportacao] = useState('Fechamento Financeiro')
  const [dataInicioExportacao, setDataInicioExportacao] = useState('')
  const [dataFimExportacao, setDataFimExportacao] = useState('')
  const [selecaoFiltrosExportacao, setSelecaoFiltrosExportacao] = useState(filtrosIniciais)
  const [ocultarMembros, setOcultarMembros] = useState(true)
  const [informacoesExportacao, setInformacoesExportacao] = useState(['resumo', 'detalhada'])
  const [erroExportacao, setErroExportacao] = useState('')
  const [saldosAtuais, setSaldosAtuais] = useState(null)
  const [gerandoPDF, setGerandoPDF] = useState(false)

  async function abrirExportacao() {
    setErroExportacao('')
    setModalExportacao(true)
    if (!saldosAtuais) {
      try {
        const resposta = await api.get('/contas/dashboard/saldos')
        setSaldosAtuais(resposta.data.resumo || resposta.data.dados || resposta.data)
      } catch (erro) {
        console.error('Não foi possível carregar os saldos:', erro)
      }
    }
  }

  async function exportarPDF(evento) {
    evento.preventDefault()
    if (gerandoPDF) return
    const titulo = tituloExportacao.trim()
    if (!titulo) return setErroExportacao('Informe um título para o relatório.')
    if (dataInicioExportacao && dataFimExportacao && dataFimExportacao < dataInicioExportacao) {
      return setErroExportacao('A data de fim não pode ser anterior à data de início.')
    }
    if (!informacoesExportacao.length) return setErroExportacao('Selecione ao menos uma informação financeira.')
    setErroExportacao('')
    setGerandoPDF(true)
    try {
      await new Promise((resolver) => requestAnimationFrame(() => setTimeout(resolver, 0)))
      gerarRelatorioPDF({
        titulo, dataInicio: dataInicioExportacao, dataFim: dataFimExportacao,
        filtros: { ...selecaoFiltrosExportacao, ocultarMembros },
        informacoes: informacoesExportacao, contas, saldos: saldosAtuais,
      })
      setModalExportacao(false)
    } catch (erro) {
      console.error('Erro ao gerar relatório PDF:', erro)
      setErroExportacao('Não foi possível gerar o PDF. Tente novamente.')
    } finally {
      setGerandoPDF(false)
    }
    return undefined
  }

  return {
    modalExportacao, setModalExportacao, tituloExportacao, setTituloExportacao,
    dataInicioExportacao, setDataInicioExportacao, dataFimExportacao, setDataFimExportacao,
    selecaoFiltrosExportacao, setSelecaoFiltrosExportacao, ocultarMembros, setOcultarMembros,
    informacoesExportacao, setInformacoesExportacao, erroExportacao, gerandoPDF, abrirExportacao, exportarPDF,
  }
}
