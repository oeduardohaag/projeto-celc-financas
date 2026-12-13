import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { AlertTriangle, CheckCircle2, CircleAlert, Info } from 'lucide-react'
import './ConfirmDialog.css'

export default function ConfirmDialog({ open, title, description, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', variant = 'default', loading = false, feedback, onConfirm, onCancel }) {
  const cancelRef = useRef(null)
  const callbacks = useRef({ onCancel, loading })
  const dragControls = useDragControls()
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches

  useEffect(() => { callbacks.current = { onCancel, loading } }, [onCancel, loading])
  useEffect(() => {
    if (!open) return undefined
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    cancelRef.current?.focus()
    const keyHandler = (event) => {
      if (event.key === 'Escape' && !callbacks.current.loading) callbacks.current.onCancel?.()
    }
    window.addEventListener('keydown', keyHandler)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', keyHandler)
      if (previousFocus instanceof HTMLElement) previousFocus.focus()
    }
  }, [open])

  return createPortal(<AnimatePresence>
    {open && <motion.div className="confirm-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .18 }} onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) onCancel?.() }}>
      <motion.section className={`confirm-dialog ${variant === 'danger' ? 'confirm-danger' : ''}`} role={feedback ? 'status' : 'alertdialog'} aria-modal="true" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-description" initial={{ opacity: 0, y: mobile ? 72 : 0, scale: mobile ? 1 : .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: mobile ? 80 : 0, scale: mobile ? 1 : .96 }} transition={{ duration: .2, ease: [0.22, 1, .36, 1] }} drag={mobile ? 'y' : false} dragListener={false} dragControls={dragControls} dragConstraints={{ top: 0 }} dragElastic={{ top: 0, bottom: .25 }} onDragEnd={(_, info) => { if (mobile && !loading && (info.offset.y > 90 || info.velocity.y > 550)) onCancel?.() }}>
        <div className="confirm-drag-handle" onPointerDown={(event) => dragControls.start(event)} aria-hidden="true">
          <span />
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {feedback ? <motion.div key="feedback" className={`confirm-feedback confirm-feedback-${feedback.tipo || 'info'}`} initial={{ opacity: 0, y: 8, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: .18 }}>
            <span className="confirm-icon">
              {feedback.tipo === 'success' ? <CheckCircle2 size={23} /> : feedback.tipo === 'error' ? <CircleAlert size={23} /> : <Info size={23} />}
            </span>
            <h2 id="confirm-dialog-title">
              {feedback.title}
            </h2>
            <p id="confirm-dialog-description">
              {feedback.message}
            </p>
            <motion.button type="button" className="confirm-submit confirm-feedback-close" onClick={onCancel} whileTap={{ scale: .97 }} transition={{ duration: .14 }}>
              Concluir
            </motion.button>
          </motion.div> : <motion.div key="confirm" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .16 }}>
            <div className="confirm-dialog-content">
              <span className="confirm-icon"><AlertTriangle size={21} /></span>
              <div>
                <h2 id="confirm-dialog-title">{title}</h2>
                <p id="confirm-dialog-description">{description}</p>
              </div>
            </div>
            <footer className="confirm-actions"><motion.button ref={cancelRef} type="button" className="confirm-cancel" onClick={onCancel} disabled={loading} whileTap={{ scale: .97 }} transition={{ duration: .14 }}>{cancelLabel}</motion.button><motion.button type="button" className="confirm-submit" onClick={onConfirm} disabled={loading} aria-busy={loading} whileTap={{ scale: .97 }} transition={{ duration: .14 }}>{loading && <span className="loading-spinner" aria-hidden="true" />}{loading ? 'Processando...' : confirmLabel}</motion.button></footer>
          </motion.div>}
        </AnimatePresence>
      </motion.section>
    </motion.div>}
  </AnimatePresence>, document.body)
}
