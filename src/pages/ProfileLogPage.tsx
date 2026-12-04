import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Award, Plus } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { LogCard } from '../components/log/LogCard';
import type { AuthState } from '../hooks/useAuth';
import { useClimbingSpots } from '../hooks/useClimbingSpots';
import { supabase } from '../lib/supabase';
import type { ClimbingLogRow } from '../types';

interface ProfileLogPageProps {
  auth: AuthState;
  onOpenAuthModal: () => void;
}

export function ProfileLogPage({ auth, onOpenAuthModal }: ProfileLogPageProps) {
  const { spots } = useClimbingSpots();
  const [logs, setLogs] = useState<ClimbingLogRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [spotName, setSpotName] = useState('');
  const [routeName, setRouteName] = useState('');
  const [grade, setGrade] = useState('');
  const [climbedAt, setClimbedAt] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [memo, setMemo] = useState('');
  const [isCompleted, setIsCompleted] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchLogs = useCallback(async () => {
    if (!supabase || !auth.user) {
      setLogs([]);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('climbing_logs')
      .select('*')
      .eq('user_id', auth.user.id)
      .order('climbed_at', { ascending: false });

    if (queryError) {
      setError('등반 기록을 불러오는 중 오류가 발생했습니다.');
      setLoading(false);
      return;
    }

    setLogs((data as ClimbingLogRow[] | null) ?? []);
    setLoading(false);
  }, [auth.user]);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const handleCreateLog = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !auth.user) {
      onOpenAuthModal();
      return;
    }
    if (!spotName.trim() || !routeName.trim() || !grade.trim()) return;

    setSubmitting(true);
    setError(null);

    const matchedSpot = spots.find((s) => s.name === spotName.trim());

    const { error: insertError } = await supabase.from('climbing_logs').insert({
      user_id: auth.user.id,
      spot_id: matchedSpot?.id ?? null,
      spot_name: spotName.trim(),
      route_name: routeName.trim(),
      grade: grade.trim(),
      climbed_at: climbedAt,
      memo: memo.trim(),
      is_completed: isCompleted,
    });

    setSubmitting(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }

    setRouteName('');
    setGrade('');
    setMemo('');
    await fetchLogs();
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-slate-900 p-6 text-white shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          Step 4 · 등반 기록 작성 & 아카이빙
        </p>
        <h1 className="mt-1 text-2xl font-bold">나의 클라이밍 로그</h1>
        <p className="mt-1 text-sm text-slate-300">
          완등한 루트와 등반 메모를 기록하여 나만의 등반 아카이브를 쌓아보세요.
        </p>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!auth.user ? (
        <EmptyState
          icon={<Award className="h-9 w-9" />}
          title="로그인 후 등반 기록을 관리해 보세요"
          description="개인 등반 기록은 Supabase RLS 정책을 통해 본인 계정에서만 안전하게 조회·수정할 수 있습니다."
          action={
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              로그인 / 회원가입
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleCreateLog}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
          >
            <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
              <Plus className="h-4 w-4 text-teal-700" />
              <span>새 등반 기록 작성</span>
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                등반지명
              </label>
              <input
                type="text"
                list="spot-name-suggestions"
                value={spotName}
                onChange={(e) => setSpotName(e.target.value)}
                placeholder="예: 더클라임연남"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                required
              />
              <datalist id="spot-name-suggestions">
                {spots.map((spot) => (
                  <option key={spot.id} value={spot.name} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  루트 / 문제명
                </label>
                <input
                  type="text"
                  value={routeName}
                  onChange={(e) => setRouteName(e.target.value)}
                  placeholder="예: 파랑 3번"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  난이도
                </label>
                <input
                  type="text"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="예: V4 / 5.10b"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                등반 일자
              </label>
              <input
                type="date"
                value={climbedAt}
                onChange={(e) => setClimbedAt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                메모
              </label>
              <textarea
                rows={3}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="핵심 무브나 컨디션을 기록해 보세요"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isCompleted}
                onChange={(e) => setIsCompleted(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>완등 완료</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {submitting ? '저장 중...' : '기록 저장하기'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            {loading ? (
              <p className="py-10 text-center text-sm text-slate-500">
                등반 기록을 불러오는 중입니다...
              </p>
            ) : logs.length === 0 ? (
              <EmptyState
                icon={<Award className="h-8 w-8" />}
                title="아직 작성된 등반 기록이 없습니다"
                description="왼쪽 작성 폼에서 첫 번째 완등 루트를 기록해 보세요."
              />
            ) : (
              logs.map((log) => <LogCard key={log.id} log={log} />)
            )}
          </div>
        </div>
      )}
    </div>
  );
}
