import { createClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/Card';
import { Users, Dumbbell, ClipboardCheck, TrendingUp, ChevronLeft } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function TrainerDashboard() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Active students of this trainer
  const { count: activeStudents } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('trainer_id', user.id)
    .eq('active', true);

  // Workouts completed in the last 7 days, scoped to this trainer's students
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: recentSessions } = await supabase
    .from('workout_sessions')
    .select('id, student:profiles!workout_sessions_student_id_fkey(trainer_id)')
    .gte('completed_at', sevenDaysAgo);
  const workoutsThisWeek = (recentSessions || []).filter(
    (s: any) => s.student?.trainer_id === user.id
  ).length;

  // Check-ins from this week
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const { data: recentCheckins } = await supabase
    .from('checkins')
    .select('id, student:profiles!checkins_student_id_fkey(trainer_id)')
    .gte('checkin_date', monday.toISOString().slice(0, 10));
  const checkinsThisWeek = (recentCheckins || []).filter(
    (c: any) => c.student?.trainer_id === user.id
  ).length;

  // Recent students
  const { data: recentStudents } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, goal, created_at')
    .eq('trainer_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5);

  const stats = [
    {
      label: 'מתאמנים פעילים',
      value: activeStudents ?? 0,
      icon: Users,
      color: 'bg-brand-50 text-brand',
      href: '/trainer/students',
    },
    {
      label: 'אימונים השבוע',
      value: workoutsThisWeek,
      icon: Dumbbell,
      color: 'bg-emerald-50 text-emerald-600',
      href: '/trainer/students',
    },
    {
      label: 'צ׳קאינים השבוע',
      value: checkinsThisWeek,
      icon: ClipboardCheck,
      color: 'bg-amber-50 text-amber-600',
      href: '/trainer/students',
    },
    {
      label: 'אחוז עמידה',
      value: activeStudents ? `${Math.min(100, Math.round((workoutsThisWeek / Math.max(activeStudents * 3, 1)) * 100))}%` : '—',
      icon: TrendingUp,
      color: 'bg-purple-50 text-purple-600',
      href: '/trainer/students',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">דשבורד</h1>
        <p className="text-gray-500 mt-1">סקירה כללית של הפעילות שלך השבוע</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                <div className={`w-12 h-12 rounded-xl ${s.color} flex items-center justify-center mb-4`}>
                  <Icon className="w-6 h-6" />
                </div>
                <p className="text-sm text-gray-500 mb-1">{s.label}</p>
                <p className="text-3xl font-bold text-gray-900">{s.value}</p>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recent students */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">מתאמנים אחרונים</h2>
            <Link
              href="/trainer/students"
              className="text-sm text-brand font-medium hover:underline flex items-center gap-1"
            >
              הצג הכל
              <ChevronLeft className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {recentStudents && recentStudents.length > 0 ? (
              recentStudents.map((s) => (
                <Link
                  key={s.id}
                  href={`/trainer/students/${s.id}`}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand font-bold">
                    {s.full_name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{s.full_name}</p>
                    <p className="text-sm text-gray-500 truncate">{s.goal || 'ללא מטרה מוגדרת'}</p>
                  </div>
                </Link>
              ))
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Users className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p className="text-sm">עדיין אין מתאמנים</p>
                <Link href="/trainer/students" className="text-brand text-sm font-medium hover:underline mt-2 inline-block">
                  הוסף מתאמן ראשון
                </Link>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-gray-900 mb-4">פעולות מהירות</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/trainer/exercises" className="p-4 rounded-xl border-2 border-gray-100 hover:border-brand hover:bg-brand-50 transition-all">
              <Dumbbell className="w-6 h-6 text-brand mb-2" />
              <p className="font-semibold text-sm text-gray-900">תרגיל חדש</p>
              <p className="text-xs text-gray-500 mt-0.5">הוסף לספרייה</p>
            </Link>
            <Link href="/trainer/workouts" className="p-4 rounded-xl border-2 border-gray-100 hover:border-brand hover:bg-brand-50 transition-all">
              <ClipboardCheck className="w-6 h-6 text-brand mb-2" />
              <p className="font-semibold text-sm text-gray-900">תוכנית חדשה</p>
              <p className="text-xs text-gray-500 mt-0.5">בנה אימון</p>
            </Link>
            <Link href="/trainer/students" className="p-4 rounded-xl border-2 border-gray-100 hover:border-brand hover:bg-brand-50 transition-all">
              <Users className="w-6 h-6 text-brand mb-2" />
              <p className="font-semibold text-sm text-gray-900">מתאמן חדש</p>
              <p className="text-xs text-gray-500 mt-0.5">הזמן לפלטפורמה</p>
            </Link>
            <Link href="/trainer/chat" className="p-4 rounded-xl border-2 border-gray-100 hover:border-brand hover:bg-brand-50 transition-all">
              <TrendingUp className="w-6 h-6 text-brand mb-2" />
              <p className="font-semibold text-sm text-gray-900">צ׳אט</p>
              <p className="text-xs text-gray-500 mt-0.5">דבר עם מתאמנים</p>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
