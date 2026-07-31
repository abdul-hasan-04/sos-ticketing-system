import clsx from 'clsx'

const palette = ['bg-scrub-500', 'bg-amber-500', 'bg-ink-400', 'bg-crit-500', 'bg-scrub-700']

function hashName(name = '') {
  let h = 0
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h)
  return Math.abs(h) % palette.length
}

export default function Avatar({ name = '?', size = 'md', className }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const sizes = { sm: 'h-6 w-6 text-[10px]', md: 'h-9 w-9 text-xs', lg: 'h-12 w-12 text-sm' }

  return (
    <div
      className={clsx(
        'flex items-center justify-center rounded-full font-semibold text-white shrink-0',
        palette[hashName(name)],
        sizes[size],
        className
      )}
      title={name}
    >
      {initials}
    </div>
  )
}
