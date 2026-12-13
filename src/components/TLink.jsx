import { useApp } from '../lib/app.jsx'

/** Internal link that plays the page transition before navigating. */
export default function TLink({ to, children, onClick, className, ...rest }) {
  const { go } = useApp()
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return
        e.preventDefault()
        go(to)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}

export function Btn({ to, variant = 'solid', children, className = '', ...rest }) {
  const inner = (
    <>
      <span>{children}</span>
      <span className="btn-arrow">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    </>
  )
  if (to) return <TLink to={to} className={`btn btn--${variant} ${className}`} {...rest}>{inner}</TLink>
  return <button className={`btn btn--${variant} ${className}`} {...rest}>{inner}</button>
}
