import { createClient } from '@/lib/supabase/server';
import { ChatClient } from '@/components/shared/ChatClient';

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: { student?: string };
}

export default async function TrainerChatPage({ searchParams }: Props) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Ensure a conversation exists with the targeted student (if specified)
  if (searchParams.student) {
    await supabase
      .from('conversations')
      .upsert(
        { trainer_id: user.id, student_id: searchParams.student },
        { onConflict: 'trainer_id,student_id', ignoreDuplicates: true }
      );
  }

  const { data: convs } = await supabase
    .from('conversations')
    .select('id, trainer_id, student_id, last_message_at, partner:profiles!conversations_student_id_fkey(id, full_name, avatar_url, role)')
    .eq('trainer_id', user.id)
    .order('last_message_at', { ascending: false });

  // Find conversation matching the requested student to preselect it
  let initialActiveId: string | undefined;
  if (searchParams.student && convs) {
    initialActiveId = convs.find((c: any) => c.student_id === searchParams.student)?.id;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">צ׳אט</h1>
        <p className="text-gray-500 mt-1">תקשורת ישירה עם המתאמנים שלך</p>
      </div>
      <ChatClient
        currentUserId={user.id}
        conversations={(convs as any) || []}
        initialActiveId={initialActiveId}
      />
    </div>
  );
}
