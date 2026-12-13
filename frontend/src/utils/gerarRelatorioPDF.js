import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

const opcoes = {
  classificacoes: ['Receita', 'Despesa'],
  categorias: ['Dízimo', 'Oferta', 'Transferencia', 'Desp. Administrativa', 'Energia', 'Limpeza', 'Água', 'Subsídio Pastoral'],
  status: ['Pago', 'Pendente', 'Atrasado'],
  metodos: ['Dinheiro', 'PIX', 'Débito', 'Crédito', 'Boleto'],
  origens: ['Criciúma', 'Araranguá'],
}

const formatarMoeda = (valor) => Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const normalizar = (valor) => String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const formatarData = (valor) => {
  if (!valor) return '—'
  const [ano, mes, dia] = String(valor).slice(0, 10).split('-')
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : '—'
}
const texto = (valor) => String(valor ?? '—').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function gerarRelatorioPDF({ titulo, dataInicio, dataFim, filtros, informacoes, contas, saldos }) {
  const periodo = `${dataInicio ? formatarData(dataInicio) : 'Início disponível'} até ${dataFim ? formatarData(dataFim) : 'data atual'}`
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = { left: 15, right: 15, top: 43, bottom: 22 }
  const aplicado = Object.entries(filtros).flatMap(([chave, valores]) =>
    valores.length ? [`${chave}: ${valores.join(', ')}`] : []
  )
  const filtroResumo = aplicado.length ? aplicado.join(' | ') : 'Sem filtros adicionais'
  let cursorY = margin.top

  const tabela = (head, body, options = {}) => {
    autoTable(doc, {
      startY: cursorY,
      head: [head.map(texto)],
      body: body.map((row) => row.map(texto)),
      margin,
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 2.5, textColor: [42, 48, 56], lineColor: [226, 230, 236], lineWidth: 0.15, overflow: 'linebreak' },
      headStyles: { fillColor: [27, 35, 45], textColor: [243, 217, 122], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 249, 251] },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      ...options,
    })
    cursorY = doc.lastAutoTable.finalY + 9
  }

  const secao = (nome) => {
    if (cursorY > pageHeight - margin.bottom - 16) {
      doc.addPage()
      cursorY = margin.top
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(27, 35, 45)
    doc.text(texto(nome), margin.left, cursorY)
    cursorY += 5
  }

  const soma = (itens) => itens.reduce((total, conta) => total + (Number(conta.valor) || 0), 0)
  const filtradas = contas.filter((conta) => {
    const data = String(conta.data_vencimento || conta.data_pgto || '').slice(0, 10)
    const status = conta.status_conta || conta.status
    return (!dataInicio || !data || data >= dataInicio)
      && (!dataFim || !data || data <= dataFim)
      && (!filtros.classificacao.length || filtros.classificacao.includes(conta.classificacao))
      && (!filtros.categorias.length || filtros.categorias.some((cat) => normalizar(cat) === normalizar(conta.categoria)))
      && (!filtros.status.length || filtros.status.includes(status))
      && (!filtros.metodo.length || filtros.metodo.includes(conta.metodo_pgto))
      && (!filtros.origem.length || filtros.origem.includes(conta.origem))
  })

  const margemInferior = margin.bottom
  const desenharCabecalhoRodape = () => {
    const paginas = doc.internal.getNumberOfPages()
    for (let pagina = 1; pagina <= paginas; pagina += 1) {
      doc.setPage(pagina)
      doc.setFillColor(18, 24, 31)
      doc.rect(0, 0, pageWidth, 36, 'F')
      doc.setTextColor(243, 217, 122)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(17)
      doc.text('CELC Finanças', margin.left, 12)
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(11)
      doc.text(texto(titulo), margin.left, 20, { maxWidth: pageWidth - margin.left - margin.right })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.text(texto(periodo), margin.left, 27)
      doc.text(texto(`Emitido em ${new Date().toLocaleString('pt-BR')}`), margin.left, 32)
      const linhasFiltro = doc.splitTextToSize(texto(`Filtros: ${filtroResumo}`), pageWidth - margin.left - margin.right)
      doc.setTextColor(220, 225, 232)
      doc.setFontSize(7)
      doc.text(linhasFiltro.slice(0, 2), margin.left, 44)

      doc.setDrawColor(212, 175, 55)
      doc.line(margin.left, pageHeight - margemInferior + 2, pageWidth - margin.right, pageHeight - margemInferior + 2)
      doc.setTextColor(100, 110, 122)
      doc.setFontSize(8)
      doc.text('CELC Finanças', margin.left, pageHeight - 9)
      doc.text(`Página ${pagina} de ${paginas}`, pageWidth - margin.right, pageHeight - 9, { align: 'right' })
    }
  }

  doc.setProperties({ title: titulo, subject: `Relatório financeiro: ${periodo}`, author: 'CELC Finanças' })
  doc.setFont('helvetica', 'normal')

  if (informacoes.includes('resumo')) {
    secao('Resumo financeiro geral')
    const receitas = filtradas.filter((c) => c.classificacao === 'Receita')
    const despesas = filtradas.filter((c) => c.classificacao === 'Despesa')
    tabela(['Indicador', 'Valor'], [
      ['Total de receitas / entradas', formatarMoeda(soma(receitas))],
      ['Total de despesas / saídas', formatarMoeda(soma(despesas))],
      ['Resultado líquido', formatarMoeda(soma(receitas) - soma(despesas))],
      ['Quantidade de lançamentos', String(filtradas.length)],
    ], { columnStyles: { 1: { halign: 'right' } } })
  }

  if (informacoes.includes('saldos')) {
    secao('Saldos atuais')
    const banco = Number(saldos?.saldo_banco || 0)
    const dinheiro = Number(saldos?.saldo_dinheiro || 0)
    tabela(['Conta', 'Saldo'], [
      ['Saldo em banco (atual)', formatarMoeda(banco)],
      ['Saldo em dinheiro (atual)', formatarMoeda(dinheiro)],
      ['Saldo consolidado atual', formatarMoeda(banco + dinheiro)],
    ], { columnStyles: { 1: { halign: 'right' } } })
  }

  if (informacoes.includes('pendencias')) {
    secao('Pendências e atrasos no período')
    const abertas = filtradas.filter((c) => ['Pendente', 'Atrasado'].includes(c.status_conta || c.status))
    tabela(['Status', 'Quantidade', 'Valor total'], ['Pendente', 'Atrasado'].map((status) => {
      const grupo = abertas.filter((c) => (c.status_conta || c.status) === status)
      return [status, String(grupo.length), formatarMoeda(soma(grupo))]
    }), { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } } })
  }

  if (informacoes.includes('categoria')) {
    secao('Agrupamento por categoria')
    const grupos = [...new Set(filtradas.map((c) => c.categoria || 'Sem categoria'))]
    const totalEntradas = soma(filtradas.filter((c) => c.classificacao === 'Receita'))
    const totalSaidas = soma(filtradas.filter((c) => c.classificacao === 'Despesa'))
    tabela(['Categoria', 'Entradas', '% entradas', 'Saídas', '% saídas'], grupos.map((cat) => {
      const itens = filtradas.filter((c) => (c.categoria || 'Sem categoria') === cat)
      const entradas = soma(itens.filter((c) => c.classificacao === 'Receita'))
      const saidas = soma(itens.filter((c) => c.classificacao === 'Despesa'))
      return [cat, formatarMoeda(entradas), `${totalEntradas ? (entradas / totalEntradas * 100).toFixed(1) : '0,0'}%`,
        formatarMoeda(saidas), `${totalSaidas ? (saidas / totalSaidas * 100).toFixed(1) : '0,0'}%`]
    }), { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } } })
  }

  if (informacoes.includes('metodo')) {
    secao('Agrupamento por forma de pagamento')
    tabela(['Forma de pagamento', 'Entradas', 'Saídas', 'Total'], opcoes.metodos.map((metodo) => {
      const itens = filtradas.filter((c) => c.metodo_pgto === metodo)
      const entradas = soma(itens.filter((c) => c.classificacao === 'Receita'))
      const saidas = soma(itens.filter((c) => c.classificacao === 'Despesa'))
      return [metodo, formatarMoeda(entradas), formatarMoeda(saidas), formatarMoeda(entradas + saidas)]
    }), { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } } })
  }

  if (informacoes.includes('origem')) {
    secao('Agrupamento por origem')
    tabela(['Origem', 'Entradas', 'Saídas', 'Total'], opcoes.origens.map((origem) => {
      const itens = filtradas.filter((c) => c.origem === origem)
      const entradas = soma(itens.filter((c) => c.classificacao === 'Receita'))
      const saidas = soma(itens.filter((c) => c.classificacao === 'Despesa'))
      return [origem, formatarMoeda(entradas), formatarMoeda(saidas), formatarMoeda(entradas + saidas)]
    }), { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } } })
  }

  if (informacoes.includes('status')) {
    secao('Agrupamento por status')
    tabela(['Status', 'Quantidade', 'Valor total'], opcoes.status.map((status) => {
      const itens = filtradas.filter((c) => (c.status_conta || c.status) === status)
      return [status, String(itens.length), formatarMoeda(soma(itens))]
    }), { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } } })
  }

  const linhasLancamento = (itens, ocultarNomes = false) => itens.map((c) => [
    formatarData(c.data_vencimento || c.data_pgto), c.nome_conta, c.classificacao, c.categoria,
    c.status_conta || c.status, c.metodo_pgto, c.origem,
    ocultarNomes ? (c.membro_id || c.nome_membro ? 'Membro' : '—') : (c.nome_membro || '—'), formatarMoeda(c.valor),
  ])
  const colunasLancamento = ['Vencimento', 'Lançamento', 'Tipo', 'Categoria', 'Status', 'Pagamento', 'Origem', 'Membro', 'Valor']

  if (informacoes.includes('detalhada')) {
    secao('Tabela detalhada de lançamentos')
    tabela(colunasLancamento, linhasLancamento(filtradas, filtros.ocultarMembros),
      { styles: { fontSize: 6.5 }, columnStyles: { 8: { halign: 'right' } } })
  }

  if (informacoes.includes('abertas')) {
    secao('Contas pendentes e atrasadas')
    const abertas = filtradas.filter((c) => ['Pendente', 'Atrasado'].includes(c.status_conta || c.status))
    tabela(colunasLancamento, linhasLancamento(abertas, filtros.ocultarMembros),
      { styles: { fontSize: 6.5 }, columnStyles: { 8: { halign: 'right' } } })
  }

  if (informacoes.includes('maiores')) {
    secao('Maiores movimentações')
    const maiores = [...filtradas].sort((a, b) => Number(b.valor) - Number(a.valor)).slice(0, 10)
    tabela(colunasLancamento, linhasLancamento(maiores, filtros.ocultarMembros),
      { styles: { fontSize: 6.5 }, columnStyles: { 8: { halign: 'right' } } })
  }

  desenharCabecalhoRodape()
  const nomeBase = normalizar(titulo).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'relatorio-financeiro'
  const intervaloNome = dataInicio || dataFim ? `-${dataInicio || 'inicio'}-${dataFim || 'atual'}` : ''
  doc.save(`${nomeBase}${intervaloNome}.pdf`)
}
