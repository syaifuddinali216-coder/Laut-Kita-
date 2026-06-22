import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

// Polyfill window.storage untuk environment non-Claude
if (!window.storage) {
  const store: Record<string, string> = {}
  window.storage = {
    get: async (key: string) => {
      const value = store[key] ?? localStorage.getItem(key)
      if (value == null) throw new Error('not found')
      return { key, value, shared: false }
    },
    set: async (key: string, value: string) => {
      store[key] = value
      localStorage.setItem(key, value)
      return { key, value, shared: false }
    },
    delete: async (key: string) => {
      delete store[key]
      localStorage.removeItem(key)
      return { key, deleted: true, shared: false }
    },
    list: async (prefix?: string) => {
      const keys = Object.keys(store).filter(k => !prefix || k.startsWith(prefix))
      return { keys, shared: false }
    },
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
