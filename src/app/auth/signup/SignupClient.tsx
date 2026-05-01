'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { createClient } from '@/lib/supabase/client';

export default function SignupClient() {
  const router = useRouter();
  const params = useSearchParams();
  const supabase = createClient();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    code: params.get('code') || '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // 1) Sign up
      const { data: signupData, error: signupErr } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.full_name,
            role: 'student',
          },
        },
      });
      if (signupErr) throw signupErr;
      if (!signupData.user) throw new Error('שגיאה ביצירת חשבון');

      // 2) Link to trainer (via the invite code = trainer UUID)
      // The DB trigger created the profile already; just attach the trainer.
      if (form.code) {
        const { error: updateErr } = await supabase
          .from('profiles')
          .update({ trainer_id: form.code, phone: form.phone || null })
          .eq('id', signupData.user.id);
        if (updateErr) {
          console.warn('Trainer link failed:', updateErr.message);
        }
      }

      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה ביצירת חשבון');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="card text-center">
        <Logo size={56} className="mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">החשבון נוצר!</h1>
        <p className="text-gray-500 mb-6">
          שלחנו אליך מייל לאימות. אחרי שתאשר אותו תוכל להתחבר.
        </p>
        <Link href="/auth/login" className="btn-primary inline-flex">
          חזרה להתחברות
        </Link>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex flex-col items-center mb-8">
        <Logo size={56} />
        <h1 className="mt-4 text-2xl font-bold">יצירת חשבון מתאמן</h1>
        <p className="mt-1 text-sm text-gray-500">הצטרף לפלטפורמה של המאמן שלך</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">שם מלא *</label>
          <input
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="input-field"
            placeholder="שלום כהן"
          />
        </div>

        <div>
          <label className="label">דואר אלקטרוני *</label>
          <input
            type="email"
            required
            dir="ltr"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="input-field"
            placeholder="name@example.com"
          />
        </div>

        <div>
          <label className="label">סיסמה * (לפחות 6 תווים)</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              dir="ltr"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input-field pl-10"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <div>
          <label className="label">טלפון (אופציונלי)</label>
          <input
            type="tel"
            dir="ltr"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="input-field"
            placeholder="050-1234567"
          />
        </div>

        <div>
          <label className="label">קוד הזמנה מהמאמן *</label>
          <input
            required
            dir="ltr"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            className="input-field font-mono text-xs"
            placeholder="UUID של המאמן"
          />
          <p className="text-xs text-gray-500 mt-1">המאמן שלך שלח לך את הקוד</p>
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
              יוצר חשבון...
            </>
          ) : (
            'צור חשבון'
          )}
        </button>

        <div className="text-center text-sm">
          <Link href="/auth/login" className="text-brand hover:underline">
            כבר יש לי חשבון →
          </Link>
        </div>
      </form>
    </div>
  );
}
