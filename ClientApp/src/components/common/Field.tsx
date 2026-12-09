import type { ReactNode } from 'react'

type FieldProps = {
  id: string
  label: string
  children: ReactNode
  hint?: ReactNode
  // 'inline' põe o rótulo à esquerda e o campo à direita quando há espaço (o ancestral precisa
  // ser um `@container`); em espaços estreitos volta a empilhar.
  layout?: 'stacked' | 'inline'
}

const WRAPPER_CLASSES = {
  stacked: 'flex min-w-0 flex-col gap-1.5',
  inline:
    'grid min-w-0 gap-1.5 py-3 @min-[40rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @min-[40rem]:items-center @min-[40rem]:gap-4',
}

function Field({ id, label, children, hint, layout = 'stacked' }: FieldProps) {
  return (
    <div className={WRAPPER_CLASSES[layout]}>
      <label htmlFor={id} className={`text-sm font-semibold text-ink ${layout === 'inline' ? '@min-[40rem]:text-right' : ''}`}>
        {label}
        {hint && <span className="ml-1 font-normal text-ink-muted">{hint}</span>}
      </label>
      {children}
    </div>
  )
}

export default Field
