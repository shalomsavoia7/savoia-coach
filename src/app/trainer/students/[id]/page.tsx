import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, Phone, Target, Calendar, TrendingUp, Plus } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

interface Props {
  params: { id: string };
}

export default async function StudentDetailPage({ params }: Props) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: student } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', params.id)
    .eq('trainer_id', user.id)
    .single();

  if (!student) notFound();

  const [{ data: plans }, { data: checkins }, { data: sessions }] = await Promise.all([
    supabase
      .from('workout_plans')
      .select('id, name, status, days_per_week, created_at')
      .eq('student_id', student.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('checkins')
      .select('id, checkin_date, weight_kg, body_fat_percent, notes')
      .eq('student_id', student.id)
      .order('checkin_date', { ascending: false })
      .limit(5),
    supabase
      .from('workout_sessions')
      .select('id, status, completed_at, duration_minutes')
      .eq('student_id', student.id)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false })
      .limit(10),
  ]);

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Link
        href="/trainer/students"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-brand"
      >
        <ChevronRight className="w-4 h-4" />
        חזרה למתאמנים
      </Link>

      {/* Header */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-6">
          <div className="w-24 h-24 rounded-2xl bg-brand-100 flex items-center justify-center text-brand text-4xl font-bold flex-shrink-0">
            {student.full_name[0]}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-gray-900">{student.full_name}</h1>
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
              {student.phone && (
                <span className="flex items-center gap-1" dir="ltr">
                  <Phone className="w-4 h-4" />
                  {student.phone}
                </span>
              )}
              {student.goal && (
                <span className="flex items-center gap-1">
                  <Target className="w-4 h-4" />
                  {student.goal}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                הצטרף ב-{new Date(student.created_at).toLocaleDateString('he-IL')}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Link href={`/trainer/workouts/new?student=${student.id}`}>
              <Button className="w-full"><Plus className="w-4 h-4" />תוכנית חדשה</Button>
            </Link>
            <Link href={`/trainer/chat?student=${student.id}`}>
              <Button variant="secondary" className="w-full">שלח הודעה</Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <p className="text-sm text-gray-500 mb-1">תוכניות פעילות</p>
          <p className="text-2xl font-bold text-gray-900">
            {plans?.filter((p) => p.status === 'active').length ?? 0}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 mb-1">אימונים שהושלמו</p>
          <p className="text-2xl font-bold text-gray-900">{sessions?.length ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 mb-1">צ׳קאינים</p>
          <p className="text-2xl font-bold text-gray-900">{checkins?.length ?? 0}</p>
        </Card>
      </div>

      {/* Plans */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">תוכניות אימון</h2>
          <Link href={`/trainer/workouts/new?student=${student.id}`} className="text-sm text-brand font-medium hover:underline">
            + הוסף תוכנית
          </Link>
        </div>
        {plans && plans.length > 0 ? (
          <div className="space-y-2">
            {plans.map((p) => (
              <Link
                key={p.id}
                href={`/trainer/workouts/${p.id}/edit`}
                className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-brand hover:bg-brand-50 transition"
              >
                <div>
                  <p className="font-semibold text-gray-900">{p.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {p.days_per_week} ימים בשבוע
                  </p>
                </div>
                <span className={`px-2 py-1 text-xs font-bold rounded-lg ${
                  p.status === 'active' ? 'bg-emerald-100 text-emerald-700'
                  : p.status === 'draft' ? 'bg-amber-100 text-amber-700'
                  : 'bg-gray-100 text-gray-500'
                }`}>
                  {p.status === 'active' ? 'פעילה' : p.status === 'draft' ? 'טיוטה' : 'בארכיון'}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-center py-8 text-gray-400 text-sm">אין עדיין תוכניות</p>
        )}
      </Card>

      {/* Recent check-ins */}
      <Card>
        <h2 className="text-lg font-bold text-gray-900 mb-4">צ׳קאינים אחרונים</h2>
        {checkins && checkins.length > 0 ? (
          <div className="space-y-2">
            {checkins.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {new Date(c.checkin_date).toLocaleDateString('he-IL')}
                  </p>
                  {c.notes && <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{c.notes}</p>}
                </div>
                <div className="flex gap-4 text-sm">
                  {c.weight_kg && (
                    <span className="text-gray-700"><strong>{c.weight_kg}</strong> ק״ג</span>
                  )}
                  {c.body_fat_percent && (
                    <span className="text-gray-700"><strong>{c.body_fat_percent}%</strong> שומן</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">
            <TrendingUp className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">אין צ׳קאינים עדיין</p>
          </div>
        )}
      </Card>
    </div>
  );
}
