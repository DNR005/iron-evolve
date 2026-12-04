import React, { useState, useEffect, useRef } from 'react';
import { forgeChatAPI } from '../api/client';
import {
  Bot,
  Send,
  User,
  Sparkles,
  Dumbbell,
  RefreshCw,
  Clock,
  Flame,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const ForgeAI = () => {
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const suggestedPrompts = [
    'How is my workout going?',
    'Which workout should I do now?',
    "What about tomorrow's workout?",
    'What about if I miss one day?',
    'What is my next workout?'
  ];

  const fetchConversations = async () => {
    try {
      const res = await forgeChatAPI.getConversations();
      setConversations(res.data);
      if (res.data && res.data.length > 0 && !activeConvId) {
        selectConversation(res.data[0].id);
      } else if (!res.data || res.data.length === 0) {
        // Welcome message
        setMessages([
          {
            id: 'welcome',
            sender: 'forge_ai',
            content: "Head Trainer here. Ask me anything about today's session, tomorrow's plan, or how to adapt if you miss a workout.",
          }
        ]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const selectConversation = async (id) => {
    try {
      setActiveConvId(id);
      const res = await forgeChatAPI.getConversation(id);
      setMessages(res.data.messages || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (textToSend) => {
    const text = (textToSend || inputText).trim();
    if (!text || loading) return;

    setInputText('');
    setLoading(true);

    // Optimistic user message
    const tempUserMsg = {
      id: `temp-${Date.now()}`,
      sender: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await forgeChatAPI.sendMessage(text, activeConvId);
      if (!activeConvId && res.data.conversation_id) {
        setActiveConvId(res.data.conversation_id);
      }
      setMessages((prev) => [...prev, res.data.message]);
    } catch (err) {
      console.error('Chat error:', err);
      const errorDetail = err.response?.data?.error;
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'forge_ai',
          content: errorDetail || 'Trainer connection failed. Verify local Ollama server is running.',
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-w-4xl mx-auto font-sans">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#e6dfd3]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#171513] flex items-center justify-center text-[#fbfaf8] shadow-xs">
            <Bot className="w-5 h-5 text-[#801426]" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-[#171513]">AI Gym Trainer</h1>
            <p className="text-xs text-[#70685e] italic">Live training advisory & workout adaptation</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveConvId(null);
            setMessages([
              {
                id: `welcome-${Date.now()}`,
                sender: 'forge_ai',
                content: "Coach here. What are we targeting today?",
              }
            ]);
          }}
          className="py-1.5 px-3 rounded-xl bg-[#f5f0e6] hover:bg-[#e6dfd3] text-[#171513] text-xs font-bold border border-[#e6dfd3] cursor-pointer active:scale-[0.96] transition-all duration-150"
        >
          New Consultation
        </button>
      </div>

      {/* Suggested Quick Action Pills */}
      <div className="py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {suggestedPrompts.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSendMessage(prompt)}
            className="whitespace-nowrap px-3 py-1.5 rounded-full bg-[#ffffff] border border-[#e6dfd3] hover:border-[#801426] text-[11px] font-bold text-[#70685e] hover:text-[#801426] active:scale-[0.96] transition-all duration-150 cursor-pointer shadow-2xs"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Messages Log */}
      <div className="flex-1 overflow-y-auto space-y-4 py-4 pr-1">
        {messages.map((m) => {
          const isUser = m.sender === 'user';
          return (
            <div
              key={m.id}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                  isUser
                    ? 'bg-[#171513] text-[#fbfaf8]'
                    : 'bg-[#f5f0e6] border border-[#e6dfd3] text-[#c29d59]'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[80%] rounded-2xl p-4 text-xs font-medium leading-relaxed whitespace-pre-wrap ${
                  isUser
                    ? 'bg-[#171513] text-[#fbfaf8] rounded-tr-none'
                    : 'bg-[#ffffff] text-[#171513] border border-[#e6dfd3] rounded-tl-none shadow-xs'
                }`}
              >
                {m.content ? m.content.replace(/\*{1,3}/g, '').trim() : ''}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#70685e] italic">
            <span className="w-2 h-2 rounded-full bg-[#c29d59] animate-pulse" />
            <span>Coach is analyzing live database...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="pt-3 border-t border-[#e6dfd3] flex items-center gap-2"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask your coach (e.g. Which workout should I do now?)"
          className="flex-1 px-4 py-3 rounded-xl bg-[#ffffff] border border-[#e6dfd3] text-sm font-medium text-[#171513] placeholder-[#a8a29e] focus:outline-none focus:border-[#801426]"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || loading}
          className="py-3 px-5 rounded-xl bg-[#801426] hover:bg-[#630c1c] text-[#ffffff] font-bold text-xs flex items-center gap-2 cursor-pointer active:scale-[0.96] transition-all duration-150 disabled:opacity-40 shadow-xs"
        >
          <span>Ask</span>
          <Send className="w-3.5 h-3.5 text-[#ffffff]" />
        </button>
      </form>
    </div>
  );
};
