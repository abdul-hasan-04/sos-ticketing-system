import { useEffect, useRef, useState } from 'react'
import { Send, Lock } from 'lucide-react'
import { useTicketChat } from '../../hooks/useTicketChat'
import { useAuth } from '../../context/AuthContext'
import Avatar from '../ui/Avatar'
import Button from '../ui/Button'
import clsx from 'clsx'

export default function TicketChat({ ticketId, isStaff }) {
  const { profile } = useAuth()
  const { messages, sendMessage } = useTicketChat(ticketId, { includeInternal: isStaff })
  const [text, setText] = useState('')
  const [asNote, setAsNote] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    await sendMessage(text, asNote)
    setText('')
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 max-h-80">
        {messages.length === 0 && (
          <p className="text-sm text-ink-300 text-center py-8">No messages yet. Say hello 👋</p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === profile?.id
          return (
            <div key={m.id} className={clsx('flex gap-2', mine && 'flex-row-reverse')}>
              <Avatar name={m.sender?.full_name ?? '?'} size="sm" />
              <div className={clsx('max-w-[75%]', mine && 'items-end flex flex-col')}>
                <div
                  className={clsx(
                    'rounded-2xl px-3.5 py-2 text-sm',
                    m.is_internal_note
                      ? 'bg-amber-100 dark:bg-ink-700 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-ink-600'
                      : mine
                        ? 'bg-scrub-600 text-white'
                        : 'bg-paper-100 dark:bg-ink-700 text-ink-800 dark:text-paper-100'
                  )}
                >
                  {m.is_internal_note && (
                    <span className="flex items-center gap-1 text-[10px] font-semibold uppercase mb-1 opacity-80">
                      <Lock size={10} /> Internal note
                    </span>
                  )}
                  {m.body}
                </div>
                <span className="text-[10px] text-ink-300 mt-1">
                  {m.sender?.full_name} · {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="mt-3 border-t border-ink-100 dark:border-ink-700 pt-3">
        {isStaff && (
          <label className="flex items-center gap-2 text-xs text-ink-400 mb-2 cursor-pointer select-none">
            <input type="checkbox" checked={asNote} onChange={(e) => setAsNote(e.target.checked)} className="accent-scrub-600" />
            Post as internal note (hidden from employee)
          </label>
        )}
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={asNote ? 'Write an internal note…' : 'Write a message…'}
            className="flex-1 rounded-lg border border-ink-100 dark:border-ink-600 bg-paper-50 dark:bg-ink-900 px-3 py-2 text-sm focus:border-scrub-500 focus:ring-1 focus:ring-scrub-500 outline-none"
          />
          <Button type="submit" icon={Send} size="md">Send</Button>
        </div>
      </form>
    </div>
  )
}
