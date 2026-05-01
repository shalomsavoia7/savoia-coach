import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { EditWorkoutClient } from './EditWorkoutClient';

export const dynamic = 'force-dynamic';

interface Props {
  params: { id: string };
}

export default async function EditWorkoutPage({ params }: Props) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: plan }, { data: days }, { data: exercises }] = await Promise.all([
    supabase
      .from('workout_plans')
      .select('*, student:profiles!workout_plans_student_id_fkey(id, full_name)')
      .eq('id', params.id)
      .eq('trainer_id', user.id)
      .single(),
    supabase
      .from('workout_days')
      .select('*, plan_exercises(*, exercise:exercises(*))')
      .eq('plan_id', params.id)
      .order('day_order'),
    supabase
      .from('exercises')
      .select('*')
      .eq('trainer_id', user.id)
      .order('name'),
  ]);

  if (!plan) notFound();

  // Sort plan_exercises by exercise_order on the client side
  const daysWithSortedExercises = (days || []).map((d: any) => ({
    ...d,
    plan_exercises: (d.plan_exercises || []).sort(
      (a: any, b: any) => a.exercise_order - b.exercise_order
    ),
  }));

  return (
    <EditWorkoutClient
      plan={plan}
      initialDays={daysWithSortedExercises}
      availableExercises={exercises || []}
    />
  );
}
