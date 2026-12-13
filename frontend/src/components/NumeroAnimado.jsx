import { useEffect, useRef, useState } from 'react'

const formatadorPadrao = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

function lerPreferenciaMovimentoReduzido() {
  return typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export default function NumeroAnimado({ valor, formatar = (numero) => formatadorPadrao.format(numero), duracao = 700, className }) {
  const valorFinal = Number.isFinite(Number(valor)) ? Number(valor) : 0
  const [valorExibido, setValorExibido] = useState(lerPreferenciaMovimentoReduzido() ? valorFinal : 0)
  const valorExibidoRef = useRef(valorExibido)

  useEffect(() => {
    if (lerPreferenciaMovimentoReduzido()) {
      setValorExibido(valorFinal)
      return undefined
    }

    let quadro
    let inicio
    const valorInicial = valorExibidoRef.current
    const delta = valorFinal - valorInicial

    if (delta === 0) return undefined

    function animar(timestamp) {
      if (inicio === undefined) inicio = timestamp
      const progresso = Math.min((timestamp - inicio) / duracao, 1)
      const suavizado = 1 - (1 - progresso) ** 3
      const novoValor = valorInicial + delta * suavizado
      valorExibidoRef.current = novoValor
      setValorExibido(novoValor)
      if (progresso < 1) quadro = window.requestAnimationFrame(animar)
    }

    quadro = window.requestAnimationFrame(animar)
    return () => window.cancelAnimationFrame(quadro)
  }, [valorFinal, duracao])

  return formatar(valorExibido)
}