import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { TrainerShell } from '@/components/layout/TrainerShell';

export default async function TrainerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'trainer') redirect('/auth/login');

  return <TrainerShell trainerName={profile.full_name}>{children}</TrainerShell>;
}
