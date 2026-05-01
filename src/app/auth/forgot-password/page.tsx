'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { createClient } from '@/lib/supabase/client';
import { Loader2, MailCheck } from 'lucide-react';

export default function ForgotPasswordPage() {
  const supabase = createClient();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/login`,
    });
    if (resetErr) {
      setError(resetErr.message);
    } else {
      setSent(true);
    }
    setLoading(false);
  }

  if (sent) {
    return (
      <div className="card text-center">
        <MailCheck className="w-14 h-14 text-emerald-500 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">נשלח מייל איפוס</h1>
        <p className="text-gray-500 mb-6">
          בדוק את תיבת הדואר שלך והקלק על הקישור לאיפוס הסיסמה.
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
        <h1 className="mt-4 text-2xl font-bold">איפוס סיסמה</h1>
        <p className="mt-1 text-sm text-gray-500">נשלח לך מייל עם קישור לאיפוס</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">דואר אלקטרוני</label>
          <input
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="name@example.com"
          />
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            {error}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'שלח מייל איפוס'}
        </button>

        <div className="text-center text-sm">
          <Link href="/auth/login" className="text-brand hover:underline">
            ← חזרה להתחברות
          </Link>
        </div>
      </form>
    </div>
  );
}
