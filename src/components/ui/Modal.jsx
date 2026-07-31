import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 backdrop-blur-sm p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose?.()
          }}
        >
          <motion.div
            className={`w-full ${maxWidth} rounded-2xl bg-white dark:bg-ink-800 border border-ink-100 dark:border-ink-600 shadow-2xl max-h-[85vh] overflow-y-auto`}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.16 }}
          >
            <div className="flex items-center justify-between border-b border-ink-100 dark:border-ink-700 px-5 py-4">
              <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100">{title}</h2>
              <button
                onClick={onClose}
                className="rounded-md p-1 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-700"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
