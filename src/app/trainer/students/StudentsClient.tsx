'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Users as UsersIcon, Phone, ChevronLeft, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

interface Student {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  goal: string | null;
  active: boolean;
  created_at: string;
}

interface Props {
  initialStudents: Student[];
  trainerId: string;
}

export function StudentsClient({ initialStudents, trainerId }: Props) {
  const [students] = useState<Student[]>(initialStudents);
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const filtered = students.filter((s) =>
    s.full_name.toLowerCase().includes(search.toLowerCase())
  );

  // The trainer's UUID — the student types this when signing up so that
  // the auto-create trigger / linkage code wires them to this trainer.
  const inviteCode = trainerId;
  const inviteLink = typeof window !== 'undefined'
    ? `${window.location.origin}/auth/signup?code=${trainerId}`
    : '';

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">המתאמנים שלי</h1>
          <p className="text-gray-500 mt-1">
            {students.filter((s) => s.active).length} פעילים · {students.length} סה״כ
          </p>
        </div>
        <Button onClick={() => setInviteOpen(true)} size="lg">
          <Plus className="w-5 h-5" />
          הזמן מתאמן
        </Button>
      </div>

      {/* Search */}
      <Card className="p-4">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="חפש מתאמן לפי שם..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
      </Card>

      {/* List */}
      {filtered.length === 0 ? (
        <Card className="text-center py-16">
          <UsersIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {students.length === 0 ? 'עדיין אין מתאמנים' : 'לא נמצאו תוצאות'}
          </h3>
          <p className="text-gray-500 mb-6">
            {students.length === 0
              ? 'הזמן את המתאמן הראשון שלך לפלטפורמה'
              : 'נסה חיפוש אחר'}
          </p>
          {students.length === 0 && (
            <Button onClick={() => setInviteOpen(true)}>
              <Plus className="w-5 h-5" />
              הזמן מתאמן
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <Link key={s.id} href={`/trainer/students/${s.id}`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-full bg-brand-100 flex items-center justify-center text-brand text-xl font-bold flex-shrink-0">
                    {s.full_name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-gray-900 truncate">{s.full_name}</h3>
                      {!s.active && (
                        <span className="px-2 py-0.5 text-[10px] bg-gray-100 text-gray-500 rounded-full">
                          לא פעיל
                        </span>
                      )}
                    </div>
                    {s.phone && (
                      <div className="flex items-center gap-1 text-xs text-gray-500 mb-2" dir="ltr">
                        <Phone className="w-3 h-3" />
                        {s.phone}
                      </div>
                    )}
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {s.goal || 'ללא מטרה מוגדרת'}
                    </p>
                  </div>
                  <ChevronLeft className="w-5 h-5 text-gray-300 flex-shrink-0" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Invite modal */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="הזמנת מתאמן" size="md">
        <div className="space-y-4">
          <div className="bg-brand-50 border border-brand-100 rounded-xl p-4">
            <h4 className="font-semibold text-brand mb-2">איך זה עובד?</h4>
            <ol className="text-sm text-gray-700 space-y-1 list-decimal list-inside">
              <li>שלח את הקישור או הקוד למתאמן שלך</li>
              <li>המתאמן ייצור חשבון בהצטרפות</li>
              <li>הוא יקושר אוטומטית אליך כמאמן</li>
            </ol>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">קישור הזמנה</label>
            <div className="flex gap-2">
              <input
                value={inviteLink}
                readOnly
                dir="ltr"
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-sm"
              />
              <Button onClick={() => copy(inviteLink)} variant="secondary">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'הועתק' : 'העתק'}
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">או קוד הזמנה</label>
            <div className="flex gap-2">
              <input
                value={inviteCode}
                readOnly
                dir="ltr"
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 font-mono text-xs"
              />
              <Button onClick={() => copy(inviteCode)} variant="secondary">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
