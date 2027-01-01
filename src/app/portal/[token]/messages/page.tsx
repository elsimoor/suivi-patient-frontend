'use client';

import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { MessageSquare, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { VoiceMessageButton } from '@/components/VoiceMessageButton';
import { usePortalToken } from '@/components/portal/PortalTokenContext';
import { QUICK_QUESTION_CHIPS } from '@/components/portal/portalData';
import { getMediaUrl, sendPatientVoiceMessage } from '@/lib/api';
import { cn, formatDate } from '@/lib/utils';

export default function PortalMessagesPage() {
  const { token, portal, messages, setMessages, sendingMsg, handleSendMessage } = usePortalToken();
  const [chatText, setChatText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  if (!portal) return null;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const ok = await handleSendMessage(chatText);
    if (ok) {
      setChatText('');
    }
  };

  const handleSendVoiceMessage = async (audioBlob: Blob, durationSec: number) => {
    const res = await sendPatientVoiceMessage(token, audioBlob, durationSec);
    setMessages(res.messages);
    toast.success('Voice message sent');
  };

  const handleQuickQuestionChip = (question: string) => {
    setChatText(question);
    chatInputRef.current?.focus();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-5">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Messages with Your Dentist
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Ask questions about pain, swelling, or recovery instructions anytime.
        </p>

        <div className="mt-4 max-h-[56vh] min-h-[280px] space-y-2.5 overflow-y-auto rounded-2xl border border-border bg-surface-muted/25 p-3.5">
          {messages.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center text-center">
              <MessageSquare
                className="mb-2 h-7 w-7 text-muted-foreground/50"
                strokeWidth={1.75}
              />
              <p className="text-xs font-medium text-muted-foreground">
                No messages yet. Say hello or ask your dentist a question below!
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isPatient = msg.sender === 'patient';
              return (
                <div
                  key={msg._id || idx}
                  className={cn('flex flex-col', isPatient ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm',
                      isPatient
                        ? 'rounded-br-md bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'rounded-bl-md border border-border bg-surface text-foreground',
                    )}
                  >
                    {msg.audioUrl && (
                      <audio
                        controls
                        src={getMediaUrl(msg.audioUrl)}
                        preload="metadata"
                        className="h-9 w-56 max-w-full sm:w-64"
                      />
                    )}
                    {msg.text ? (
                      <p
                        className={cn(
                          'whitespace-pre-wrap leading-relaxed',
                          msg.audioUrl && 'mt-1.5 text-xs opacity-90',
                        )}
                      >
                        {msg.text}
                      </p>
                    ) : null}
                  </div>
                  <span className="mt-1 px-1 text-[10px] tabular-nums text-muted-foreground">
                    {isPatient ? 'You' : 'Dental Clinic'} · {formatDate(msg.createdAt, true)}
                    {msg.audioUrl && msg.durationSec
                      ? ` · ${Math.floor(msg.durationSec / 60)}:${String(Math.floor(msg.durationSec % 60)).padStart(2, '0')}`
                      : ''}
                  </span>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick question chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {QUICK_QUESTION_CHIPS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleQuickQuestionChip(q)}
              className="rounded-full border border-border bg-surface-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-teal-500 hover:bg-teal-50 hover:text-teal-800 dark:hover:bg-teal-950/50 dark:hover:text-teal-300"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="mt-2.5 flex items-center gap-2">
          <Input
            ref={chatInputRef}
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Type a message to your dentist..."
            className="flex-1"
          />
          <VoiceMessageButton
            onSend={handleSendVoiceMessage}
            disabled={sendingMsg}
          />
          <Button type="submit" variant="teal" loading={sendingMsg}>
            <Send className="h-4 w-4" strokeWidth={1.75} />
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
