import { createClient } from '@/lib/supabase/server';
import { ProgressClient } from './ProgressClient';

export const dynamic = 'force-dynamic';

export default async function StudentProgressPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Last 6 months of check-ins
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const { data: checkins } = await supabase
    .from('checkins')
    .select('checkin_date, weight_kg, body_fat_percent, waist_cm, chest_cm, arm_cm, thigh_cm, energy_level, mood')
    .eq('student_id', user.id)
    .gte('checkin_date', sixMonthsAgo.toISOString().slice(0, 10))
    .order('checkin_date', { ascending: true });

  // Workout sessions (volume per week)
  const { data: sessions } = await supabase
    .from('workout_sessions')
    .select('completed_at, duration_minutes')
    .eq('student_id', user.id)
    .eq('status', 'completed')
    .gte('completed_at', sixMonthsAgo.toISOString())
    .order('completed_at', { ascending: true });

  // Top set logs for strength tracking
  const { data: setLogs } = await supabase
    .from('set_logs')
    .select('weight_kg, reps_done, performed_at, plan_exercise:plan_exercises(exercise:exercises(name))')
    .gt('weight_kg', 0)
    .order('performed_at', { ascending: true })
    .limit(500);

  return (
    <ProgressClient
      checkins={checkins || []}
      sessions={sessions || []}
      setLogs={setLogs || []}
    />
  );
}
