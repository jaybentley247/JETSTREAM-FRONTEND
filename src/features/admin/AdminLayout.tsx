import { ROLE_LABELS } from '@jetstream-express/shared';
import { LayoutDashboard, LifeBuoy, LogOut, MessageCircle, Package, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { LogoMark } from '../../components/brand/Logo';
import { cn } from '../../lib/cn';
import { ThemeToggle } from '../../theme/ThemeToggle';
import { useAuth } from './auth-context';
import { useChatUnread } from './chat/api';

const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex shrink-0 items-center gap-2 rounded-sm px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-white',
    isActive ? 'bg-white/15 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white',
  );

/** "Live chat" nav link, with the number of chats waiting for an answer. */
function ChatNavLink({ unread }: { unread: number }) {
  return (
    <NavLink to="/admin/chat" className={navLinkClasses}>
      <MessageCircle aria-hidden className="size-4" /> Live chat
      {unread > 0 && (
        <span className="rounded-full bg-signal px-1.5 py-px text-xs font-bold text-[#0b1626]">
          {unread}
          <span className="sr-only"> waiting</span>
        </span>
      )}
    </NavLink>
  );
}

/** Frame for every signed-in admin page. */
export function AdminLayout() {
  const { state, signOut, can } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const chatUnread = useChatUnread(state.status === 'authenticated' && can('support:read'));
  if (state.status !== 'authenticated') return null;
  const { admin } = state.info;

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <meta name="robots" content="noindex" />
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-signal focus:px-3 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <header className="bg-[#081525] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-10">
          <Link
            to="/admin"
            className="flex items-center gap-3 focus-visible:outline-white"
            aria-label="Jetstream Express admin overview"
          >
            <LogoMark tone="paper" className="size-8" />
            <span className="type-label hidden text-white sm:inline">
              Jetstream Express · Admin
            </span>
          </Link>

          <nav aria-label="Admin" className="ml-4 hidden items-center gap-1 md:flex">
            <NavLink to="/admin" end className={navLinkClasses}>
              <LayoutDashboard aria-hidden className="size-4" /> Overview
            </NavLink>
            <NavLink to="/admin/shipments" className={navLinkClasses}>
              <Package aria-hidden className="size-4" /> Shipments
            </NavLink>
            {can('support:read') && (
              <NavLink to="/admin/support" className={navLinkClasses}>
                <LifeBuoy aria-hidden className="size-4" /> Support
              </NavLink>
            )}
            {can('support:read') && <ChatNavLink unread={chatUnread} />}
            {can('admins:read') && (
              <NavLink to="/admin/team" className={navLinkClasses}>
                <Users aria-hidden className="size-4" /> Team
              </NavLink>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-medium" data-testid="admin-name">
                {admin.name}
              </p>
              <p className="type-label text-[0.625rem] text-white/75">{ROLE_LABELS[admin.role]}</p>
            </div>
            <ThemeToggle tone="dark" />
            <button
              type="button"
              disabled={signingOut}
              onClick={async () => {
                setSigningOut(true);
                await signOut();
              }}
              className="flex items-center gap-2 rounded-sm border border-white/25 px-3 py-2 text-sm font-medium text-white transition-colors hover:border-white/50 hover:text-white focus-visible:outline-white disabled:opacity-60"
            >
              <LogOut aria-hidden className="size-4" />
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>

        {/* Small screens: navigation as a scrollable row */}
        <nav
          aria-label="Admin (compact)"
          className="flex gap-1 overflow-x-auto border-t border-white/15 px-4 py-2 md:hidden"
        >
          <NavLink to="/admin" end className={navLinkClasses}>
            <LayoutDashboard aria-hidden className="size-4" /> Overview
          </NavLink>
          <NavLink to="/admin/shipments" className={navLinkClasses}>
            <Package aria-hidden className="size-4" /> Shipments
          </NavLink>
          {can('support:read') && (
            <NavLink to="/admin/support" className={navLinkClasses}>
              <LifeBuoy aria-hidden className="size-4" /> Support
            </NavLink>
          )}
          {can('support:read') && <ChatNavLink unread={chatUnread} />}
          {can('admins:read') && (
            <NavLink to="/admin/team" className={navLinkClasses}>
              <Users aria-hidden className="size-4" /> Team
            </NavLink>
          )}
        </nav>
      </header>

      <main
        id="admin-main"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-10"
      >
        <Outlet />
      </main>
    </div>
  );
}
