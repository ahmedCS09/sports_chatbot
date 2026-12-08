// Chat history lives in this browser's localStorage. Each chat has its own key,
// so two open tabs do not overwrite each other's chats.
const PREFIX = 'sportsmate:chat:'
const MAX_CHATS = 50

export const newestFirst = (a, b) => b.updatedAt - a.updatedAt

export function removeChat(id) {
  try {
    localStorage.removeItem(PREFIX + id)
  } catch (error) {
    console.warn('Could not delete the chat:', error.message)
  }
}

export function saveChat(chat) {
  try {
    localStorage.setItem(PREFIX + chat.id, JSON.stringify(chat))
  } catch (error) {
    // Storage can be full or blocked. The chat still works, it just is not kept.
    console.warn('Could not save the chat:', error.message)
  }
}

export function loadChats() {
  const chats = []
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(PREFIX)) continue
      try {
        const chat = JSON.parse(localStorage.getItem(key))
        if (!chat?.id || !Array.isArray(chat.messages)) continue
        // A reply still pending here was cut off by a reload or a closed tab.
        chat.messages = chat.messages.map(({ pending, ...m }) =>
          pending ? { ...m, stopped: true } : m,
        )
        chats.push(chat)
      } catch {
        // Skip a damaged entry and keep the rest.
      }
    }
  } catch (error) {
    console.warn('Chat history is unavailable:', error.message)
  }

  chats.sort(newestFirst)
  chats.splice(MAX_CHATS).forEach((chat) => removeChat(chat.id))
  return chats
}
