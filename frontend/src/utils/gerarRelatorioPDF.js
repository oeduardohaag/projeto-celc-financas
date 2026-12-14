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

  const graficoPizza = (nome, classificacao) => {
    const itens = filtradas.filter((conta) => conta.classificacao === classificacao)
    const grupos = new Map()
    itens.forEach((conta) => {
      const categoria = conta.categoria || 'Sem categoria'
      grupos.set(categoria, (grupos.get(categoria) || 0) + Math.abs(Number(conta.valor) || 0))
    })
    const dados = [...grupos.entries()].map(([categoria, valor]) => ({ categoria, valor })).sort((a, b) => b.valor - a.valor)
    const total = dados.reduce((soma, item) => soma + item.valor, 0)
    const altura = Math.max(58, Math.min(dados.length, 9) * 6 + 12)

    if (cursorY + altura > pageHeight - margin.bottom - 5) {
      doc.addPage()
      cursorY = margin.top
    }
    secao(nome)

    if (!dados.length || total <= 0) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(110, 120, 132)
      doc.text('Sem lançamentos para exibir com os filtros selecionados.', margin.left, cursorY + 8)
      cursorY += 20
      return
    }

    const cores = [[212, 175, 55], [46, 125, 82], [57, 106, 168], [190, 92, 65], [126, 87, 194], [31, 142, 150], [205, 132, 34], [103, 117, 130], [168, 69, 101]]
    const centroX = margin.left + 27
    const centroY = cursorY + 28
    const raio = 22
    let anguloInicial = -Math.PI / 2
    dados.forEach((item, indice) => {
      const anguloFinal = anguloInicial + (item.valor / total) * Math.PI * 2
      const cor = cores[indice % cores.length]
      doc.setFillColor(...cor)
      const passos = Math.max(1, Math.ceil((anguloFinal - anguloInicial) / (Math.PI / 24)))
      for (let passo = 0; passo < passos; passo += 1) {
        const inicio = anguloInicial + (anguloFinal - anguloInicial) * passo / passos
        const fim = anguloInicial + (anguloFinal - anguloInicial) * (passo + 1) / passos
        doc.triangle(
          centroX, centroY,
          centroX + Math.cos(inicio) * raio, centroY + Math.sin(inicio) * raio,
          centroX + Math.cos(fim) * raio, centroY + Math.sin(fim) * raio,
          'F',
        )
      }
      anguloInicial = anguloFinal
    })

    const legendaX = margin.left + 58
    dados.slice(0, 9).forEach((item, indice) => {
      const y = cursorY + 8 + indice * 6
      const cor = cores[indice % cores.length]
      doc.setFillColor(...cor)
      doc.roundedRect(legendaX, y - 2.7, 3.2, 3.2, .6, .6, 'F')
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(42, 48, 56)
      const percentual = `${(item.valor / total * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
      doc.text(texto(item.categoria), legendaX + 5, y, { maxWidth: 61 })
      doc.text(percentual, pageWidth - margin.right - 28, y, { align: 'right' })
      doc.text(formatarMoeda(item.valor), pageWidth - margin.right, y, { align: 'right' })
    })
    if (dados.length > 9) {
      doc.setFontSize(7)
      doc.setTextColor(110, 120, 132)
      doc.text(`Mais ${dados.length - 9} categorias incluídas no total.`, legendaX + 5, cursorY + 8 + 9 * 6)
    }
    cursorY += altura + 3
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

  if (informacoes.includes('grafico_receitas')) {
    graficoPizza('Distribuição de receitas por categoria', 'Receita')
  }

  if (informacoes.includes('grafico_despesas')) {
    graficoPizza('Distribuição de despesas por categoria', 'Despesa')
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
