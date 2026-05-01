'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home, Dumbbell, ClipboardCheck, TrendingUp, MessageCircle, LogOut
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils/cn';

const NAV = [
  { href: '/student/dashboard', label: 'בית', icon: Home },
  { href: '/student/workout', label: 'אימון', icon: Dumbbell },
  { href: '/student/checkin', label: 'צ׳קאין', icon: ClipboardCheck },
  { href: '/student/progress', label: 'התקדמות', icon: TrendingUp },
  { href: '/student/chat', label: 'צ׳אט', icon: MessageCircle },
];

export function StudentShell({
  children,
  studentName,
}: {
  children: React.ReactNode;
  studentName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Top header */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <Logo size={36} />
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-gray-900 leading-tight">
                {studentName}
              </p>
              <p className="text-xs text-gray-500">מתאמן</p>
            </div>
            <button
              onClick={handleSignOut}
              className="p-2 rounded-lg hover:bg-gray-100 transition"
              aria-label="התנתקות"
            >
              <LogOut className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-4 py-6">{children}</main>

      {/* Bottom nav (mobile-first) */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 z-30 safe-bottom">
        <div className="max-w-3xl mx-auto grid grid-cols-5">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname?.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center gap-1 py-3 transition-colors',
                  active ? 'text-brand' : 'text-gray-400 hover:text-gray-600'
                )}
              >
                <Icon className={cn('w-5 h-5', active && 'stroke-[2.5]')} />
                <span className={cn('text-[11px] font-medium', active && 'font-bold')}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
