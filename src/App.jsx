import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './App.css'
import { loadChats, newestFirst, removeChat, saveChat } from './history.js'
import Icon from './Icon.jsx'
import Message from './Message.jsx'
import Sidebar from './Sidebar.jsx'

const NO_MESSAGES = []
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const isTouch = window.matchMedia('(pointer: coarse)').matches
// Keep in step with the sidebar breakpoint in App.css.
const WIDE_SCREEN = '(min-width: 861px)'

// Returns the list with a change applied to the last message of one chat.
const changeReply = (chats, chatId, change) =>
  chats.map((chat) =>
    chat.id === chatId
      ? { ...chat, messages: [...chat.messages.slice(0, -1), change(chat.messages.at(-1))] }
      : chat,
  )

const TOPICS = [
  { icon: '📖', label: 'Rules', prompt: 'Explain the offside rule' },
  { icon: '🏆', label: 'Events', prompt: 'Tell me about the Olympic Games' },
  { icon: '⭐', label: 'Players', prompt: 'Give me a profile of Lionel Messi' },
  { icon: '👥', label: 'Teams', prompt: 'Tell me about Real Madrid' },
  { icon: '💪', label: 'Training', prompt: 'How do I build stamina?' },
  { icon: '🧭', label: 'Guidance', prompt: 'I am a beginner. How do I choose a sport?' },
]

function App() {
  const [stored] = useState(loadChats)
  const [chats, setChats] = useState(stored)
  const [activeId, setActiveId] = useState(stored[0]?.id ?? null) // null = new chat
  const [showHistory, setShowHistory] = useState(false) // small screens only
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState(null)
  const [atBottom, setAtBottom] = useState(true)
  const abortRef = useRef(null)
  const replyingRef = useRef(null) // id of the chat being answered
  const savedRef = useRef(new WeakSet(stored))
  const scrollRef = useRef(null)
  const followRef = useRef(true) // keep scrolling as the reply grows
  const inputRef = useRef(null)
  const messages = chats.find((chat) => chat.id === activeId)?.messages ?? NO_MESSAGES

  // Save every chat that changed.
  useEffect(() => {
    for (const chat of chats) {
      if (savedRef.current.has(chat)) continue
      saveChat(chat)
      savedRef.current.add(chat)
    }
  }, [chats])

  useEffect(() => {
    fetch('/api/status')
      .then((res) => res.json())
      .then((data) => setMode(data.mode))
      .catch(() => setMode(null))
  }, [])

  // Follow the newest text unless the reader has scrolled up.
  useLayoutEffect(() => {
    const area = scrollRef.current
    if (!messages.length) area.scrollTop = 0
    else if (followRef.current) area.scrollTop = area.scrollHeight
  }, [messages])

  // Grow the question box with its text (CSS caps the height).
  useLayoutEffect(() => {
    const box = inputRef.current
    box.style.height = 'auto'
    box.style.height = `${box.scrollHeight}px`
  }, [input])

  // Close the history drawer with Escape, or when the screen becomes wide.
  useEffect(() => {
    if (!showHistory) return
    const wide = window.matchMedia(WIDE_SCREEN)
    const close = () => setShowHistory(false)
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    wide.addEventListener('change', close)
    return () => {
      window.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', close)
    }
  }, [showHistory])

  function followLatest() {
    followRef.current = true
    setAtBottom(true)
  }

  function handleScroll() {
    const area = scrollRef.current
    const near = area.scrollHeight - area.scrollTop - area.clientHeight < 80
    followRef.current = near
    setAtBottom(near)
  }

  function jumpToLatest() {
    followLatest()
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }

  async function ask(question, previous = messages) {
    const text = question.trim()
    if (!text || busy) return

    const history = [...previous, { role: 'user', content: text }]
    const controller = new AbortController()
    abortRef.current = controller
    const chatId = activeId ?? newId()
    replyingRef.current = chatId
    const chat = {
      id: chatId,
      title: history[0].content.slice(0, 60),
      updatedAt: Date.now(),
      messages: [...history, { role: 'assistant', content: '', pending: true }],
    }
    setChats((list) => [chat, ...list.filter((c) => c.id !== chatId)].sort(newestFirst))
    setActiveId(chatId)
    setInput('')
    setBusy(true)
    followLatest()

    // Update only the reply that is currently being written.
    const update = (change) => {
      if (abortRef.current !== controller) return
      setChats((list) => changeReply(list, chatId, change))
    }

    const handle = (event) => {
      if (event.type === 'text') {
        update((m) => ({ ...m, content: m.content + event.text }))
      } else if (event.type === 'error') {
        update((m) => ({ ...m, error: event.message }))
      }
    }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || `Request failed (${res.status}).`)
      }

      // The reply arrives as one JSON object per line.
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      let finished = false
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += value
        const lines = buffer.split('\n')
        buffer = lines.pop()
        for (const line of lines) {
          if (!line) continue
          const event = JSON.parse(line)
          if (event.type === 'done' || event.type === 'error') finished = true
          handle(event)
        }
      }
      if (!finished) throw new Error('The connection dropped before the answer finished.')
    } catch (error) {
      if (error.name !== 'AbortError') {
        const message =
          error instanceof TypeError && /failed to fetch|networkerror|load failed/i.test(error.message)
            ? 'Could not reach the chat server. Make sure the app server is running ("npm run dev" or "npm start") and try again.'
            : error.message
        update((m) => ({ ...m, error: message }))
      }
    } finally {
      if (abortRef.current === controller) {
        update((m) => ({ ...m, pending: false }))
        abortRef.current = null
        setBusy(false)
      }
    }
  }

  // Asks the last question again, replacing a failed or stopped reply.
  function retry() {
    ask(messages.at(-2).content, messages.slice(0, -2))
  }

  // Stops the answer in progress, if any.
  function stop() {
    if (!abortRef.current) return
    abortRef.current.abort()
    abortRef.current = null
    setBusy(false)
    const chatId = replyingRef.current
    setChats((list) =>
      changeReply(list, chatId, (m) => ({ ...m, pending: false, stopped: true })),
    )
  }

  function openChat(id) {
    if (id !== activeId) stop()
    setActiveId(id)
    setShowHistory(false)
    followLatest()
    if (!isTouch) inputRef.current.focus()
  }

  function deleteChat(chat) {
    if (!window.confirm(`Delete the chat "${chat.title}"?`)) return
    if (chat.id === replyingRef.current) stop()
    removeChat(chat.id)
    setChats((list) => list.filter((c) => c.id !== chat.id))
    if (chat.id === activeId) setActiveId(null)
  }

  function handleKeyDown(e) {
    // On phones Enter adds a new line; the send button sends.
    if (e.key !== 'Enter' || e.shiftKey || isTouch || e.nativeEvent.isComposing) return
    e.preventDefault()
    ask(input)
  }

  return (
    <div className="layout">
      <Sidebar
        chats={chats}
        activeId={activeId}
        open={showHistory}
        onOpen={openChat}
        onDelete={deleteChat}
        onClose={() => setShowHistory(false)}
      />

      <div className="app" inert={showHistory}>
        <header>
          <button
            type="button"
            className="icon-button mobile-only"
            aria-label="Open chat history"
            aria-expanded={showHistory}
            onClick={() => setShowHistory(true)}
          >
            <Icon name="menu" />
          </button>
          <div className="brand">
            <h1>
              <span aria-hidden="true">🏅</span> SportsMate
            </h1>
            <p>Rules, events, players, teams and training</p>
          </div>
          {mode && (
            <span className={`badge ${mode}`}>{mode === 'ai' ? 'AI' : 'Offline'}</span>
          )}
          <button
            type="button"
            className="icon-button mobile-only"
            aria-label="New chat"
            onClick={() => openChat(null)}
          >
            <Icon name="plus" />
          </button>
        </header>

        <main ref={scrollRef} onScroll={handleScroll}>
          {!messages.length ? (
            <div className="welcome">
              <h2>What would you like to know?</h2>
              <p>Pick a topic or type your own question.</p>
              <ul>
                {TOPICS.map((topic) => (
                  <li key={topic.label}>
                    <button type="button" className="card" onClick={() => ask(topic.prompt)}>
                      <span className="card-icon" aria-hidden="true">
                        {topic.icon}
                      </span>
                      <strong>{topic.label}</strong>
                      <span className="card-prompt">{topic.prompt}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {mode === 'offline' && (
                <p className="note">
                  Offline mode answers only a small set of topics. Add an API key (see the
                  README) to ask anything.
                </p>
              )}
            </div>
          ) : (
            <div className="column" aria-live="polite">
              {messages.map((m, i) => (
                <Message
                  key={`${activeId}-${i}`}
                  message={m}
                  onRetry={
                    !busy && i === messages.length - 1 && (m.error || m.stopped)
                      ? retry
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </main>

        <footer>
          {messages.length > 0 && !atBottom && (
            <button
              type="button"
              className="icon-button jump"
              aria-label="Jump to latest message"
              onClick={jumpToLatest}
            >
              <Icon name="down" />
            </button>
          )}

          {messages.length > 0 && (
            <nav aria-label="Topics">
              {TOPICS.map((topic) => (
                <button key={topic.label} type="button" disabled={busy} onClick={() => ask(topic.prompt)}>
                  <span aria-hidden="true">{topic.icon}</span> {topic.label}
                </button>
              ))}
            </nav>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              ask(input)
            }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about any sport…"
              aria-label="Your question"
              maxLength={2000}
              autoFocus={!isTouch}
            />
            {busy ? (
              <button key="stop" type="button" className="send" aria-label="Stop" onClick={stop}>
                <Icon name="stop" />
              </button>
            ) : (
              <button key="send" type="submit" className="send" aria-label="Send" disabled={!input.trim()}>
                <Icon name="send" />
              </button>
            )}
          </form>
          <p className="disclaimer">Answers can be wrong or out of date. Check important facts.</p>
        </footer>
      </div>
    </div>
  )
}

export default App
