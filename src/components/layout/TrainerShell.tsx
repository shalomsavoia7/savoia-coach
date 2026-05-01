'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard, Users, Dumbbell, ClipboardList, MessageCircle,
  Apple, LogOut, Menu, X
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils/cn';

const NAV = [
  { href: '/trainer/dashboard', label: 'דשבורד', icon: LayoutDashboard },
  { href: '/trainer/students', label: 'מתאמנים', icon: Users },
  { href: '/trainer/exercises', label: 'תרגילים', icon: Dumbbell },
  { href: '/trainer/workouts', label: 'תוכניות אימון', icon: ClipboardList },
  { href: '/trainer/nutrition', label: 'תזונה', icon: Apple },
  { href: '/trainer/chat', label: 'צ׳אט', icon: MessageCircle },
];

export function TrainerShell({
  children,
  trainerName,
}: {
  children: React.ReactNode;
  trainerName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile top bar */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 bg-white border-b border-gray-100 px-4 h-16 flex items-center justify-between">
        <Logo size={36} />
        <button
          onClick={() => setMobileOpen((s) => !s)}
          className="p-2 rounded-lg hover:bg-gray-100"
          aria-label="תפריט"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 right-0 z-30 h-screen w-72 bg-white border-l border-gray-100 flex flex-col transition-transform duration-300',
          mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        )}
      >
        <div className="px-6 py-6 border-b border-gray-100">
          <Logo size={44} />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname?.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl mb-1 transition-all',
                  active
                    ? 'bg-brand text-white shadow-soft'
                    : 'text-gray-600 hover:bg-brand-50 hover:text-brand'
                )}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-gray-100">
          <div className="flex items-center gap-3 px-4 py-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand font-bold">
              {trainerName?.[0] ?? '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{trainerName}</p>
              <p className="text-xs text-gray-500">מאמן</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-600 hover:bg-red-50 hover:text-red-600 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">התנתקות</span>
          </button>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-20 bg-black/40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main */}
      <main className="flex-1 lg:mr-0 mt-16 lg:mt-0 min-w-0">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
