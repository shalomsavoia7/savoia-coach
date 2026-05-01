import { createClient } from '@/lib/supabase/server';
import { ChatClient } from '@/components/shared/ChatClient';
import { Card } from '@/components/ui/Card';
import { MessageCircle } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function StudentChatPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('trainer_id')
    .eq('id', user.id)
    .single();

  if (!profile?.trainer_id) {
    return (
      <Card className="text-center py-16">
        <MessageCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">אין מאמן משויך</h3>
        <p className="text-gray-500">לא ניתן לפתוח צ׳אט עד שתשויך למאמן.</p>
      </Card>
    );
  }

  // The student doesn't have INSERT privilege on conversations (only trainers do).
  // Existence is guaranteed once the trainer has opened the chat at least once.
  const { data: convs } = await supabase
    .from('conversations')
    .select('id, trainer_id, student_id, last_message_at, partner:profiles!conversations_trainer_id_fkey(id, full_name, avatar_url, role)')
    .eq('student_id', user.id)
    .order('last_message_at', { ascending: false });

  if (!convs || convs.length === 0) {
    return (
      <Card className="text-center py-16">
        <MessageCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">המתן למאמן</h3>
        <p className="text-gray-500">הצ׳אט ייפתח ברגע שהמאמן ישלח את ההודעה הראשונה.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">צ׳אט עם המאמן</h1>
      <ChatClient currentUserId={user.id} conversations={convs as any} />
    </div>
  );
}
