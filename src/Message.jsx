import { memo, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Icon from './Icon.jsx'

const MARKDOWN_PARTS = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
  // Replies are text only; never load remote images.
  img: ({ alt }) => <span>{alt}</span>,
  // Wide tables scroll inside the bubble instead of stretching the page.
  table: ({ children }) => (
    <div className="table-scroll">
      <table>{children}</table>
    </div>
  ),
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  // The clipboard is only available on https and localhost.
  if (!navigator.clipboard) return null

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button type="button" className="action" onClick={copy}>
      <Icon name={copied ? 'check' : 'copy'} />
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

// memo: while one reply streams, the others are not re-rendered.
function Message({ message, onRetry }) {
  const { role, content, pending, stopped, error } = message

  if (role === 'user') {
    return <article className="message user">{content}</article>
  }

  return (
    <article className="message assistant">
      <span className="avatar" aria-hidden="true">
        🏅
      </span>
      <div className="reply">
        {content && (
          <div className="bubble">
            <Markdown remarkPlugins={[remarkGfm]} components={MARKDOWN_PARTS}>
              {content}
            </Markdown>
          </div>
        )}
        {pending && !content && !error && (
          <div className="bubble typing" role="status" aria-label="Thinking">
            <span />
            <span />
            <span />
          </div>
        )}
        {stopped && <p className="note">Stopped.</p>}
        {error && <p className="error">{error}</p>}
        {!pending && (
          <div className="actions">
            {content && <CopyButton text={content} />}
            {onRetry && (
              <button type="button" className="action" onClick={onRetry}>
                <Icon name="retry" />
                Try again
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

export default memo(Message)
