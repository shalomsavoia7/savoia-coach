'use client';

import { useState } from 'react';
import { Camera, ClipboardCheck, History, Image as ImageIcon, X } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { createClient } from '@/lib/supabase/client';

interface Props {
  studentId: string;
  initialHistory: any[];
}

const today = () => new Date().toISOString().slice(0, 10);

export function CheckinClient({ studentId, initialHistory }: Props) {
  const supabase = createClient();
  const [history, setHistory] = useState<any[]>(initialHistory);
  const [tab, setTab] = useState<'new' | 'history'>('new');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [photos, setPhotos] = useState<{ pose: string; file: File; preview: string }[]>([]);

  const [form, setForm] = useState({
    checkin_date: today(),
    weight_kg: '',
    body_fat_percent: '',
    waist_cm: '',
    chest_cm: '',
    hip_cm: '',
    arm_cm: '',
    thigh_cm: '',
    energy_level: 7,
    sleep_hours: '',
    mood: 7,
    notes: '',
  });

  function addPhoto(pose: string, file: File) {
    if (photos.find((p) => p.pose === pose)) {
      setPhotos((prev) => prev.map((p) => (p.pose === pose ? { pose, file, preview: URL.createObjectURL(file) } : p)));
    } else {
      setPhotos((prev) => [...prev, { pose, file, preview: URL.createObjectURL(file) }]);
    }
  }

  function removePhoto(pose: string) {
    setPhotos((prev) => prev.filter((p) => p.pose !== pose));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      // 1) Insert the check-in row
      const payload: any = {
        student_id: studentId,
        checkin_date: form.checkin_date,
        weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
        body_fat_percent: form.body_fat_percent ? Number(form.body_fat_percent) : null,
        waist_cm: form.waist_cm ? Number(form.waist_cm) : null,
        chest_cm: form.chest_cm ? Number(form.chest_cm) : null,
        hip_cm: form.hip_cm ? Number(form.hip_cm) : null,
        arm_cm: form.arm_cm ? Number(form.arm_cm) : null,
        thigh_cm: form.thigh_cm ? Number(form.thigh_cm) : null,
        energy_level: form.energy_level,
        sleep_hours: form.sleep_hours ? Number(form.sleep_hours) : null,
        mood: form.mood,
        notes: form.notes || null,
      };

      const { data: checkin, error: insErr } = await supabase
        .from('checkins')
        .upsert(payload, { onConflict: 'student_id,checkin_date' })
        .select()
        .single();
      if (insErr) throw insErr;

      // 2) Upload photos
      for (const p of photos) {
        const ext = p.file.name.split('.').pop();
        const path = `${studentId}/${checkin.id}/${p.pose}-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('checkin-photos')
          .upload(path, p.file, { upsert: true });
        if (upErr) throw upErr;

        const { data: { publicUrl } } = supabase.storage
          .from('checkin-photos')
          .getPublicUrl(path);

        await supabase.from('checkin_photos').insert({
          checkin_id: checkin.id,
          photo_url: publicUrl,
          pose: p.pose,
        });
      }

      setSuccess(true);
      setPhotos([]);
      setForm((f) => ({ ...f, weight_kg: '', body_fat_percent: '', waist_cm: '', chest_cm: '', hip_cm: '', arm_cm: '', thigh_cm: '', sleep_hours: '', notes: '' }));

      // Refresh history
      const { data: fresh } = await supabase
        .from('checkins')
        .select('*, photos:checkin_photos(*)')
        .eq('student_id', studentId)
        .order('checkin_date', { ascending: false })
        .limit(8);
      setHistory(fresh || []);

      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בשמירה');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">צ׳קאין שבועי</h1>
        <p className="text-sm text-gray-500 mt-1">תיעוד מדדים, מצב רוח ותמונות התקדמות</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-2xl">
        <button
          onClick={() => setTab('new')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition ${
            tab === 'new' ? 'bg-white text-brand shadow-sm' : 'text-gray-500'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          צ׳קאין חדש
        </button>
        <button
          onClick={() => setTab('history')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition ${
            tab === 'history' ? 'bg-white text-brand shadow-sm' : 'text-gray-500'
          }`}
        >
          <History className="w-4 h-4" />
          היסטוריה ({history.length})
        </button>
      </div>

      {tab === 'new' ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Card>
            <h3 className="font-bold text-gray-900 mb-4">מדדים בסיסיים</h3>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="תאריך"
                type="date"
                value={form.checkin_date}
                onChange={(e) => setForm({ ...form, checkin_date: e.target.value })}
                required
              />
              <Input
                label="משקל (ק״ג)"
                type="number"
                step="0.1"
                value={form.weight_kg}
                onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                placeholder="75.5"
              />
              <Input
                label="% שומן"
                type="number"
                step="0.1"
                value={form.body_fat_percent}
                onChange={(e) => setForm({ ...form, body_fat_percent: e.target.value })}
                placeholder="18"
              />
              <Input
                label="שעות שינה"
                type="number"
                step="0.5"
                value={form.sleep_hours}
                onChange={(e) => setForm({ ...form, sleep_hours: e.target.value })}
                placeholder="7"
              />
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-gray-900 mb-4">היקפים (ס״מ)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Input label="חזה" type="number" step="0.5" value={form.chest_cm}
                onChange={(e) => setForm({ ...form, chest_cm: e.target.value })} />
              <Input label="מותן" type="number" step="0.5" value={form.waist_cm}
                onChange={(e) => setForm({ ...form, waist_cm: e.target.value })} />
              <Input label="ירכיים" type="number" step="0.5" value={form.hip_cm}
                onChange={(e) => setForm({ ...form, hip_cm: e.target.value })} />
              <Input label="זרוע" type="number" step="0.5" value={form.arm_cm}
                onChange={(e) => setForm({ ...form, arm_cm: e.target.value })} />
              <Input label="רגל" type="number" step="0.5" value={form.thigh_cm}
                onChange={(e) => setForm({ ...form, thigh_cm: e.target.value })} />
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-gray-900 mb-4">איך אתה מרגיש?</h3>
            <div className="space-y-4">
              <div>
                <label className="flex items-center justify-between mb-2 text-sm font-medium text-gray-700">
                  <span>רמת אנרגיה</span>
                  <span className="text-brand font-bold">{form.energy_level}/10</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={form.energy_level}
                  onChange={(e) => setForm({ ...form, energy_level: Number(e.target.value) })}
                  className="w-full accent-brand"
                />
              </div>
              <div>
                <label className="flex items-center justify-between mb-2 text-sm font-medium text-gray-700">
                  <span>מצב רוח</span>
                  <span className="text-brand font-bold">{form.mood}/10</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={form.mood}
                  onChange={(e) => setForm({ ...form, mood: Number(e.target.value) })}
                  className="w-full accent-brand"
                />
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Camera className="w-5 h-5" />
              תמונות התקדמות
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {(['front', 'side', 'back'] as const).map((pose) => {
                const labels = { front: 'חזית', side: 'צד', back: 'גב' };
                const photo = photos.find((p) => p.pose === pose);
                return (
                  <label
                    key={pose}
                    className="relative aspect-[3/4] rounded-xl border-2 border-dashed border-gray-200 hover:border-brand cursor-pointer flex flex-col items-center justify-center bg-gray-50 overflow-hidden"
                  >
                    {photo ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photo.preview} alt="" className="absolute inset-0 w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={(e) => { e.preventDefault(); removePhoto(pose); }}
                          className="absolute top-2 right-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-8 h-8 text-gray-300 mb-2" />
                        <span className="text-xs font-semibold text-gray-500">{labels[pose]}</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && addPhoto(pose, e.target.files[0])}
                    />
                  </label>
                );
              })}
            </div>
          </Card>

          <Card>
            <Textarea
              label="הערות (אופציונלי)"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="איך עבר השבוע? דברים שהקשו עליך?"
            />
          </Card>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700">
              ✓ הצ׳קאין נשמר בהצלחה
            </div>
          )}

          <Button type="submit" loading={saving} size="lg" className="w-full">
            שמור צ׳קאין
          </Button>
        </form>
      ) : (
        <div className="space-y-3">
          {history.length === 0 ? (
            <Card className="text-center py-12">
              <History className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">אין עדיין צ׳קאינים</p>
            </Card>
          ) : (
            history.map((c) => (
              <Card key={c.id}>
                <div className="flex items-center justify-between mb-3">
                  <p className="font-bold text-gray-900">
                    {new Date(c.checkin_date).toLocaleDateString('he-IL', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}
                  </p>
                  {c.weight_kg && (
                    <span className="text-lg font-bold text-brand">{c.weight_kg} ק״ג</span>
                  )}
                </div>
                {c.notes && <p className="text-sm text-gray-600 mb-3">{c.notes}</p>}
                {c.trainer_feedback && (
                  <div className="bg-brand-50 border border-brand-100 rounded-lg p-3 mb-3">
                    <p className="text-xs font-semibold text-brand mb-1">פידבק מהמאמן</p>
                    <p className="text-sm text-gray-700">{c.trainer_feedback}</p>
                  </div>
                )}
                {c.photos && c.photos.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto">
                    {c.photos.map((p: any) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={p.id}
                        src={p.photo_url}
                        alt={p.pose}
                        className="w-24 h-32 object-cover rounded-lg flex-shrink-0"
                      />
                    ))}
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
