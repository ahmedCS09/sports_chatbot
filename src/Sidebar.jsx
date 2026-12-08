import Icon from './Icon.jsx'

export default function Sidebar({ chats, activeId, open, onOpen, onDelete, onClose }) {
  return (
    <>
      {open && <div className="backdrop" onClick={onClose} />}
      <aside className={open ? 'sidebar open' : 'sidebar'} aria-label="Chat history">
        <div className="sidebar-top">
          <button type="button" className="new-chat" onClick={() => onOpen(null)}>
            <Icon name="plus" />
            New chat
          </button>
          <button type="button" className="icon-button mobile-only" aria-label="Close history" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>

        <h2>Your chats</h2>
        {!chats.length && <p className="note">Your chats will appear here.</p>}
        <ul>
          {chats.map((chat) => (
            <li key={chat.id} className={chat.id === activeId ? 'active' : ''}>
              <button
                type="button"
                className="chat-title"
                title={chat.title}
                aria-current={chat.id === activeId}
                onClick={() => onOpen(chat.id)}
              >
                {chat.title}
              </button>
              <button
                type="button"
                className="icon-button delete"
                aria-label={`Delete chat: ${chat.title}`}
                onClick={() => onDelete(chat)}
              >
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </>
  )
}
