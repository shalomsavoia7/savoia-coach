'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { createClient } from '@/lib/supabase/client';

interface Props {
  students: { id: string; full_name: string }[];
  preselectedStudent?: string;
  trainerId: string;
}

export function NewWorkoutClient({ students, preselectedStudent, trainerId }: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    student_id: preselectedStudent || '',
    days_per_week: 3,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const { data: plan, error: planErr } = await supabase
        .from('workout_plans')
        .insert({
          trainer_id: trainerId,
          student_id: form.student_id || null,
          name: form.name,
          description: form.description || null,
          days_per_week: form.days_per_week,
          status: 'draft',
        })
        .select()
        .single();
      if (planErr) throw planErr;

      // Create the empty workout days (A, B, C…)
      const dayNames = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
      const days = Array.from({ length: form.days_per_week }, (_, i) => ({
        plan_id: plan!.id,
        name: `אימון ${dayNames[i]}`,
        day_order: i + 1,
      }));
      const { error: dayErr } = await supabase.from('workout_days').insert(days);
      if (dayErr) throw dayErr;

      router.push(`/trainer/workouts/${plan!.id}/edit`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה ביצירת תוכנית');
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Link href="/trainer/workouts" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-brand">
        <ChevronRight className="w-4 h-4" />
        חזרה לתוכניות
      </Link>

      <div>
        <h1 className="text-3xl font-bold text-gray-900">תוכנית אימון חדשה</h1>
        <p className="text-gray-500 mt-1">בחר שם ומתאמן, ואז תוכל להוסיף תרגילים לכל יום</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="שם התוכנית *"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="תוכנית כוח 3 ימים"
          />

          <Select
            label="מתאמן (אופציונלי)"
            value={form.student_id}
            onChange={(e) => setForm({ ...form, student_id: e.target.value })}
          >
            <option value="">— תבנית כללית —</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.full_name}</option>
            ))}
          </Select>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ימים בשבוע: {form.days_per_week}
            </label>
            <input
              type="range"
              min={1}
              max={7}
              value={form.days_per_week}
              onChange={(e) => setForm({ ...form, days_per_week: Number(e.target.value) })}
              className="w-full accent-brand"
            />
          </div>

          <Textarea
            label="תיאור"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="מטרות התוכנית, דגשים, הערות..."
          />

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={saving} size="lg" className="flex-1">
              צור והמשך
            </Button>
            <Link href="/trainer/workouts">
              <Button type="button" variant="ghost" size="lg">ביטול</Button>
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
