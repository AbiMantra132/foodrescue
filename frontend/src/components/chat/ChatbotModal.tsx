import React, { useEffect, useRef, useState } from 'react';
import { Headphones, RotateCcw, Send, Wrench, X } from 'lucide-react';
import { extractApiError } from '../../api/axios';
import {
  chatService,
  type ChatbotAssistantMeta,
  type ChatbotRole,
  type SupportChatMessage,
} from '../../api/chatService';
import { ModalShell } from '../ui/ModalShell';

interface ChatbotModalProps {
  isOpen: boolean;
  onClose: () => void;
  role?: ChatbotRole;
  userName?: string;
  onActionTriggered?: (toolCalled: string) => void;
}

const DEFAULT_PROMPTS: Record<ChatbotRole, string[]> = {
  penyedia: [
    'cek status donasi saya',
    'panduan tambah surplus baru',
    'syarat lolos verifikasi admin',
  ],
  pengelola: [
    'cari makanan tersedia',
    'cek daftar klaim saya',
    'panduan ambil & bukti penerimaan',
  ],
  admin: [
    'lihat antrean perlu verifikasi',
    'cek batch prioritas mendesak',
    'ringkasan kriteria kurasi SOP',
  ],
};

const DEFAULT_TITLES: Record<ChatbotRole, string> = {
  penyedia: 'Asisten Mitra Penyedia',
  pengelola: 'Asisten Penerima & Pengelola',
  admin: 'Asisten Admin Verifikator',
};

function buildWelcomeMessage(role: ChatbotRole, userName: string): string {
  const templates: Record<ChatbotRole, string> = {
    penyedia: `Halo ${userName}. Saya Asisten Khusus Penyedia. Tanyakan status batch donasi atau panduan kelayakan verifikasi.`,
    pengelola: `Halo ${userName}. Saya Asisten Khusus Pengelola. Ketik "cari makanan tersedia" atau "klaim #ID" untuk mengajukan klaim.`,
    admin: `Halo ${userName}. Saya Asisten Khusus Admin Verifikator. Tanyakan daftar antrean inspeksi, detail batch, atau kriteria SOP kurasi.`,
  };

  return templates[role];
}

function formatMessageTime(iso?: string): string {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';

  return parsed.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function ChatMessageBubble({ message }: { message: SupportChatMessage }) {
  const isUser = message.sender === 'user';

  return (
    <div className={`motion-bubble flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
      {message.tool_called && (
        <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-[#ecfdf3] px-2.5 py-0.5 text-[10px] font-semibold text-[#166534]">
          <Wrench className="size-2.5" aria-hidden="true" />
          <span>Aksi: {message.tool_called}</span>
        </span>
      )}

      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs whitespace-pre-line ${
          isUser
            ? 'rounded-br-none bg-[#15803d] text-white'
            : 'rounded-bl-none border border-[#e6e4dd] bg-white text-[#0f172a]'
        }`}
      >
        {message.message}
      </div>

      {message.created_at && (
        <span className="mt-1 px-1 text-[10px] text-[#64748b]">
          {formatMessageTime(message.created_at)}
        </span>
      )}
    </div>
  );
}

export function ChatbotModal({
  isOpen,
  onClose,
  role = 'pengelola',
  userName = 'Mitra',
  onActionTriggered,
}: ChatbotModalProps) {
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [assistantMeta, setAssistantMeta] = useState<ChatbotAssistantMeta | null>(null);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;

    async function loadHistory() {
      await Promise.resolve();
      if (!active) return;

      setLoadingHistory(true);
      setError(null);

      try {
        const { assistant, messages: history } = await chatService.getChatHistory();
        if (!active) return;

        if (assistant) {
          setAssistantMeta(assistant);
        }

        if (history.length === 0) {
          setMessages([
            {
              sender: 'assistant',
              message: buildWelcomeMessage(role, userName),
              created_at: new Date().toISOString(),
            },
          ]);
        } else {
          setMessages(history);
        }
      } catch (err) {
        if (!active) return;
        setError(extractApiError(err, 'Gagal memuat riwayat percakapan.'));
      } finally {
        if (active) setLoadingHistory(false);
      }
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, [isOpen, role, userName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError(null);

    const optimisticId = `temp-${Date.now()}`;
    const optimisticMsg: SupportChatMessage = {
      id: optimisticId,
      sender: 'user',
      message: trimmed,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setInput('');

    try {
      const data = await chatService.sendChatMessage(trimmed);
      if (data.assistant) {
        setAssistantMeta(data.assistant);
      }

      const userMsg = data.user_message ?? optimisticMsg;
      const assistantMsg: SupportChatMessage = data.assistant_message ?? {
        sender: 'assistant',
        message: data.reply || 'Pesan diterima.',
        tool_called: data.tool_called ?? null,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [
        ...prev.filter((item) => item.id !== optimisticId),
        userMsg,
        assistantMsg,
      ]);

      if (data.tool_called && onActionTriggered) {
        onActionTriggered(data.tool_called);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((item) => item.id !== optimisticId));
      setInput(trimmed);
      setError(extractApiError(err, 'Gagal mengirim pesan ke Asisten FoodRescue.'));
    } finally {
      setSending(false);
    }
  };

  const handleReset = async () => {
    if (sending) return;
    setError(null);

    try {
      await chatService.resetChat();
      const title = assistantMeta?.assistant_label || DEFAULT_TITLES[role];
      setMessages([
        {
          sender: 'assistant',
          message: `Sesi ${title} dimulai ulang.`,
          created_at: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setError(extractApiError(err, 'Gagal mereset sesi percakapan.'));
    }
  };

  const quickPrompts = assistantMeta?.quick_prompts?.length
    ? assistantMeta.quick_prompts
    : DEFAULT_PROMPTS[role];
  const headerTitle = assistantMeta?.assistant_label || DEFAULT_TITLES[role];
  const memoryBadge =
    assistantMeta?.active_memory_driver === 'mongodb' ? 'MongoDB' : 'Database Lokal';
  const aiBadge = assistantMeta?.ai_ready ? 'AI Aktif' : 'Standby Mode';

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      titleId="chatbot-modal-title"
      maxWidthClass="max-w-md"
      className="flex h-[560px] flex-col overflow-hidden p-0"
    >
      <div className="flex items-center justify-between bg-[#15803d] p-4 text-white">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-lg bg-white/15">
            <Headphones className="size-4 text-white" aria-hidden="true" />
          </div>
          <div>
            <h3 id="chatbot-modal-title" className="text-sm font-bold leading-tight">
              {headerTitle}
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-100">
              <span className="motion-live-dot size-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
              <span>{aiBadge} · {memoryBadge}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex size-9 items-center justify-center rounded-lg text-white/85 transition-colors hover:bg-white/15 hover:text-white"
            aria-label="Mulai sesi baru"
            title="Mulai sesi baru"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-9 items-center justify-center rounded-lg text-white/85 transition-colors hover:bg-white/15 hover:text-white"
            aria-label="Tutup asisten"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-[#fcfbf8] p-4">
        {loadingHistory ? (
          <div className="py-8 text-center text-xs text-[#64748b]">
            Memuat riwayat percakapan...
          </div>
        ) : (
          <>
            {messages.map((msg, index) => (
              <ChatMessageBubble key={msg.id ?? index} message={msg} />
            ))}
            {sending && (
              <div className="motion-bubble flex items-start">
                <div
                  role="status"
                  aria-label="Asisten sedang mengetik"
                  className="inline-flex items-center gap-1 rounded-2xl rounded-bl-none border border-[#e6e4dd] bg-white px-3.5 py-2.5"
                >
                  <span className="motion-typing-dot size-1.5 rounded-full bg-[#15803d]" />
                  <span className="motion-typing-dot size-1.5 rounded-full bg-[#15803d]" />
                  <span className="motion-typing-dot size-1.5 rounded-full bg-[#15803d]" />
                </div>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div
          role="alert"
          className="border-t border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 border-t border-[#e6e4dd] bg-white px-3 pt-2.5">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => setInput(prompt)}
            className="motion-action min-h-8 rounded-full border border-[#e6e4dd] bg-[#f5f4ed] px-2.5 py-1 text-[11px] font-medium text-[#0f172a] hover:border-[#15803d] hover:bg-[#ecfdf3] hover:text-[#166534]"
          >
            {prompt}
          </button>
        ))}
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 bg-white p-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ketik pesan untuk Asisten FoodRescue..."
          className="portal-input flex-1 text-xs"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="motion-action inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#15803d] text-white hover:bg-[#166534] disabled:opacity-40"
          aria-label="Kirim pesan"
        >
          <Send className="size-4" aria-hidden="true" />
        </button>
      </form>
    </ModalShell>
  );
}

export default ChatbotModal;
