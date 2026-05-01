'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, MessageCircle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils/cn';

interface Conversation {
  id: string;
  trainer_id: string;
  student_id: string;
  last_message_at: string;
  partner: {
    id: string;
    full_name: string;
    avatar_url: string | null;
    role: 'trainer' | 'student';
  };
  unread_count?: number;
}

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
}

interface Props {
  currentUserId: string;
  conversations: Conversation[];
  initialActiveId?: string;
}

export function ChatClient({ currentUserId, conversations, initialActiveId }: Props) {
  const supabase = createClient();
  const [activeId, setActiveId] = useState<string | null>(
    initialActiveId || conversations[0]?.id || null
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeConv = conversations.find((c) => c.id === activeId);

  // Load messages on conversation switch
  useEffect(() => {
    if (!activeId) return;
    let mounted = true;
    (async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', activeId)
        .order('created_at', { ascending: true });
      if (mounted && data) setMessages(data as Message[]);

      // Mark partner messages as read
      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('conversation_id', activeId)
        .neq('sender_id', currentUserId)
        .is('read_at', null);
    })();
    return () => {
      mounted = false;
    };
  }, [activeId, supabase, currentUserId]);

  // Realtime subscription
  useEffect(() => {
    if (!activeId) return;
    const channel = supabase
      .channel(`messages:${activeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${activeId}`,
        },
        (payload) => {
          setMessages((prev) => {
            if (prev.find((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new as Message];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeId, supabase]);

  // Auto-scroll on new messages
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !activeId) return;
    setSending(true);
    const content = draft.trim();
    setDraft('');

    // Optimistic
    const tempId = 'temp-' + Date.now();
    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        conversation_id: activeId,
        sender_id: currentUserId,
        content,
        created_at: new Date().toISOString(),
        read_at: null,
      },
    ]);

    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: activeId,
        sender_id: currentUserId,
        content,
        message_type: 'text',
      })
      .select()
      .single();

    if (error) {
      alert(error.message);
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    } else if (data) {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? (data as Message) : m)));
    }
    setSending(false);
  }

  if (conversations.length === 0) {
    return (
      <Card className="text-center py-16">
        <MessageCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">אין עדיין שיחות</h3>
        <p className="text-gray-500">השיחות יופיעו כאן ברגע שיתחיל קשר.</p>
      </Card>
    );
  }

  return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-4 h-[calc(100vh-12rem)] lg:h-[calc(100vh-10rem)]">
      {/* Conversation list */}
      <Card className={cn('p-0 overflow-y-auto', activeId && 'hidden lg:block')}>
        {conversations.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveId(c.id)}
            className={cn(
              'w-full text-right px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition flex items-center gap-3',
              activeId === c.id && 'bg-brand-50'
            )}
          >
            <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand font-bold flex-shrink-0">
              {c.partner.full_name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-gray-900 truncate">{c.partner.full_name}</p>
              <p className="text-xs text-gray-500">
                {new Date(c.last_message_at).toLocaleDateString('he-IL', {
                  day: 'numeric',
                  month: 'short',
                })}
              </p>
            </div>
          </button>
        ))}
      </Card>

      {/* Active conversation */}
      <Card className={cn('p-0 flex flex-col overflow-hidden', !activeId && 'hidden lg:flex')}>
        {activeConv ? (
          <>
            <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3">
              <button onClick={() => setActiveId(null)} className="lg:hidden text-gray-500">
                ←
              </button>
              <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center text-brand font-bold">
                {activeConv.partner.full_name[0]}
              </div>
              <div>
                <p className="font-semibold text-gray-900">{activeConv.partner.full_name}</p>
                <p className="text-xs text-gray-500">
                  {activeConv.partner.role === 'trainer' ? 'מאמן' : 'מתאמן'}
                </p>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 bg-gray-50/50">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                  שלח את ההודעה הראשונה
                </div>
              ) : (
                <div className="space-y-2">
                  {messages.map((m) => {
                    const mine = m.sender_id === currentUserId;
                    return (
                      <div
                        key={m.id}
                        className={cn('flex', mine ? 'justify-start' : 'justify-end')}
                      >
                        <div
                          className={cn(
                            'max-w-[75%] px-4 py-2 rounded-2xl',
                            mine
                              ? 'bg-brand text-white rounded-bl-sm'
                              : 'bg-white border border-gray-200 rounded-br-sm'
                          )}
                        >
                          <p className="text-sm whitespace-pre-wrap break-words">{m.content}</p>
                          <p className={cn(
                            'text-[10px] mt-1',
                            mine ? 'text-brand-100' : 'text-gray-400'
                          )}>
                            {new Date(m.created_at).toLocaleTimeString('he-IL', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form onSubmit={sendMessage} className="border-t border-gray-100 p-3 flex gap-2 bg-white">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="כתוב הודעה..."
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="bg-brand text-white p-2.5 rounded-xl disabled:opacity-50 hover:bg-brand-600 transition"
              >
                <Send className="w-5 h-5 -scale-x-100" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">בחר שיחה</p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
