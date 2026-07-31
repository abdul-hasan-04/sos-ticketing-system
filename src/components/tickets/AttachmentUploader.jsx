import { useCallback, useEffect, useRef, useState } from 'react'
import { FileText, Upload, Trash2, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import ImageLightbox from './ImageLightbox'

const IMAGE_URL_TTL = 60 * 30 // 30 minutes — long enough for a viewing session

function isImage(a) {
  return (a.mime_type ?? '').startsWith('image/')
}

export default function AttachmentUploader({ ticketId, isStaff = false }) {
  const { profile } = useAuth()
  const [attachments, setAttachments] = useState([])
  const [imageUrls, setImageUrls] = useState({}) // id -> signed url
  const [uploading, setUploading] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const replaceInputRef = useRef(null)
  const replaceTargetRef = useRef(null)

  const canManage = (a) => isStaff || a.uploaded_by === profile?.id

  const fetchAttachments = useCallback(async () => {
    if (!ticketId) return
    const { data } = await supabase
      .from('ticket_attachments')
      .select('*')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: false })
    setAttachments(data ?? [])
  }, [ticketId])

  useEffect(() => {
    fetchAttachments()
  }, [fetchAttachments])

  // Sign URLs for every image attachment so they can render inline / in the lightbox
  useEffect(() => {
    const images = attachments.filter(isImage)
    if (images.length === 0) return
    let cancelled = false
    Promise.all(
      images.map(async (a) => {
        const { data } = await supabase.storage.from('ticket-attachments').createSignedUrl(a.file_path, IMAGE_URL_TTL)
        return [a.id, data?.signedUrl]
      })
    ).then((pairs) => {
      if (cancelled) return
      setImageUrls((prev) => ({ ...prev, ...Object.fromEntries(pairs.filter(([, url]) => url)) }))
    })
    return () => { cancelled = true }
  }, [attachments])

  const uploadFile = async (file, { replaceId, replacePath } = {}) => {
    const path = `${ticketId}/${Date.now()}-${file.name}`
    const { error: uploadError } = await supabase.storage.from('ticket-attachments').upload(path, file)
    if (uploadError) throw uploadError

    if (replaceId) {
      const { error: updateError } = await supabase
        .from('ticket_attachments')
        .update({ file_path: path, file_name: file.name, file_size: file.size, mime_type: file.type })
        .eq('id', replaceId)
      if (updateError) throw updateError
      if (replacePath) await supabase.storage.from('ticket-attachments').remove([replacePath])
      setImageUrls((prev) => { const next = { ...prev }; delete next[replaceId]; return next })
    } else {
      const { error: insertError } = await supabase.from('ticket_attachments').insert({
        ticket_id: ticketId,
        uploaded_by: profile.id,
        file_path: path,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type,
      })
      if (insertError) throw insertError
    }
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !ticketId) return
    setUploading(true)
    try {
      await uploadFile(file)
      toast.success('Attachment uploaded')
      fetchAttachments()
    } catch (err) {
      toast.error(err.message ?? 'Upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const startReplace = (attachment) => {
    replaceTargetRef.current = attachment
    replaceInputRef.current?.click()
  }

  const handleReplaceFile = async (e) => {
    const file = e.target.files?.[0]
    const target = replaceTargetRef.current
    if (!file || !target) return
    setUploading(true)
    try {
      await uploadFile(file, { replaceId: target.id, replacePath: target.file_path })
      toast.success('Image replaced')
      setLightboxIndex(null)
      fetchAttachments()
    } catch (err) {
      toast.error(err.message ?? 'Replace failed')
    } finally {
      setUploading(false)
      e.target.value = ''
      replaceTargetRef.current = null
    }
  }

  const handleDelete = async (attachment) => {
    if (!window.confirm(`Delete "${attachment.file_name}"? This can't be undone.`)) return
    try {
      await supabase.storage.from('ticket-attachments').remove([attachment.file_path])
      const { error } = await supabase.from('ticket_attachments').delete().eq('id', attachment.id)
      if (error) throw error
      toast.success('Attachment deleted')
      setLightboxIndex(null)
      setAttachments((prev) => prev.filter((a) => a.id !== attachment.id))
    } catch (err) {
      toast.error(err.message ?? 'Delete failed')
    }
  }

  const openFile = async (path) => {
    const { data } = await supabase.storage.from('ticket-attachments').createSignedUrl(path, 60)
    if (data?.signedUrl) window.open(data.signedUrl, '_blank')
  }

  const images = attachments.filter(isImage)
  const files = attachments.filter((a) => !isImage(a))
  const lightboxImages = images.filter((a) => imageUrls[a.id]).map((a) => ({ ...a, url: imageUrls[a.id] }))

  return (
    <div>
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-3">
          {images.map((a, i) => (
            <div key={a.id} className="relative group aspect-square rounded-lg overflow-hidden bg-paper-100 dark:bg-ink-700">
              {imageUrls[a.id] ? (
                <button
                  onClick={() => setLightboxIndex(lightboxImages.findIndex((li) => li.id === a.id))}
                  className="w-full h-full"
                >
                  <img src={imageUrls[a.id]} alt={a.file_name} className="w-full h-full object-cover" />
                </button>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-ink-300 text-xs">Loading…</div>
              )}
              {canManage(a) && (
                <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 p-1 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => startReplace(a)}
                    className="p-1 rounded bg-white/90 text-ink-700 hover:bg-white"
                    title="Replace image"
                  >
                    <RefreshCw size={12} />
                  </button>
                  <button
                    onClick={() => handleDelete(a)}
                    className="p-1 rounded bg-white/90 text-crit-600 hover:bg-white"
                    title="Delete image"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <div className="space-y-2 mb-3">
          {files.map((a) => (
            <div
              key={a.id}
              className="w-full flex items-center gap-2 rounded-lg border border-ink-100 dark:border-ink-700 px-3 py-2 text-sm hover:bg-paper-100 dark:hover:bg-ink-700 transition-colors"
            >
              <button onClick={() => openFile(a.file_path)} className="flex items-center gap-2 flex-1 min-w-0 text-left">
                <FileText size={16} className="text-scrub-600 shrink-0" />
                <span className="truncate text-ink-700 dark:text-paper-100">{a.file_name}</span>
                <span className="ml-auto text-xs text-ink-300 shrink-0">{Math.round((a.file_size ?? 0) / 1024)} KB</span>
              </button>
              {canManage(a) && (
                <button onClick={() => handleDelete(a)} className="text-ink-300 hover:text-crit-500 shrink-0" title="Delete file">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {attachments.length === 0 && <p className="text-xs text-ink-300 mb-3">No attachments yet.</p>}

      <label className="inline-flex items-center gap-2 text-sm font-medium text-scrub-600 hover:text-scrub-700 cursor-pointer">
        <Upload size={15} />
        {uploading ? 'Uploading…' : 'Attach a file or image'}
        <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
      </label>
      <input ref={replaceInputRef} type="file" accept="image/*" className="hidden" onChange={handleReplaceFile} />

      {lightboxIndex !== null && (
        <ImageLightbox
          images={lightboxImages}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onPrev={() => setLightboxIndex((i) => (i - 1 + lightboxImages.length) % lightboxImages.length)}
          onNext={() => setLightboxIndex((i) => (i + 1) % lightboxImages.length)}
          onDelete={handleDelete}
          onReplace={startReplace}
          canManage={canManage(lightboxImages[lightboxIndex] ?? {})}
        />
      )}
    </div>
  )
}
