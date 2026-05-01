'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/ui/Logo';
import { createClient } from '@/lib/supabase/client';
import { Dumbbell, UserCircle, Loader2, Eye, EyeOff } from 'lucide-react';

type Role = 'trainer' | 'student';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [role, setRole] = useState<Role>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) throw signInError;
      if (!data.user) throw new Error('שגיאה בהתחברות');

      // Verify the role matches what the user picked
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (!profile) {
        throw new Error('הפרופיל לא נמצא. פנה למאמן שלך.');
      }

      if (profile.role !== role) {
        await supabase.auth.signOut();
        throw new Error(
          role === 'trainer'
            ? 'משתמש זה אינו רשום כמאמן'
            : 'משתמש זה אינו רשום כמתאמן'
        );
      }

      router.push(profile.role === 'trainer' ? '/trainer/dashboard' : '/student/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה לא ידועה');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card backdrop-blur-sm bg-white/95">
      <div className="flex flex-col items-center mb-8">
        <Logo size={64} />
        <h1 className="mt-6 text-2xl font-bold text-gray-900">ברוכים הבאים</h1>
        <p className="mt-2 text-sm text-gray-500">התחברו לחשבון שלכם</p>
      </div>

      {/* Role toggle */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-2xl mb-6">
        <button
          type="button"
          onClick={() => setRole('student')}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
            role === 'student'
              ? 'bg-white text-brand shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <UserCircle className="w-4 h-4" />
          מתאמן
        </button>
        <button
          type="button"
          onClick={() => setRole('trainer')}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
            role === 'trainer'
              ? 'bg-white text-brand shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Dumbbell className="w-4 h-4" />
          מאמן
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="label">
            דואר אלקטרוני
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="name@example.com"
            dir="ltr"
          />
        </div>

        <div>
          <label htmlFor="password" className="label">
            סיסמה
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field pl-10"
              placeholder="••••••••"
              dir="ltr"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            {error}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              מתחבר...
            </>
          ) : (
            'התחברות'
          )}
        </button>

        <div className="flex items-center justify-between text-sm">
          <a href="/auth/forgot-password" className="text-brand hover:underline">
            שכחת סיסמה?
          </a>
          <a href="/auth/signup" className="text-brand hover:underline">
            יצירת חשבון מתאמן
          </a>
        </div>
      </form>

      <div className="mt-8 pt-6 border-t border-gray-100 text-center">
        <p className="text-xs text-gray-400">
          © {new Date().getFullYear()} SAVOIA COACH · כל הזכויות שמורות
        </p>
      </div>
    </div>
  );
}
