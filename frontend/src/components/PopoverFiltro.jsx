import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import './PopoverFiltro.css'

export default function PopoverFiltro({ label, resumo, children, className = '', options, value, onChange, id: idProp }) {
  const [aberto, setAberto] = useState(false)
  const [alinharDireita, setAlinharDireita] = useState(false)
  const generatedId = useId()
  const id = idProp || generatedId
  const raizRef = useRef(null)
  const botaoRef = useRef(null)
  const modoSelecaoUnica = Array.isArray(options)
  const resumoAtual = resumo ?? options?.find((opcao) => String(opcao.value) === String(value))?.label ?? ''

  function selecionarOpcao(valor) {
    onChange?.({ target: { value: valor }, currentTarget: { value: valor } })
    setAberto(false)
    botaoRef.current?.focus()
  }

  useEffect(() => {
    if (!aberto) return undefined

    function tratarCliqueFora(evento) {
      if (!raizRef.current?.contains(evento.target)) setAberto(false)
    }
    function tratarTecla(evento) {
      if (evento.key === 'Escape') {
        setAberto(false)
        botaoRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', tratarCliqueFora)
    document.addEventListener('keydown', tratarTecla)
    return () => {
      document.removeEventListener('pointerdown', tratarCliqueFora)
      document.removeEventListener('keydown', tratarTecla)
    }
  }, [aberto])

  return (
    <div className={`popover-filtro ${className}`} ref={raizRef}>
      <span className="popover-filtro-label">{label}</span>
      <button
        ref={botaoRef}
        id={`${id}-trigger`}
        type="button"
        className="popover-filtro-trigger"
        aria-label={`${label}: ${resumoAtual}`}
        aria-haspopup="true"
        aria-expanded={aberto}
        aria-controls={`${id}-panel`}
        onClick={() => {
          if (!aberto) {
            const larguraPopover = Math.min(340, window.innerWidth - 40)
            setAlinharDireita(raizRef.current.getBoundingClientRect().left + larguraPopover > window.innerWidth - 12)
          }
          setAberto((estado) => !estado)
        }}
      >
        <span className="popover-filtro-resumo">{resumoAtual}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {aberto && (
          <div className="popover-filtro-animado" key="popover-open">
            <motion.button type="button" className="popover-filtro-backdrop" aria-label="Fechar opções" onClick={() => setAberto(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .18 }} />
            <motion.div
              id={`${id}-panel`}
              className={`popover-filtro-panel${alinharDireita ? ' alinhado-direita' : ''}`}
              role={modoSelecaoUnica ? 'radiogroup' : 'group'}
              aria-labelledby={`${id}-trigger`}
              initial={window.matchMedia('(max-width: 768px)').matches ? { opacity: 0, y: 56 } : { opacity: 0, y: -4, scale: .96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={window.matchMedia('(max-width: 768px)').matches ? { opacity: 0, y: 70 } : { opacity: 0, y: -4, scale: .96 }}
              transition={{ duration: .2, ease: [0.22, 1, 0.36, 1] }}
            >
              {modoSelecaoUnica ? options.map((opcao) => (
                <label className="popover-filtro-opcao" key={opcao.value}>
                  <input
                    type="radio"
                    name={`${id}-option`}
                    value={opcao.value}
                    checked={String(value ?? '') === String(opcao.value)}
                    onChange={() => selecionarOpcao(opcao.value)}
                  />
                  <span>{opcao.label}</span>
                </label>
              )) : children}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
