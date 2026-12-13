import { useEffect, useMemo, useState } from 'react'
import api from '../services/api'

const meses = [
  { valor: '01', nome: 'Jan' }, { valor: '02', nome: 'Fev' }, { valor: '03', nome: 'Mar' },
  { valor: '04', nome: 'Abr' }, { valor: '05', nome: 'Mai' }, { valor: '06', nome: 'Jun' },
  { valor: '07', nome: 'Jul' }, { valor: '08', nome: 'Ago' }, { valor: '09', nome: 'Set' },
  { valor: '10', nome: 'Out' }, { valor: '11', nome: 'Nov' }, { valor: '12', nome: 'Dez' },
]

export function useDadosGraficos() {
  const [contas, setContas] = useState([])
  const [carregando, setCarregando] = useState(false)
  const anoAtual = String(new Date().getFullYear())
  const [anoSelecionado, setAnoSelecionado] = useState(anoAtual)
  const [origemSelecionada, setOrigemSelecionada] = useState('todas')
  const [criterioDataPizza, setCriterioDataPizza] = useState('pagamento')
  const [metaArrecadacao, setMetaArrecadacao] = useState(5000)
  const [mostrarMeta, setMostrarMeta] = useState(true)

  useEffect(() => {
    async function carregarDados() {
      setCarregando(true)
      try {
        const [respostaContas, respostaConfig] = await Promise.all([
          api.get('/contas'), api.get('contas/configuracoes'),
        ])
        const dadosContas = Array.isArray(respostaContas.data)
          ? respostaContas.data
          : (respostaContas.data.contas || respostaContas.data.dados || [])
        setContas(dadosContas)
        setMetaArrecadacao(Number(respostaConfig.data?.dados?.meta_arrecadacao) || 0)
      } catch (erro) {
        console.error('Erro ao carregar dados dos gráficos:', erro)
      } finally {
        setCarregando(false)
      }
    }
    carregarDados()
  }, [])

  const anosDisponiveis = useMemo(() => {
    const anos = new Set([anoAtual])
    contas.forEach((conta) => {
      const dataRef = conta.data_vencimento || conta.data_pgto
      if (dataRef) {
        const ano = String(dataRef).split('T')[0].split('-')[0]
        if (ano) anos.add(ano)
      }
    })
    return [...anos].sort((a, b) => b.localeCompare(a))
  }, [contas, anoAtual])

  const contasFiltradas = useMemo(() => contas.filter((conta) => {
    if (origemSelecionada !== 'todas' && conta.origem !== origemSelecionada) return false
    const dataRef = conta.data_vencimento || conta.data_pgto
    if (!dataRef) return false
    return String(dataRef).split('T')[0].split('-')[0] === anoSelecionado
  }), [contas, anoSelecionado, origemSelecionada])

  const dadosMensais = useMemo(() => meses.map((mes) => {
    const doMes = contasFiltradas.filter((conta) => {
      const dataRef = conta.data_vencimento || conta.data_pgto || ''
      return dataRef && String(dataRef).split('T')[0].split('-')[1] === mes.valor
    })
    const receitas = doMes.filter((conta) => conta.classificacao === 'Receita').reduce((soma, conta) => soma + (Number(conta.valor) || 0), 0)
    const despesas = doMes.filter((conta) => conta.classificacao === 'Despesa').reduce((soma, conta) => soma + (Number(conta.valor) || 0), 0)
    return { mes: mes.nome, receitas, despesas, meta: Number(metaArrecadacao) || 0 }
  }), [contasFiltradas, metaArrecadacao])

  const contasDistribuicaoFiltradas = useMemo(() => contas.filter((conta) => {
    if (origemSelecionada !== 'todas' && conta.origem !== origemSelecionada) return false
    const dataReferencia = criterioDataPizza === 'pagamento'
      ? (conta.data_pgto || conta.data_pagamento)
      : conta.data_vencimento
    if (!dataReferencia) return false
    return String(dataReferencia).split('T')[0].split('-')[0] === anoSelecionado
  }), [contas, origemSelecionada, criterioDataPizza, anoSelecionado])

  const dadosDistribuicao = useMemo(() => {
    const grupos = new Map()
    contasDistribuicaoFiltradas.filter((conta) => conta.classificacao === 'Receita').forEach((conta) => {
      const categoria = conta.categoria || 'Outros'
      grupos.set(categoria, (grupos.get(categoria) || 0) + (Number(conta.valor) || 0))
    })
    return Array.from(grupos.entries()).map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor)
  }, [contasDistribuicaoFiltradas])

  const dadosDistribuicaoDespesas = useMemo(() => {
    const grupos = new Map()
    contasDistribuicaoFiltradas.filter((conta) => conta.classificacao === 'Despesa').forEach((conta) => {
      const categoria = conta.categoria || 'Outros'
      grupos.set(categoria, (grupos.get(categoria) || 0) + (Number(conta.valor) || 0))
    })
    return Array.from(grupos.entries()).map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor)
  }, [contasDistribuicaoFiltradas])

  return {
    carregando, anoSelecionado, setAnoSelecionado, origemSelecionada, setOrigemSelecionada, criterioDataPizza, setCriterioDataPizza,
    metaArrecadacao, mostrarMeta, setMostrarMeta, anosDisponiveis, dadosMensais, dadosDistribuicao, dadosDistribuicaoDespesas
  }
}
