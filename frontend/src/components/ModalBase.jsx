import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, useDragControls } from 'motion/react'

const seletorFocaveis = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled])',
  'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(',')

export default function ModalBase({ children, className, onClose, fecharNoBackdrop = false }) {
  const overlayRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const dragControls = useDragControls()
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const elementoAnterior = document.activeElement
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const dialog = overlayRef.current?.querySelector('[role="dialog"]')
    const primeiroFocavel = dialog?.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled])')
      || dialog?.querySelector(seletorFocaveis)
      ; (primeiroFocavel || dialog)?.focus()

    function aoPressionarTecla(evento) {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (evento.key !== 'Tab' || !dialog) return

      const focaveis = [...dialog.querySelectorAll(seletorFocaveis)]
      if (!focaveis.length) {
        evento.preventDefault()
        dialog.focus()
        return
      }
      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primeiro.focus()
      }
    }

    window.addEventListener('keydown', aoPressionarTecla)
    return () => {
      document.body.style.overflow = overflowAnterior
      window.removeEventListener('keydown', aoPressionarTecla)
      if (elementoAnterior instanceof HTMLElement) elementoAnterior.focus()
    }
  }, [])

  return createPortal(
    <motion.div
      ref={overlayRef}
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: .2, ease: 'easeOut' }}
      onMouseDown={(evento) => {
        if (fecharNoBackdrop && evento.target === evento.currentTarget) onCloseRef.current?.()
      }}
    >
      <motion.div
        className="modal-motion-panel"
        initial={{ opacity: 0, y: mobile ? 80 : 0, scale: mobile ? 1 : .96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: mobile ? 100 : 0, scale: mobile ? 1 : .96 }}
        transition={{ duration: .22, ease: [0.22, 1, 0.36, 1] }}
        drag={mobile ? 'y' : false}
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0, bottom: .25 }}
        onDragEnd={(_, info) => {
          if (mobile && (info.offset.y > 110 || info.velocity.y > 650)) onCloseRef.current?.()
        }}
      >
        <motion.div
          className="modal-drag-handle"
          aria-hidden="true"
          onPointerDown={(evento) => dragControls.start(evento)}
        ><span /></motion.div>
        {children}
      </motion.div>
    </motion.div>,
    document.body,
  )
}
