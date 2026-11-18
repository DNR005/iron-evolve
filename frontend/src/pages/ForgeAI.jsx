import React, { useState, useEffect, useRef } from 'react';
import { forgeChatAPI } from '../api/client';
import {
  Bot,
  Send,
  Sparkles,
  Plus,
  Trash2,
  Database,
  Cpu,
  RefreshCw,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export const ForgeAI = () => {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestedPrompts, setSuggestedPrompts] = useState([]);
  const [errorBanner, setErrorBanner] = useState('');
  const [reindexing, setReindexing] = useState(false);
  const [reindexSuccess, setReindexSuccess] = useState('');
  const [showContextId, setShowContextId] = useState(null);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = async () => {
    try {
      const res = await forgeChatAPI.getConversations();
      setConversations(res.data);
      if (res.data.length > 0 && !activeConversationId) {
        selectConversation(res.data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadSuggested = async () => {
    try {
      const res = await forgeChatAPI.getSuggestedPrompts();
      setSuggestedPrompts(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadConversations();
    loadSuggested();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const selectConversation = async (id) => {
    setActiveConversationId(id);
    try {
      const res = await forgeChatAPI.getConversation(id);
      setMessages(res.data.messages || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
  };

  const handleDeleteConversation = async (id, e) => {
    e.stopPropagation();
    try {
      await forgeChatAPI.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        handleNewChat();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || loading) return;

    setErrorBanner('');
    setInputMessage('');

    // Optimistically append user message to UI
    const tempUserMsg = {
      id: Date.now(),
      sender: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    try {
      const res = await forgeChatAPI.sendMessage(text, activeConversationId);
      if (res.data?.conversation_id && !activeConversationId) {
        setActiveConversationId(res.data.conversation_id);
        loadConversations();
      }
      setMessages((prev) => [...prev, res.data.message]);
    } catch (err) {
      const errMsg = err.response?.data?.error || 'FORGE AI is currently unavailable. Please verify local Ollama is running on port 11434.';
      setErrorBanner(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleReindex = async () => {
    setReindexing(true);
    setReindexSuccess('');
    try {
      const res = await forgeChatAPI.reindex();
      setReindexSuccess(`Indexed ${res.data.indexed_documents} fitness memories into ChromaDB!`);
      setTimeout(() => setReindexSuccess(''), 4000);
    } catch (err) {
      setErrorBanner('Failed to trigger ChromaDB re-index.');
    } finally {
      setReindexing(false);
    }
  };

  return (
    <div className="h-[calc(100vh-7rem)] flex gap-4 overflow-hidden">
      {/* Sidebar: Conversations & Local Stack Status */}
      <div className="w-72 bg-[#0c1018] border border-[#1b2233] rounded-2xl flex flex-col shrink-0 overflow-hidden shadow-xl hidden md:flex">
        {/* New Chat Button */}
        <div className="p-3.5 border-b border-[#1b2233]">
          <button
            onClick={handleNewChat}
            className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-red-950/30 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Fitness Inquiry</span>
          </button>
        </div>

        {/* Conversation History List */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
          <div className="px-2 py-1 text-[10px] font-mono uppercase text-zinc-400 font-semibold">
            History ({conversations.length})
          </div>
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            return (
              <div
                key={conv.id}
                onClick={() => selectConversation(conv.id)}
                className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between group transition-all ${
                  isActive
                    ? 'bg-red-950/20 border-red-500/50 text-white font-medium'
                    : 'bg-[#10141f] border-transparent text-zinc-400 hover:text-white hover:bg-[#141a27]'
                }`}
              >
                <span className="truncate flex-1 pr-2">{conv.title}</span>
                <button
                  onClick={(e) => handleDeleteConversation(conv.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-red-400 transition-opacity"
                  title="Delete chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Local AI Architecture Badge */}
        <div className="p-3.5 border-t border-[#1b2233] bg-[#0a0d14] text-[11px] font-mono space-y-2">
          <div className="flex items-center justify-between text-zinc-300">
            <span className="flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-purple-400" /> Model:</span>
            <span className="text-white font-bold">qwen3:1.7b</span>
          </div>
          <div className="flex items-center justify-between text-zinc-300">
            <span className="flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-blue-400" /> Vector RAG:</span>
            <span className="text-emerald-400 font-bold">ChromaDB</span>
          </div>
          <button
            onClick={handleReindex}
            disabled={reindexing}
            className="w-full mt-2 py-1.5 px-2 rounded-lg bg-[#141a27] hover:bg-[#1c2436] border border-[#232d44] text-[10px] text-zinc-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${reindexing ? 'animate-spin' : ''}`} />
            <span>Sync Vector Memory</span>
          </button>
        </div>
      </div>

      {/* Main Conversational Window */}
      <div className="flex-1 bg-[#0c1018] border border-[#1b2233] rounded-2xl flex flex-col overflow-hidden shadow-xl">
        {/* Chat Window Header */}
        <div className="h-14 px-6 border-b border-[#1b2233] flex items-center justify-between bg-[#0e121c]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-red-600 to-purple-600 flex items-center justify-center text-white">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white font-mono">FORGE AI</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-800/40 text-emerald-300">
                  RAG Active
                </span>
              </div>
            </div>
          </div>

          <div className="text-xs font-mono text-zinc-400 hidden sm:block">
            Connected to user PostgreSQL &amp; Chroma context
          </div>
        </div>

        {reindexSuccess && (
          <div className="px-4 py-2 bg-emerald-950/40 border-b border-emerald-800/40 text-emerald-300 text-xs font-mono flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{reindexSuccess}</span>
          </div>
        )}

        {errorBanner && (
          <div className="p-3 bg-red-950/40 border-b border-red-800/60 text-red-300 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button onClick={() => setErrorBanner('')} className="text-zinc-400 hover:text-white font-mono text-xs">
              ✕
            </button>
          </div>
        )}

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600/20 to-purple-600/20 border border-red-500/30 flex items-center justify-center text-red-400 mb-4">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold font-mono text-white mb-1">
                FORGE AI Fitness Intelligence
              </h3>
              <p className="text-xs text-zinc-400 max-w-md mb-6 leading-relaxed">
                I am grounded in your body composition, workout volume, and nutritional budget.
                Ask me to adjust today's training, suggest high-protein meals, or analyze your progress.
              </p>

              {/* Suggested Questions Grid */}
              <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                {suggestedPrompts.slice(0, 6).map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(prompt)}
                    className="p-3 rounded-xl bg-[#121724] hover:bg-[#182030] border border-[#1f283d] hover:border-red-500/40 text-xs text-zinc-300 hover:text-white transition-all cursor-pointer"
                  >
                    "{prompt}"
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id || idx}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-red-600 to-purple-600 flex items-center justify-center text-white shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-2xl rounded-2xl p-4 text-xs leading-relaxed ${
                    isUser
                      ? 'bg-red-600 text-white shadow-md shadow-red-950/20'
                      : 'bg-[#131826] border border-[#212b40] text-zinc-200'
                  }`}>
                    <div className="whitespace-pre-wrap">{msg.content}</div>

                    {/* Expandable Retrieved Context Snippet */}
                    {!isUser && msg.retrieved_context_snippet && (
                      <div className="mt-3 pt-2.5 border-t border-[#1f283d]">
                        <button
                          type="button"
                          onClick={() => setShowContextId(showContextId === (msg.id || idx) ? null : (msg.id || idx))}
                          className="text-[10px] font-mono text-zinc-400 hover:text-zinc-200 flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldCheck className="w-3 h-3 text-emerald-400" />
                          <span>Retrieved Personal Fitness Context</span>
                          {showContextId === (msg.id || idx) ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                        {showContextId === (msg.id || idx) && (
                          <div className="mt-2 p-2.5 rounded-lg bg-[#0d111a] border border-[#1a2233] text-[10px] font-mono text-zinc-400 whitespace-pre-wrap max-h-40 overflow-y-auto">
                            {msg.retrieved_context_snippet}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex gap-3 justify-start">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-red-600 to-purple-600 flex items-center justify-center text-white shrink-0 mt-0.5">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-4 rounded-2xl bg-[#131826] border border-[#212b40] flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-bounce" />
                <div className="w-2 h-2 rounded-full bg-red-500 animate-bounce [animation-delay:0.2s]" />
                <div className="w-2 h-2 rounded-full bg-red-500 animate-bounce [animation-delay:0.4s]" />
                <span className="text-[11px] font-mono text-zinc-400 ml-1">Analyzing context with Qwen 3 1.7B...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-[#1b2233] bg-[#0e121c]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask FORGE AI anything about your workouts, calories, or body composition..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              className="flex-1 px-4 py-3 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-xs font-mono placeholder-zinc-400 focus:outline-none focus:border-red-500 transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !inputMessage.trim()}
              className="py-3 px-5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-md shadow-red-950/40"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
