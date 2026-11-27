import {
  CHAT_MESSAGE_MAX_LENGTH,
  CHAT_ONLINE_WINDOW_MS,
  CHAT_POLL_MS,
  CHAT_VIEWS,
  CHAT_VIEW_LABELS,
  type AdminChatDetail,
  type AdminChatSummary,
  type ChatMessage,
  type ChatView,
} from '@jetstream-express/shared';
import { ArrowLeft, Lock, MessageCircle, RotateCcw, SendHorizontal } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Button } from '../../components/ui/Button';
import { inputClasses } from '../../components/ui/Field';
import { mergeMessages } from '../../features/chat/api';
import { AdminApiError } from '../../features/admin/api';
import { useAuth } from '../../features/admin/auth-context';
import { useChatApi } from '../../features/admin/chat/api';
import { formatDateTime } from '../../features/admin/format';
import { Notice, PageHeader } from '../../features/admin/ui';
import { cn } from '../../lib/cn';

const LIST_POLL_MS = 4000;

const timeOnly = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

function shortTime(iso: string) {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? timeOnly.format(date)
    : formatDateTime(iso);
}

const isOnline = (c: { status: string; visitorLastSeenAt: string }) =>
  c.status === 'OPEN' &&
  Date.now() - new Date(c.visitorLastSeenAt).getTime() < CHAT_ONLINE_WINDOW_MS;

/** Calls `tick` now and then every `ms`, until unmounted or the deps change. */
function usePolling(tick: (signal: AbortSignal) => Promise<void>, ms: number, deps: unknown[]) {
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      await tick(controller.signal).catch(() => undefined);
      if (!controller.signal.aborted) timer = setTimeout(run, ms);
    };
    void run();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- callers list what `tick` depends on
  }, deps);
}

/** /admin/chat and /admin/chat/:id: live conversations with website visitors. */
export function ChatInboxPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const view: ChatView = (CHAT_VIEWS as readonly string[]).includes(params.get('view') ?? '')
    ? (params.get('view') as ChatView)
    : 'open';
  const api = useChatApi();
  const [items, setItems] = useState<AdminChatSummary[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  usePolling(
    async (signal) => {
      try {
        setItems(await api.list(view, signal));
        setListError(null);
      } catch (error) {
        if (!signal.aborted) {
          setListError(error instanceof AdminApiError ? error.message : 'Couldn’t load chats.');
        }
      }
    },
    LIST_POLL_MS,
    [api, view],
  );

  const query = view === 'open' ? '' : `?view=${view}`;

  return (
    <section>
      <PageHeader
        eyebrow="Customer support"
        title="Live chat"
        description="Conversations with visitors on the website, as they happen. New messages appear automatically."
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)]">
        <aside className={cn('min-w-0', id && 'hidden lg:block')}>
          <div
            role="tablist"
            aria-label="Show"
            className="flex gap-1 rounded-sm border border-fog bg-paper-50 p-1"
          >
            {CHAT_VIEWS.map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => {
                  setItems(null);
                  setParams(v === 'open' ? {} : { view: v });
                }}
                className={cn(
                  'flex-1 rounded-sm px-3 py-1.5 text-sm font-medium transition-colors',
                  view === v ? 'bg-ink text-paper' : 'text-ink-600 hover:bg-ink/[0.06]',
                )}
              >
                {CHAT_VIEW_LABELS[v]}
              </button>
            ))}
          </div>

          {listError && (
            <div className="mt-3">
              <Notice tone="critical">{listError}</Notice>
            </div>
          )}

          {items === null ? (
            !listError && (
              <p role="status" className="py-6 text-ink-600">
                Loading…
              </p>
            )
          ) : items.length === 0 ? (
            <p className="mt-3 rounded-md border border-dashed border-fog p-6 text-center text-sm text-ink-600">
              {view === 'open' ? 'No open chats right now.' : 'No chats here.'}
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-fog overflow-hidden rounded-md border border-fog bg-paper-50">
              {items.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/admin/chat/${c.id}${query}`}
                    aria-current={c.id === id ? 'page' : undefined}
                    className={cn(
                      'block px-4 py-3 transition-colors hover:bg-ink/[0.04]',
                      c.id === id && 'bg-sky/15 hover:bg-sky/20',
                    )}
                  >
                    <span className="flex items-center gap-2">
                      {isOnline(c) && (
                        <span
                          className="size-2 shrink-0 rounded-full bg-tone-success-solid"
                          title="On the website now"
                        />
                      )}
                      <span
                        className={cn(
                          'min-w-0 flex-1 truncate',
                          c.unread > 0 ? 'font-bold' : 'font-medium',
                        )}
                      >
                        {c.visitorName}
                      </span>
                      <span className="shrink-0 text-xs text-ink-400">
                        {shortTime(c.lastMessageAt)}
                      </span>
                    </span>
                    <span className="mt-1 flex items-center gap-2">
                      <span
                        className={cn(
                          'min-w-0 flex-1 truncate text-sm',
                          c.unread > 0 ? 'text-ink' : 'text-ink-600',
                        )}
                      >
                        {c.lastMessagePreview || '—'}
                      </span>
                      {c.unread > 0 && (
                        <span className="shrink-0 rounded-full bg-signal px-2 py-0.5 text-xs font-bold text-[#0b1626]">
                          {c.unread}
                          <span className="sr-only"> unread</span>
                        </span>
                      )}
                      {c.status === 'CLOSED' && (
                        <Lock aria-label="Closed" className="size-3.5 shrink-0 text-ink-400" />
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <div className={cn('min-w-0', !id && 'hidden lg:block')}>
          {id ? (
            <ChatThread key={id} id={id} backTo={`/admin/chat${query}`} />
          ) : (
            <div className="flex h-full min-h-80 flex-col items-center justify-center rounded-md border border-dashed border-fog p-10 text-center text-ink-600">
              <MessageCircle aria-hidden className="size-8 text-ink-400" />
              <p className="mt-3">Choose a chat to read and reply.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function ChatThread({ id, backTo }: { id: string; backTo: string }) {
  const api = useChatApi();
  const { can } = useAuth();
  const canWrite = can('support:write');
  const [chat, setChat] = useState<AdminChatDetail | null>(null);
  const [problem, setProblem] = useState<'not-found' | string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const chatRef = useRef(chat);
  useEffect(() => {
    chatRef.current = chat;
  }, [chat]);

  const merge = (next: AdminChatDetail, replaceAll = false) =>
    setChat((current) => ({
      ...next,
      messages:
        replaceAll || !current ? next.messages : mergeMessages(current.messages, next.messages),
    }));

  usePolling(
    async (signal) => {
      const after = chatRef.current?.messages.at(-1)?.createdAt;
      try {
        const next = await api.get(id, after, signal);
        merge(next);
        setProblem(null);
        if (next.unread > 0 && document.visibilityState === 'visible') {
          await api.markRead(id);
          setChat((c) => (c ? { ...c, unread: 0 } : c));
        }
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof AdminApiError && error.status === 404) setProblem('not-found');
        else if (!chatRef.current) {
          setProblem(error instanceof AdminApiError ? error.message : 'Couldn’t load this chat.');
        }
      }
    },
    CHAT_POLL_MS,
    [api, id],
  );

  const count = chat?.messages.length ?? 0;
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [count]);

  async function onSend(event?: FormEvent) {
    event?.preventDefault();
    const body = draft.trim();
    if (!body || busy) return;
    setBusy(true);
    setSendError(null);
    try {
      const message = await api.reply(id, body);
      setChat((c) => (c ? { ...c, messages: mergeMessages(c.messages, [message]), unread: 0 } : c));
      setDraft('');
    } catch (error) {
      setSendError(error instanceof AdminApiError ? error.message : 'Your reply wasn’t sent.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus() {
    if (!chat || busy) return;
    setBusy(true);
    setSendError(null);
    try {
      merge(await api.setStatus(id, chat.status === 'OPEN' ? 'CLOSED' : 'OPEN'), true);
    } catch (error) {
      setSendError(error instanceof AdminApiError ? error.message : 'That didn’t work. Try again.');
    } finally {
      setBusy(false);
    }
  }

  if (problem === 'not-found') {
    return (
      <div className="rounded-md border border-fog bg-paper-50 p-6">
        <p className="text-ink-600">This chat doesn’t exist.</p>
        <Link to={backTo} className="mt-3 inline-block underline">
          Back to chats
        </Link>
      </div>
    );
  }
  if (!chat) {
    return problem ? (
      <Notice tone="critical">{problem}</Notice>
    ) : (
      <p role="status" className="py-6 text-ink-600">
        Loading…
      </p>
    );
  }

  const online = isOnline(chat);

  return (
    <div className="flex h-[min(44rem,calc(100dvh-14rem))] min-h-[28rem] flex-col overflow-hidden rounded-md border border-fog bg-paper-50">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-fog px-5 py-4">
        <div className="min-w-0">
          <Link
            to={backTo}
            className="mb-2 inline-flex items-center gap-1 text-sm text-ink-600 hover:text-ink lg:hidden"
          >
            <ArrowLeft aria-hidden className="size-4" /> All chats
          </Link>
          <h2 className="flex items-center gap-2 text-lg font-semibold break-words text-ink">
            {chat.visitorName}
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs font-medium',
                chat.status === 'CLOSED'
                  ? 'bg-tone-neutral-bg text-tone-neutral'
                  : online
                    ? 'bg-tone-success-bg text-tone-success'
                    : 'bg-tone-caution-bg text-tone-caution',
              )}
            >
              {chat.status === 'CLOSED' ? 'Closed' : online ? 'On the website now' : 'Away'}
            </span>
          </h2>
          <p className="mt-1 text-sm text-ink-600">
            {chat.visitorEmail ? (
              <a href={`mailto:${chat.visitorEmail}`} className="underline">
                {chat.visitorEmail}
              </a>
            ) : (
              'No email given'
            )}
            {' · '}Started {formatDateTime(chat.createdAt)}
            {chat.pagePath && (
              <>
                {' · '}from <span className="type-data">{chat.pagePath}</span>
              </>
            )}
          </p>
        </div>
        {canWrite && (
          <Button variant="outline" size="sm" disabled={busy} onClick={toggleStatus}>
            {chat.status === 'OPEN' ? (
              <>
                <Lock aria-hidden className="size-4" /> End chat
              </>
            ) : (
              <>
                <RotateCcw aria-hidden className="size-4" /> Reopen
              </>
            )}
          </Button>
        )}
      </header>

      <ol
        ref={listRef}
        aria-live="polite"
        aria-relevant="additions"
        className="flex flex-1 flex-col gap-3 overflow-y-auto bg-paper px-5 py-5"
      >
        {chat.messages.map((msg) => (
          <MessageItem key={msg.id} msg={msg} visitorName={chat.visitorName} />
        ))}
      </ol>

      {chat.status === 'CLOSED' ? (
        <p className="border-t border-fog px-5 py-4 text-sm text-ink-600">
          This chat has ended. The visitor can start a new one from the website.
          {canWrite && ' Reopen it to keep talking here.'}
        </p>
      ) : canWrite ? (
        <form onSubmit={onSend} className="flex flex-col gap-2 border-t border-fog p-3">
          {sendError && <Notice tone="critical">{sendError}</Notice>}
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              aria-label="Reply"
              placeholder="Write a reply… (Enter to send, Shift+Enter for a new line)"
              maxLength={CHAT_MESSAGE_MAX_LENGTH}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void onSend();
                }
              }}
              className={cn(inputClasses, 'max-h-40 min-h-14 flex-1 resize-y py-2.5')}
            />
            <Button type="submit" disabled={busy || !draft.trim()}>
              <SendHorizontal aria-hidden className="size-4" /> Send
            </Button>
          </div>
        </form>
      ) : (
        <p className="border-t border-fog px-5 py-4 text-sm text-ink-600">
          You can read this chat but not reply.
        </p>
      )}
    </div>
  );
}

function MessageItem({ msg, visitorName }: { msg: ChatMessage; visitorName: string }) {
  if (msg.sender === 'SYSTEM') {
    return (
      <li className="type-label self-center text-center text-ink-400">
        {msg.body === 'REOPENED_BY_STAFF' ? 'Chat reopened' : 'Chat ended'} ·{' '}
        {shortTime(msg.createdAt)}
      </li>
    );
  }
  const staff = msg.sender === 'STAFF';
  return (
    <li
      className={cn(
        'flex max-w-[80%] flex-col gap-1',
        staff ? 'items-end self-end' : 'items-start self-start',
      )}
    >
      <span className="text-xs text-ink-400">
        {staff ? (msg.staffName ?? 'Staff') : visitorName} ·{' '}
        <time dateTime={msg.createdAt}>{shortTime(msg.createdAt)}</time>
      </span>
      <p
        className={cn(
          'rounded-md px-3.5 py-2.5 leading-snug break-words whitespace-pre-wrap',
          staff
            ? 'rounded-ee-sm bg-[#081525] text-white dark:bg-sky-600'
            : 'rounded-es-sm border border-fog bg-paper-50 text-ink',
        )}
      >
        {msg.body}
      </p>
    </li>
  );
}
