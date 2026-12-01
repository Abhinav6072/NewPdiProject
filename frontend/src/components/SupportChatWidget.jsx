import React, { useState } from 'react';
import { MessageSquare, MessageCircle, X, Send, Sparkles } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { buildQuickWhatsAppChatLink } from '../utils/whatsapp';

function SupportChatWidget() {
  const { config } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am the PDI 360 points AI Support Assistant. Ask me about inspection packages, service cities, booking steps, or policies.',
    },
  ]);

  const settings = config?.settings || {};
  const waHref = buildQuickWhatsAppChatLink(
    settings.whatsappNumber || settings.supportPhone,
    settings.brandName || 'PDI 360 points'
  );

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const question = input.trim();
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setInput('');
    setLoading(true);
    try {
      const res = await axios.post('/api/ai/support-chat', { message: question });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.data.reply, escalated: res.data.escalated }]);
    } catch (_) {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Unable to reach support assistant right now. Please use WhatsApp or the Contact page.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Floating WhatsApp Icon ABOVE AI Assistant */}
      {!open && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          title="Book or Chat on WhatsApp"
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-xl transition-transform hover:scale-105"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-sm font-bold">WhatsApp</span>
        </a>
      )}

      {open ? (
        <div className="w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[480px]">
          <div className="bg-slate-950 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-400" />
              <span className="font-semibold text-sm">{settings.brandName || 'PDI 360 points'} AI Assistant</span>
            </div>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50 text-sm">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-orange-500 text-white'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && <div className="text-xs text-slate-400">Checking approved service details...</div>}
          </div>

          <form onSubmit={sendMessage} className="p-2.5 bg-white border-t border-slate-200 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about packages, cities..."
              className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="p-2 rounded-lg bg-slate-950 text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-slate-950 text-white shadow-xl border border-slate-700 hover:bg-slate-900 transition-transform hover:scale-105"
        >
          <MessageSquare className="w-4 h-4 text-orange-400" />
          <span className="text-sm font-semibold">AI Assistant</span>
        </button>
      )}
    </div>
  );
}

export default SupportChatWidget;
