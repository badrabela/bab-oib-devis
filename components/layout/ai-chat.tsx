'use client'

import { useState, useRef, useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import { Send, X, Bot, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

interface Msg { role: 'user' | 'assistant'; content: string }

export function AIChat() {
  const { chatOpen, setChatOpen, toggleChat, currentCompany } = useAppStore()
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, streaming])

  async function send() {
    const text = input.trim()
    if (!text || streaming) return
    const next: Msg[] = [...messages, { role: 'user', content: text }]
    setMessages(next)
    setInput('')
    setStreaming(true)
    try {
      const resp = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company: currentCompany, messages: next }),
      })
      if (!resp.ok || !resp.body) throw new Error('Réponse invalide')
      const reader = resp.body.getReader()
      const dec = new TextDecoder()
      let acc = ''
      setMessages([...next, { role: 'assistant', content: '' }])
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        acc += dec.decode(value, { stream: true })
        setMessages([...next, { role: 'assistant', content: acc }])
      }
    } catch (e) {
      setMessages([...next, { role: 'assistant', content: `Erreur : ${e instanceof Error ? e.message : 'inconnue'}` }])
    } finally {
      setStreaming(false)
    }
  }

  if (!chatOpen) {
    return (
      <button
        onClick={toggleChat}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-[#0F1729] px-4 py-3 text-white shadow-lg hover:bg-[#1A1A2E]"
      >
        <span className="text-sm font-medium">Assistant IA</span>
        <Badge variant="secondary" className="bg-[#003A70] text-white text-[10px] px-1.5 py-0.5">BETA</Badge>
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#003A70] to-[#00A86B] flex items-center justify-center">
          <Bot className="h-5 w-5 text-white" />
        </div>
      </button>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-96 max-w-[90vw] h-[520px] flex flex-col rounded-2xl bg-[#0F1729] shadow-xl overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-white">Assistant IA · {currentCompany}</span>
          <Badge variant="secondary" className="bg-[#003A70] text-white text-[10px] px-1.5 py-0.5">BETA</Badge>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setChatOpen(false)} className="text-slate-400 hover:text-white hover:bg-white/10 h-8 w-8">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#003A70] to-[#00A86B] flex items-center justify-center flex-shrink-0">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div className="text-sm text-slate-300">
              Je vois les devis, factures et rapports en cours. Demande par exemple :
              <ul className="mt-2 space-y-1 text-xs text-slate-400">
                <li>· « Résume mon mois »</li>
                <li>· « Qui n&apos;a pas encore payé ? »</li>
                <li>· « Rédige une relance pour la facture FA-… »</li>
              </ul>
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#003A70] to-[#00A86B] flex items-center justify-center flex-shrink-0">
                <Bot className="h-3.5 w-3.5 text-white" />
              </div>
            )}
            <div className={`text-sm rounded-xl px-3 py-2 max-w-[85%] whitespace-pre-wrap ${m.role === 'user' ? 'bg-[#003A70] text-white' : 'bg-white/5 text-slate-200'}`}>
              {m.content || (streaming && i === messages.length - 1 ? '…' : '')}
            </div>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-white/10">
        <div className="relative">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder="Posez votre question…"
            disabled={streaming}
            className="bg-white/5 border-white/10 text-white placeholder:text-slate-500 pr-10"
          />
          <Button
            size="icon"
            onClick={send}
            disabled={streaming || !input.trim()}
            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 bg-[#00A86B] hover:bg-[#00A86B]/80"
          >
            {streaming ? <Loader2 className="h-3.5 w-3.5 text-white animate-spin" /> : <Send className="h-3.5 w-3.5 text-white" />}
          </Button>
        </div>
      </div>
    </div>
  )
}
