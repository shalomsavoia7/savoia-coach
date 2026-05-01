'use client';

import { useState } from 'react';
import { Play, CheckCircle2, Dumbbell as DumbbellIcon, Youtube } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { createClient } from '@/lib/supabase/client';
import { youtubeEmbedUrl } from '@/lib/utils/youtube';
import { Modal } from '@/components/ui/Modal';

interface Props {
  planName: string;
  days: any[];
  studentId: string;
  preselectedDayId?: string;
}

interface SetLog {
  set_number: number;
  reps_done: string;
  weight_kg: string;
  done: boolean;
}

export function WorkoutClient({ planName, days, studentId, preselectedDayId }: Props) {
  const supabase = createClient();
  const [activeDayId, setActiveDayId] = useState(preselectedDayId || days[0]?.id);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [logs, setLogs] = useState<Record<string, SetLog[]>>({});
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);

  const activeDay = days.find((d) => d.id === activeDayId);

  async function startSession() {
    if (!activeDay) return;
    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({
        student_id: studentId,
        workout_day_id: activeDay.id,
        status: 'in_progress',
        started_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) {
      alert(error.message);
      return;
    }
    setSessionId(data.id);

    // Initialize log skeleton from the plan
    const init: Record<string, SetLog[]> = {};
    activeDay.plan_exercises.forEach((pe: any) => {
      init[pe.id] = Array.from({ length: pe.sets }, (_, i) => ({
        set_number: i + 1,
        reps_done: '',
        weight_kg: pe.target_weight_kg ? String(pe.target_weight_kg) : '',
        done: false,
      }));
    });
    setLogs(init);
  }

  async function toggleSet(peId: string, setIdx: number) {
    const set = logs[peId][setIdx];
    if (!set.reps_done) {
      alert('הזן מספר חזרות לפני סימון הסט');
      return;
    }

    const wasDone = set.done;
    setLogs((prev) => ({
      ...prev,
      [peId]: prev[peId].map((s, i) => (i === setIdx ? { ...s, done: !s.done } : s)),
    }));

    if (!wasDone && sessionId) {
      await supabase.from('set_logs').insert({
        session_id: sessionId,
        plan_exercise_id: peId,
        set_number: set.set_number,
        reps_done: Number(set.reps_done),
        weight_kg: set.weight_kg ? Number(set.weight_kg) : null,
      });
    }
  }

  function updateSet(peId: string, setIdx: number, field: 'reps_done' | 'weight_kg', value: string) {
    setLogs((prev) => ({
      ...prev,
      [peId]: prev[peId].map((s, i) => (i === setIdx ? { ...s, [field]: value } : s)),
    }));
  }

  async function completeWorkout() {
    if (!sessionId) return;
    setCompleting(true);
    await supabase
      .from('workout_sessions')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', sessionId);
    setCompleting(false);
    setSessionId(null);
    setLogs({});
    alert('כל הכבוד! האימון הושלם 💪');
  }

  const totalSets = Object.values(logs).reduce((acc, sets) => acc + sets.length, 0);
  const doneSets = Object.values(logs).reduce(
    (acc, sets) => acc + sets.filter((s) => s.done).length,
    0
  );
  const progressPct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{planName}</h1>
        <p className="text-sm text-gray-500 mt-1">בחר יום ולחץ "התחל" לתיעוד הסטים</p>
      </div>

      {/* Day tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {days.map((d) => (
          <button
            key={d.id}
            onClick={() => {
              if (sessionId && !confirm('יש אימון פעיל. לעבור ליום אחר?')) return;
              setActiveDayId(d.id);
              setSessionId(null);
              setLogs({});
            }}
            className={`flex-shrink-0 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${
              activeDayId === d.id
                ? 'bg-brand text-white shadow-soft'
                : 'bg-white text-gray-700 border border-gray-200'
            }`}
          >
            {d.name}
          </button>
        ))}
      </div>

      {/* Progress */}
      {sessionId && (
        <Card className="bg-gradient-to-l from-brand-50 to-white border-brand-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-brand">אימון בתהליך</span>
            <span className="text-sm font-bold text-brand">{doneSets}/{totalSets} סטים</span>
          </div>
          <div className="h-2 bg-white rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </Card>
      )}

      {/* Exercises */}
      {activeDay && (
        <>
          {!sessionId ? (
            <div className="text-center py-4">
              <Button onClick={startSession} size="lg" className="w-full sm:w-auto">
                <Play className="w-5 h-5" />
                התחל אימון
              </Button>
            </div>
          ) : null}

          <div className="space-y-3">
            {activeDay.plan_exercises.map((pe: any, i: number) => (
              <Card key={pe.id} className="p-4">
                <div className="flex items-start gap-3 mb-4">
                  {pe.exercise.thumbnail_url ? (
                    <button
                      onClick={() => pe.exercise.youtube_url && setVideoUrl(pe.exercise.youtube_url)}
                      className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={pe.exercise.thumbnail_url} alt="" className="w-full h-full object-cover" />
                      {pe.exercise.youtube_url && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                          <Youtube className="w-6 h-6 text-white" />
                        </div>
                      )}
                    </button>
                  ) : (
                    <div className="w-20 h-20 rounded-lg bg-brand-100 flex items-center justify-center flex-shrink-0">
                      <DumbbellIcon className="w-7 h-7 text-brand" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-gray-400">#{i + 1}</span>
                      <h3 className="font-bold text-gray-900">{pe.exercise.name}</h3>
                    </div>
                    <p className="text-sm text-gray-500">
                      {pe.sets} × {pe.reps}
                      {pe.target_weight_kg && ` · יעד: ${pe.target_weight_kg} ק״ג`}
                      {pe.rest_seconds && ` · מנוחה: ${pe.rest_seconds} שנ׳`}
                    </p>
                    {pe.notes && (
                      <p className="text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded-lg mt-2 inline-block">
                        💡 {pe.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Sets table */}
                {sessionId && logs[pe.id] && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500 px-1">
                      <div className="col-span-2">סט</div>
                      <div className="col-span-4">חזרות</div>
                      <div className="col-span-4">משקל (ק״ג)</div>
                      <div className="col-span-2 text-center">✓</div>
                    </div>
                    {logs[pe.id].map((set, setIdx) => (
                      <div
                        key={setIdx}
                        className={`grid grid-cols-12 gap-2 items-center p-2 rounded-lg ${
                          set.done ? 'bg-emerald-50' : 'bg-gray-50'
                        }`}
                      >
                        <div className="col-span-2 text-sm font-bold text-gray-700">
                          {set.set_number}
                        </div>
                        <input
                          type="number"
                          inputMode="numeric"
                          value={set.reps_done}
                          onChange={(e) => updateSet(pe.id, setIdx, 'reps_done', e.target.value)}
                          disabled={set.done}
                          placeholder="—"
                          className="col-span-4 px-2 py-1.5 text-sm border border-gray-200 rounded-md focus:ring-2 focus:ring-brand focus:outline-none disabled:bg-gray-100"
                        />
                        <input
                          type="number"
                          step="0.5"
                          inputMode="decimal"
                          value={set.weight_kg}
                          onChange={(e) => updateSet(pe.id, setIdx, 'weight_kg', e.target.value)}
                          disabled={set.done}
                          placeholder="—"
                          className="col-span-4 px-2 py-1.5 text-sm border border-gray-200 rounded-md focus:ring-2 focus:ring-brand focus:outline-none disabled:bg-gray-100"
                        />
                        <button
                          onClick={() => toggleSet(pe.id, setIdx)}
                          className={`col-span-2 h-9 rounded-md flex items-center justify-center transition ${
                            set.done
                              ? 'bg-emerald-500 text-white'
                              : 'bg-white border border-gray-200 hover:border-brand'
                          }`}
                        >
                          <CheckCircle2 className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>

          {sessionId && (
            <div className="sticky bottom-24 left-0 right-0 bg-white border-t border-gray-100 p-4 -mx-4">
              <Button
                onClick={completeWorkout}
                loading={completing}
                size="lg"
                className="w-full"
              >
                <CheckCircle2 className="w-5 h-5" />
                סיים אימון ({progressPct}%)
              </Button>
            </div>
          )}
        </>
      )}

      {/* Video modal */}
      <Modal open={!!videoUrl} onClose={() => setVideoUrl(null)} size="xl">
        {videoUrl && youtubeEmbedUrl(videoUrl) && (
          <div className="aspect-video">
            <iframe
              src={youtubeEmbedUrl(videoUrl)!}
              className="w-full h-full rounded-lg"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
              allowFullScreen
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
