import { createClient } from '@/lib/supabase/server';
import { WorkoutClient } from './WorkoutClient';
import { Card } from '@/components/ui/Card';
import { Dumbbell } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: { day?: string };
}

export default async function StudentWorkoutPage({ searchParams }: Props) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: activePlan } = await supabase
    .from('workout_plans')
    .select(`
      id, name,
      workout_days (
        id, name, day_order, notes,
        plan_exercises (
          *,
          exercise:exercises(*)
        )
      )
    `)
    .eq('student_id', user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!activePlan) {
    return (
      <Card className="text-center py-16">
        <Dumbbell className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">אין תוכנית פעילה</h3>
        <p className="text-gray-500">המאמן שלך עדיין לא הקצה לך תוכנית. דבר איתו בצ׳אט.</p>
      </Card>
    );
  }

  const days = ((activePlan as any).workout_days || [])
    .map((d: any) => ({
      ...d,
      plan_exercises: (d.plan_exercises || []).sort((a: any, b: any) => a.exercise_order - b.exercise_order),
    }))
    .sort((a: any, b: any) => a.day_order - b.day_order);

  return (
    <WorkoutClient
      planName={activePlan.name}
      days={days}
      studentId={user.id}
      preselectedDayId={searchParams.day}
    />
  );
}
