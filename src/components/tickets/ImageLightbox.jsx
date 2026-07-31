import { AnimatePresence, motion } from 'framer-motion'
import { X, ChevronLeft, ChevronRight, Trash2, RefreshCw, Download } from 'lucide-react'

export default function ImageLightbox({
  images,
  index,
  onClose,
  onPrev,
  onNext,
  onDelete,
  onReplace,
  canManage,
}) {
  const image = images[index]
  if (!image) return null

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-950/90 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-white/80 hover:text-white p-2 rounded-lg hover:bg-white/10" aria-label="Close">
          <X size={22} />
        </button>

        {images.length > 1 && (
          <>
            <button
              onClick={onPrev}
              className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-2 rounded-full hover:bg-white/10"
              aria-label="Previous image"
            >
              <ChevronLeft size={26} />
            </button>
            <button
              onClick={onNext}
              className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-2 rounded-full hover:bg-white/10"
              aria-label="Next image"
            >
              <ChevronRight size={26} />
            </button>
          </>
        )}

        <motion.div
          key={image.id}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.15 }}
          className="max-w-[90vw] max-h-[80vh] flex flex-col items-center"
        >
          <img
            src={image.url}
            alt={image.file_name}
            className="max-w-[90vw] max-h-[70vh] rounded-lg object-contain shadow-2xl"
          />
          <div className="mt-4 flex items-center gap-2 flex-wrap justify-center">
            <span className="text-white/70 text-xs font-mono px-2">{image.file_name}</span>
            <a
              href={image.url}
              download={image.file_name}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-lg px-3 py-1.5"
            >
              <Download size={13} /> Download
            </a>
            {canManage && (
              <>
                <button
                  onClick={() => onReplace(image)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-lg px-3 py-1.5"
                >
                  <RefreshCw size={13} /> Replace
                </button>
                <button
                  onClick={() => onDelete(image)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-crit-600/80 hover:bg-crit-600 rounded-lg px-3 py-1.5"
                >
                  <Trash2 size={13} /> Delete
                </button>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
