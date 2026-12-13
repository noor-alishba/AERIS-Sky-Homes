/** Splits text into masked words for headline reveals. `lines` = array of strings rendered on separate lines. */
export default function Split({ as: Tag = 'h2', lines, text, className = '', reveal = 'words', delay, ...rest }) {
  const ls = lines || [text]
  return (
    <Tag className={className} data-reveal={reveal || undefined} data-delay={delay} aria-label={ls.join(' ')} {...rest}>
      {ls.map((line, i) => (
        <span key={i} style={{ display: 'block' }} aria-hidden="true">
          {line.split(' ').map((w, j) => (
            <span className="sw" key={j}>
              <span>{w}</span>
              {j < line.split(' ').length - 1 ? ' ' : ''}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  )
}
