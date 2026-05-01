import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/Card';
import { Dumbbell, ClipboardCheck, TrendingUp, ChevronLeft, Flame } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function StudentDashboard() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Active plan
  const { data: activePlan } = await supabase
    .from('workout_plans')
    .select('*, workout_days(id, name, day_order, plan_exercises(id))')
    .eq('student_id', user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  // Last completed session
  const { data: lastSession } = await supabase
    .from('workout_sessions')
    .select('id, completed_at, workout_day:workout_days(name)')
    .eq('student_id', user.id)
    .eq('status', 'completed')
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  // Last 4 weeks: completed sessions
  const fourWeeksAgo = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString();
  const { count: monthlySessions } = await supabase
    .from('workout_sessions')
    .select('*', { count: 'exact', head: true })
    .eq('student_id', user.id)
    .eq('status', 'completed')
    .gte('completed_at', fourWeeksAgo);

  // Last check-in
  const { data: lastCheckin } = await supabase
    .from('checkins')
    .select('checkin_date, weight_kg')
    .eq('student_id', user.id)
    .order('checkin_date', { ascending: false })
    .limit(1)
    .maybeSingle();

  // Days sorted
  const days = activePlan?.workout_days
    ? [...activePlan.workout_days].sort((a: any, b: any) => a.day_order - b.day_order)
    : [];

  return (
    <div className="space-y-6">
      {/* Hero card */}
      <div className="bg-gradient-to-l from-brand to-brand-700 rounded-3xl p-6 text-white shadow-card overflow-hidden relative">
        <div className="absolute -left-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl" />
        <div className="relative">
          <p className="text-brand-100 text-sm">היי 👋</p>
          <h1 className="text-2xl font-bold mt-1">בוא ננצח את היום</h1>
          {activePlan ? (
            <Link
              href="/student/workout"
              className="inline-flex items-center gap-2 mt-4 bg-white text-brand px-5 py-3 rounded-xl font-semibold hover:bg-brand-50 transition-colors"
            >
              התחל אימון
              <ChevronLeft className="w-4 h-4" />
            </Link>
          ) : (
            <p className="mt-4 text-brand-100 text-sm">המאמן עדיין לא הקצה לך תוכנית פעילה.</p>
          )}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center p-4">
          <Flame className="w-6 h-6 text-orange-500 mx-auto mb-1" />
          <p className="text-2xl font-bold text-gray-900">{monthlySessions ?? 0}</p>
          <p className="text-xs text-gray-500 mt-0.5">אימונים החודש</p>
        </Card>
        <Card className="text-center p-4">
          <Dumbbell className="w-6 h-6 text-brand mx-auto mb-1" />
          <p className="text-2xl font-bold text-gray-900">{days.length || 0}</p>
          <p className="text-xs text-gray-500 mt-0.5">ימי אימון</p>
        </Card>
        <Card className="text-center p-4">
          <ClipboardCheck className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
          <p className="text-2xl font-bold text-gray-900">
            {lastCheckin?.weight_kg ? `${lastCheckin.weight_kg}` : '—'}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">משקל אחרון</p>
        </Card>
      </div>

      {/* Today's plan */}
      {activePlan && days.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">{activePlan.name}</h2>
            <Link href="/student/workout" className="text-sm text-brand hover:underline">
              הצג הכל
            </Link>
          </div>
          <div className="space-y-2">
            {days.slice(0, 3).map((d: any) => (
              <Link
                key={d.id}
                href={`/student/workout?day=${d.id}`}
                className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-brand hover:bg-brand-50 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-100 flex items-center justify-center text-brand font-bold">
                    {d.day_order}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{d.name}</p>
                    <p className="text-xs text-gray-500">{d.plan_exercises?.length ?? 0} תרגילים</p>
                  </div>
                </div>
                <ChevronLeft className="w-5 h-5 text-gray-300" />
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Last session */}
      {lastSession && (
        <Card>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">אימון אחרון</p>
              <p className="text-sm text-gray-500 mt-0.5">
                {(lastSession as any).workout_day?.name} ·{' '}
                {new Date(lastSession.completed_at!).toLocaleDateString('he-IL')}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/student/checkin">
          <Card className="text-center p-4 hover:border-brand hover:shadow-lg transition cursor-pointer">
            <ClipboardCheck className="w-7 h-7 text-brand mx-auto mb-2" />
            <p className="font-semibold text-sm">צ׳קאין שבועי</p>
          </Card>
        </Link>
        <Link href="/student/progress">
          <Card className="text-center p-4 hover:border-brand hover:shadow-lg transition cursor-pointer">
            <TrendingUp className="w-7 h-7 text-brand mx-auto mb-2" />
            <p className="font-semibold text-sm">התקדמות</p>
          </Card>
        </Link>
      </div>
    </div>
  );
}
