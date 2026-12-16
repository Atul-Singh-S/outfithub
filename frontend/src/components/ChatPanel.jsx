import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import api, { errMsg } from '../api/client'

const SUGGESTIONS = ['Suggest an outfit for a wedding', 'What size should I pick?', 'Where is my last order?']

export default function ChatPanel() {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const endRef = useRef(null)

  // Lets other parts of the page (e.g. the homepage banner) open the chat.
  useEffect(() => {
    const h = () => setOpen(true)
    window.addEventListener('outfithub:open-chat', h)
    return () => window.removeEventListener('outfithub:open-chat', h)
  }, [])

  useEffect(() => {
    if (open && !loaded) {
      api.get('/ai/history')
        .then((r) => setMsgs(r.data.map((m) => ({ role: m.role, content: m.content }))))
        .catch(() => {})
        .finally(() => setLoaded(true))
    }
  }, [open, loaded])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, sending, open])

  const send = async (text) => {
    const content = (text ?? input).trim()
    if (!content || sending) return
    setInput('')
    setMsgs((m) => [...m, { role: 'user', content }])
    setSending(true)
    try {
      const { data } = await api.post('/ai/chat', { message: content })
      setMsgs((m) => [...m, { role: 'assistant', content: data.reply }])
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', content: errMsg(e), error: true }])
    } finally {
      setSending(false)
    }
  }

  const clear = async () => {
    try { await api.delete('/ai/history'); setMsgs([]) } catch (e) {}
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-xl text-bg shadow-lg transition hover:opacity-85"
        aria-label="Open AI stylist"
      >
        {open ? '✕' : '✦'}
      </button>

      {open && (
        <div className="card fixed bottom-24 right-4 z-40 flex h-[32rem] max-h-[75vh] w-[calc(100vw-2rem)] flex-col overflow-hidden shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="font-display text-xl">OutfitHub Stylist</p>
              <p className="text-xs text-muted">Sizing, outfits, orders</p>
            </div>
            <button onClick={clear} className="text-xs text-muted hover:text-red-600">Clear chat</button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {msgs.length === 0 && loaded && (
              <div className="space-y-2">
                <p className="text-muted">Hi! Ask me anything about our clothes. Try:</p>
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="block w-full rounded-lg border border-line px-3 py-2 text-left hover:bg-ink/5">{s}</button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 ${
                  m.role === 'user' ? 'bg-ink text-bg'
                  : m.error ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
                  : 'bg-ink/5'}`}>
                  {m.role === 'user' ? m.content : (
                    <div className="[&_ol]:list-decimal [&_ol]:pl-5 [&_p:not(:last-child)]:mb-2 [&_ul]:list-disc [&_ul]:pl-5">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="flex gap-1 rounded-2xl bg-ink/5 px-4 py-3">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send() }} className="flex gap-2 border-t border-line p-3">
            <input className="input" placeholder="Ask about sizes, outfits, orders…" value={input} maxLength={1000} onChange={(e) => setInput(e.target.value)} />
            <button className="btn btn-primary" disabled={sending || !input.trim()}>Send</button>
          </form>
        </div>
      )}
    </>
  )
}
