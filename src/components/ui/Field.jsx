import { useState } from 'react'
import clsx from 'clsx'
import { Eye, EyeOff } from 'lucide-react'

const baseClasses =
  'w-full rounded-lg border border-ink-100 dark:border-ink-600 bg-paper-50 dark:bg-ink-900 px-3 py-2 text-sm text-ink-900 dark:text-paper-100 placeholder:text-ink-300 focus:border-scrub-500 focus:ring-1 focus:ring-scrub-500 outline-none transition-colors'

export function Label({ children, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-ink-500 dark:text-ink-300 uppercase tracking-wide">
      {children}
    </label>
  )
}

export function Input({ className, ...props }) {
  return <input className={clsx(baseClasses, className)} {...props} />
}

export function PasswordInput({ className, ...props }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input type={visible ? 'text' : 'password'} className={clsx(baseClasses, 'pr-10', className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        tabIndex={-1}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-300 hover:text-ink-500 dark:hover:text-ink-200 transition-colors"
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  )
}

export function Textarea({ className, ...props }) {
  return <textarea className={clsx(baseClasses, 'resize-none', className)} {...props} />
}

export function Select({ className, children, ...props }) {
  return (
    <select className={clsx(baseClasses, className)} {...props}>
      {children}
    </select>
  )
}
