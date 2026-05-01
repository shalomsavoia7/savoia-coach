'use client';

import { useMemo, useState } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Area, AreaChart
} from 'recharts';
import { TrendingDown, TrendingUp, Minus, Dumbbell, Activity, Scale } from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface Props {
  checkins: any[];
  sessions: any[];
  setLogs: any[];
}

export function ProgressClient({ checkins, sessions, setLogs }: Props) {
  const [metric, setMetric] = useState<'weight_kg' | 'body_fat_percent' | 'waist_cm' | 'chest_cm' | 'arm_cm'>('weight_kg');

  const metricOptions = [
    { value: 'weight_kg', label: 'משקל', unit: 'ק״ג' },
    { value: 'body_fat_percent', label: '% שומן', unit: '%' },
    { value: 'waist_cm', label: 'מותן', unit: 'ס״מ' },
    { value: 'chest_cm', label: 'חזה', unit: 'ס״מ' },
    { value: 'arm_cm', label: 'זרוע', unit: 'ס״מ' },
  ] as const;

  const currentMetric = metricOptions.find((m) => m.value === metric)!;

  // Body data
  const bodyData = useMemo(() => {
    return checkins
      .filter((c) => c[metric] != null)
      .map((c) => ({
        date: new Date(c.checkin_date).toLocaleDateString('he-IL', { day: 'numeric', month: 'short' }),
        value: Number(c[metric]),
        full: c.checkin_date,
      }));
  }, [checkins, metric]);

  // Trend
  const trend = useMemo(() => {
    if (bodyData.length < 2) return { delta: 0, pct: 0 };
    const first = bodyData[0].value;
    const last = bodyData[bodyData.length - 1].value;
    const delta = last - first;
    const pct = first ? (delta / first) * 100 : 0;
    return { delta, pct };
  }, [bodyData]);

  // Workout volume per week
  const volumeData = useMemo(() => {
    const buckets: Record<string, number> = {};
    sessions.forEach((s) => {
      if (!s.completed_at) return;
      const d = new Date(s.completed_at);
      const monday = new Date(d);
      monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const key = monday.toISOString().slice(0, 10);
      buckets[key] = (buckets[key] || 0) + 1;
    });
    return Object.entries(buckets)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([k, v]) => ({
        week: new Date(k).toLocaleDateString('he-IL', { day: 'numeric', month: 'short' }),
        sessions: v,
      }));
  }, [sessions]);

  // Strength PRs - top 5 exercises with most data points
  const prData = useMemo(() => {
    const byExercise: Record<string, { date: string; weight: number }[]> = {};
    setLogs.forEach((log: any) => {
      const name = log.plan_exercise?.exercise?.name;
      if (!name || !log.weight_kg) return;
      if (!byExercise[name]) byExercise[name] = [];
      byExercise[name].push({
        date: log.performed_at,
        weight: log.weight_kg,
      });
    });

    const top = Object.entries(byExercise)
      .sort(([, a], [, b]) => b.length - a.length)
      .slice(0, 3);

    return top.map(([name, data]) => {
      // Take max weight per date
      const maxByDay: Record<string, number> = {};
      data.forEach((d) => {
        const day = d.date.slice(0, 10);
        maxByDay[day] = Math.max(maxByDay[day] || 0, d.weight);
      });
      const series = Object.entries(maxByDay)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([day, w]) => ({
          date: new Date(day).toLocaleDateString('he-IL', { day: 'numeric', month: 'short' }),
          weight: w,
        }));
      const start = series[0]?.weight ?? 0;
      const end = series[series.length - 1]?.weight ?? 0;
      return { name, series, delta: end - start };
    });
  }, [setLogs]);

  const TrendIcon = trend.delta > 0 ? TrendingUp : trend.delta < 0 ? TrendingDown : Minus;
  const trendColor = trend.delta > 0 ? 'text-emerald-600' : trend.delta < 0 ? 'text-red-600' : 'text-gray-500';

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">ההתקדמות שלי</h1>
        <p className="text-sm text-gray-500 mt-1">מעקב לאורך 6 החודשים האחרונים</p>
      </div>

      {/* Body metrics */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Scale className="w-5 h-5 text-brand" />
          <h2 className="font-bold text-gray-900">מדדי גוף</h2>
        </div>

        {/* Metric selector */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
          {metricOptions.map((m) => (
            <button
              key={m.value}
              onClick={() => setMetric(m.value)}
              className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                metric === m.value
                  ? 'bg-brand text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {bodyData.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Scale className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm">עדיין אין נתונים — מלא צ׳קאין כדי להתחיל</p>
          </div>
        ) : (
          <>
            <div className="flex items-baseline gap-3 mb-4">
              <span className="text-3xl font-bold text-gray-900">
                {bodyData[bodyData.length - 1].value} {currentMetric.unit}
              </span>
              {bodyData.length > 1 && (
                <span className={`text-sm font-semibold flex items-center gap-1 ${trendColor}`}>
                  <TrendIcon className="w-4 h-4" />
                  {trend.delta > 0 ? '+' : ''}{trend.delta.toFixed(1)} {currentMetric.unit}
                </span>
              )}
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={bodyData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="brandFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#006af8" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#006af8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} reversed />
                <YAxis tick={{ fontSize: 11 }} orientation="right" domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ direction: 'rtl', borderRadius: 12, border: '1px solid #e5e7eb' }}
                  formatter={(v: number) => [`${v} ${currentMetric.unit}`, currentMetric.label]}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#006af8"
                  strokeWidth={2.5}
                  fill="url(#brandFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </>
        )}
      </Card>

      {/* Workout volume */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-brand" />
          <h2 className="font-bold text-gray-900">אימונים בשבוע</h2>
        </div>
        {volumeData.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Activity className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm">אין עדיין אימונים שהושלמו</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={volumeData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="week" tick={{ fontSize: 11 }} reversed />
              <YAxis tick={{ fontSize: 11 }} orientation="right" allowDecimals={false} />
              <Tooltip
                contentStyle={{ direction: 'rtl', borderRadius: 12, border: '1px solid #e5e7eb' }}
                formatter={(v: number) => [`${v} אימונים`, 'שבוע']}
              />
              <Bar dataKey="sessions" fill="#006af8" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>

      {/* Strength PRs */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Dumbbell className="w-5 h-5 text-brand" />
          <h2 className="font-bold text-gray-900">התקדמות בכוח</h2>
        </div>
        {prData.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Dumbbell className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm">אין עדיין מספיק נתונים — תעד אימונים</p>
          </div>
        ) : (
          <div className="space-y-6">
            {prData.map((pr) => (
              <div key={pr.name}>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 text-sm">{pr.name}</h3>
                  <span className={`text-xs font-bold ${
                    pr.delta > 0 ? 'text-emerald-600' : pr.delta < 0 ? 'text-red-600' : 'text-gray-500'
                  }`}>
                    {pr.delta > 0 ? '+' : ''}{pr.delta.toFixed(1)} ק״ג
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={120}>
                  <LineChart data={pr.series} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} reversed hide={pr.series.length > 6} />
                    <YAxis tick={{ fontSize: 10 }} orientation="right" domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{ direction: 'rtl', borderRadius: 12, border: '1px solid #e5e7eb' }}
                      formatter={(v: number) => [`${v} ק״ג`, 'משקל מקסימלי']}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="#006af8"
                      strokeWidth={2}
                      dot={{ fill: '#006af8', r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
