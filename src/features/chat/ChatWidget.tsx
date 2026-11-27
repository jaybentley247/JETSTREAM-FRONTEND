import {
  CHAT_MESSAGE_MAX_LENGTH,
  CHAT_POLL_MS,
  type ChatMessage,
  type ChatStatus,
} from '@jetstream-express/shared';
import { MessageCircle, SendHorizontal, X } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { Button } from '../../components/ui/Button';
import { inputClasses } from '../../components/ui/Field';
import { LocaleLink } from '../../i18n/LocaleLink';
import { cn } from '../../lib/cn';
import {
  fetchChat,
  mergeMessages,
  readStoredChat,
  sendChatMessage,
  startChat,
  writeStoredChat,
  type ChatProblem,
  type StoredChat,
} from './api';

/** While the window is closed, check for replies this often (for the "new message" dot). */
const BACKGROUND_POLL_MS = 15_000;

/**
 * Live chat bubble on every public page. The visitor types here; staff answer
 * from the admin dashboard (/admin/chat). New messages arrive by polling.
 */
export function ChatWidget() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState<StoredChat | null>(() => readStoredChat());
  const [seenId, setSeenId] = useState(() => chat?.seenId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>('OPEN');
  const [problem, setProblem] = useState<ChatProblem | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat(i18n.language, { hour: 'numeric', minute: '2-digit' }),
    [i18n.language],
  );

  const forget = useCallback(() => {
    writeStoredChat(null);
    setChat(null);
    setSeenId(undefined);
    setMessages([]);
    setStatus('OPEN');
  }, []);

  // Poll for new messages: often while the window is open, rarely while it's closed.
  useEffect(() => {
    if (!chat) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const last = messagesRef.current.at(-1)?.createdAt;
      const result = await fetchChat(chat, last, controller.signal);
      if (controller.signal.aborted) return;
      if (result.ok) {
        setMessages((current) => mergeMessages(current, result.data.messages));
        setStatus(result.data.status);
        setProblem((p) => (p === 'unavailable' ? null : p));
      } else if (result.problem === 'gone') {
        forget();
        return;
      } else if (open && messagesRef.current.length === 0) {
        setProblem(result.problem);
      }
      const delay = open ? CHAT_POLL_MS : status === 'OPEN' ? BACKGROUND_POLL_MS : 0;
      if (delay && document.visibilityState === 'visible') timer = setTimeout(tick, delay);
      else if (delay) timer = setTimeout(tick, BACKGROUND_POLL_MS * 2);
    };
    void tick();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [chat, open, status, forget]);

  // Seen while open: remember the newest message, so the dot only shows for newer ones.
  const newestId = messages.at(-1)?.id;
  useEffect(() => {
    if (open && chat && newestId)
      writeStoredChat({ id: chat.id, token: chat.token, seenId: newestId });
  }, [open, chat, newestId]);

  const setWindowOpen = (next: boolean) => {
    // Everything shown while the window was open counts as seen.
    if (open && !next) setSeenId(newestId);
    setOpen(next);
  };

  const unseen = useMemo(() => {
    if (!chat || open) return false;
    const seenIndex = messages.findIndex((msg) => msg.id === seenId);
    return messages.slice(seenIndex + 1).some((msg) => msg.sender !== 'VISITOR');
  }, [chat, open, messages, seenId]);

  // Keep the newest message in view.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, open]);

  useEffect(() => {
    if (open && chat) inputRef.current?.focus();
  }, [open, chat]);

  async function onStart(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!form.name.trim() || !form.message.trim()) {
      setProblem('invalid');
      return;
    }
    setBusy(true);
    setProblem(null);
    const result = await startChat({ ...form, pagePath: location.pathname });
    setBusy(false);
    if (!result.ok) {
      setProblem(result.problem);
      return;
    }
    const stored = { id: result.data.conversation.id, token: result.data.token };
    writeStoredChat(stored);
    setMessages(result.data.conversation.messages);
    setStatus(result.data.conversation.status);
    setChat(stored);
    setForm({ name: form.name, email: form.email, message: '' });
  }

  async function onSend(event?: FormEvent) {
    event?.preventDefault();
    const body = draft.trim();
    if (!chat || !body || busy) return;
    setBusy(true);
    setProblem(null);
    const result = await sendChatMessage(chat, body);
    setBusy(false);
    if (result.ok) {
      setMessages((current) => mergeMessages(current, [result.data.message]));
      setDraft('');
      inputRef.current?.focus();
    } else if (result.problem === 'ended') {
      setStatus('CLOSED');
    } else if (result.problem === 'gone') {
      forget();
    } else {
      setProblem(result.problem === 'invalid' ? 'unavailable' : result.problem);
    }
  }

  const problemText = problem && (
    <p role="alert" className="text-sm font-medium text-tone-critical">
      {problem === 'unavailable' || problem === 'gone' ? (
        <Trans
          t={t}
          i18nKey="chat.unavailable"
          components={{ link: <LocaleLink to="/support" className="underline" /> }}
        />
      ) : problem === 'invalid' ? (
        t('chat.invalid')
      ) : problem === 'invalid-email' ? (
        t('chat.invalidEmail')
      ) : problem === 'rate-limited' ? (
        t('chat.rateLimited')
      ) : (
        t('chat.sendFailed')
      )}
    </p>
  );

  return (
    <div className="pointer-events-none fixed end-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:end-6 sm:bottom-6">
      <AnimatePresence>
        {open && (
          <m.section
            role="dialog"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setWindowOpen(false);
            }}
            className="pointer-events-auto flex h-[min(36rem,calc(100dvh-6.5rem))] w-[min(24rem,calc(100vw-2rem))] origin-bottom-right flex-col overflow-hidden rounded-md border border-fog bg-paper-50 text-ink shadow-lift rtl:origin-bottom-left"
          >
            <header className="flex items-start justify-between gap-3 bg-[#081525] px-5 py-4 text-white">
              <div>
                <h2 id={titleId} className="flex items-center gap-2 font-semibold">
                  <span
                    className="size-2 rounded-full bg-[#3ddc84] ring-2 ring-white/20"
                    aria-hidden
                  />
                  {t('chat.title')}
                </h2>
                <p className="mt-0.5 text-sm text-white/80">{t('chat.subtitle')}</p>
              </div>
              <button
                type="button"
                onClick={() => setWindowOpen(false)}
                aria-label={t('chat.close')}
                className="-me-2 rounded-sm p-2 text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white"
              >
                <X aria-hidden className="size-5" />
              </button>
            </header>

            {!chat ? (
              <form
                onSubmit={onStart}
                noValidate
                className="flex flex-1 flex-col gap-3 overflow-y-auto p-5"
              >
                <p className="text-sm text-ink-600">{t('chat.intro')}</p>
                <label className="flex flex-col gap-1.5">
                  <span className="type-label text-ink-600">{t('chat.name')}</span>
                  <input
                    className={cn(inputClasses, 'h-11')}
                    autoComplete="name"
                    maxLength={120}
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="type-label text-ink-600">{t('chat.email')}</span>
                  <input
                    className={cn(inputClasses, 'h-11')}
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    aria-invalid={problem === 'invalid-email' || undefined}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="type-label text-ink-600">{t('chat.message')}</span>
                  <textarea
                    className={cn(inputClasses, 'min-h-24 resize-none py-2.5')}
                    maxLength={CHAT_MESSAGE_MAX_LENGTH}
                    required
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                </label>
                {problemText}
                <Button type="submit" disabled={busy} className="mt-1 w-full">
                  {busy ? t('chat.starting') : t('chat.start')}
                </Button>
              </form>
            ) : (
              <>
                <ol
                  ref={listRef}
                  aria-live="polite"
                  aria-relevant="additions"
                  className="flex flex-1 flex-col gap-3 overflow-y-auto bg-paper px-4 py-5"
                >
                  {messages.map((msg) =>
                    msg.sender === 'SYSTEM' ? (
                      <li
                        key={msg.id}
                        className="type-label self-center px-2 text-center text-ink-400"
                      >
                        {msg.body === 'REOPENED_BY_STAFF'
                          ? t('chat.system.reopened')
                          : t('chat.system.closed')}
                      </li>
                    ) : (
                      <li
                        key={msg.id}
                        className={cn(
                          'flex max-w-[85%] flex-col gap-1',
                          msg.sender === 'VISITOR'
                            ? 'items-end self-end'
                            : 'items-start self-start',
                        )}
                      >
                        <span className="text-xs text-ink-400">
                          {msg.sender === 'VISITOR'
                            ? t('chat.you')
                            : (msg.staffName ?? t('chat.team'))}
                          {' · '}
                          <time dateTime={msg.createdAt}>
                            {timeFormat.format(new Date(msg.createdAt))}
                          </time>
                        </span>
                        <p
                          className={cn(
                            'rounded-md px-3.5 py-2.5 text-[0.9375rem] leading-snug break-words whitespace-pre-wrap',
                            msg.sender === 'VISITOR'
                              ? 'rounded-ee-sm bg-[#081525] text-white dark:bg-sky-600'
                              : 'rounded-es-sm border border-fog bg-paper-50 text-ink',
                          )}
                        >
                          {msg.body}
                        </p>
                      </li>
                    ),
                  )}
                  {status === 'OPEN' &&
                    messages.length > 0 &&
                    messages.every((msg) => msg.sender === 'VISITOR') && (
                      <li className="self-start rounded-md border border-dashed border-fog px-3.5 py-2.5 text-sm text-ink-600">
                        {t('chat.waiting')}
                      </li>
                    )}
                </ol>

                {status === 'CLOSED' ? (
                  <div className="flex flex-col gap-3 border-t border-fog p-4">
                    <p className="text-sm text-ink-600">{t('chat.ended')}</p>
                    <Button variant="outline" onClick={forget}>
                      {t('chat.newChat')}
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={onSend} className="flex flex-col gap-2 border-t border-fog p-3">
                    {problemText}
                    <div className="flex items-end gap-2">
                      <textarea
                        ref={inputRef}
                        rows={1}
                        aria-label={t('chat.placeholder')}
                        placeholder={t('chat.placeholder')}
                        maxLength={CHAT_MESSAGE_MAX_LENGTH}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            void onSend();
                          }
                        }}
                        className={cn(inputClasses, 'max-h-32 min-h-11 flex-1 resize-none py-2.5')}
                      />
                      <button
                        type="submit"
                        disabled={busy || !draft.trim()}
                        aria-label={busy ? t('chat.sending') : t('chat.send')}
                        className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-signal text-[#0b1626] transition-colors hover:bg-signal-600 active:translate-y-px disabled:pointer-events-none disabled:opacity-50"
                      >
                        <SendHorizontal aria-hidden className="size-5 rtl:-scale-x-100" />
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </m.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setWindowOpen(!open)}
        aria-expanded={open}
        aria-label={
          open
            ? t('chat.close')
            : unseen
              ? `${t('chat.open')} · ${t('chat.newMessage')}`
              : t('chat.open')
        }
        className="pointer-events-auto relative flex size-14 items-center justify-center rounded-full bg-signal text-[#0b1626] shadow-lift transition-[background-color,transform] duration-150 hover:bg-signal-600 active:scale-95"
      >
        {open ? (
          <X aria-hidden className="size-6" />
        ) : (
          <MessageCircle aria-hidden className="size-6" />
        )}
        {unseen && (
          <span
            className="absolute -end-0.5 -top-0.5 size-3.5 rounded-full border-2 border-paper bg-[#081525]"
            aria-hidden
          />
        )}
      </button>
    </div>
  );
}
