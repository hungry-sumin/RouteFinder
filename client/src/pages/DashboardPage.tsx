import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Plus, Trash2, User } from 'lucide-react';
import { toast } from 'react-toastify';
import { EmptyState } from '../components/common/EmptyState';
import { LogCard } from '../components/log/LogCard';
import { useAuth } from '../contexts/AuthContext';
import { useSpots } from '../hooks/useSpots';
import { deactivateMyAccount, updateMyProfile } from '../services/authApi';
import { createLog, fetchMyLogs } from '../services/communityApi';
import { extractErrorMessage } from '../utils/errorMessage';

export function DashboardPage() {
  const { user, refreshUser, signOut } = useAuth();
  const { spots } = useSpots();
  const queryClient = useQueryClient();

  const [name, setName] = useState(user?.name ?? '');
  const [avatar, setAvatar] = useState(user?.avatar ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [spotName, setSpotName] = useState('');
  const [routeName, setRouteName] = useState('');
  const [grade, setGrade] = useState('');
  const [climbedAt, setClimbedAt] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [memo, setMemo] = useState('');
  const [isCompleted, setIsCompleted] = useState(true);
  const [savingLog, setSavingLog] = useState(false);

  const { data: logs = [], isLoading: logsLoading } = useQuery({
    queryKey: ['my-logs', user?.id],
    queryFn: fetchMyLogs,
    enabled: Boolean(user),
  });

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateMyProfile({
        name: name.trim(),
        avatar: avatar.trim() || null,
      });
      await refreshUser();
      toast.success('프로필이 수정되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeactivate = async () => {
    try {
      await deactivateMyAccount();
      await signOut();
      toast.info('계정이 비활성화되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleCreateLog = async (e: FormEvent) => {
    e.preventDefault();
    setSavingLog(true);
    try {
      const matched = spots.find((s) => s.name === spotName.trim());
      await createLog({
        spotName: spotName.trim(),
        spotId: matched?.id ?? null,
        routeName: routeName.trim(),
        grade: grade.trim(),
        climbedAt,
        memo: memo.trim(),
        isCompleted,
      });
      setRouteName('');
      setGrade('');
      setMemo('');
      await queryClient.invalidateQueries({ queryKey: ['my-logs', user?.id] });
      toast.success('등반 기록이 저장되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingLog(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-slate-900 p-6 text-white shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          마이 대시보드 & 등반 기록
        </p>
        <h1 className="mt-1 text-2xl font-bold">{user?.name}님의 아카이브</h1>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <form
            onSubmit={handleUpdateProfile}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
              <User className="h-4 w-4 text-teal-700" />
              <span>내 정보 수정</span>
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                표시 이름
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                아바타 URL (https://)
              </label>
              <input
                type="url"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="https://example.com/avatar.png"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full rounded-lg bg-teal-700 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {savingProfile ? '저장 중...' : '프로필 저장'}
            </button>

            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => void handleDeactivate()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>계정 비활성화</span>
              </button>
            </div>
          </form>

          <form
            onSubmit={handleCreateLog}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
              <Plus className="h-4 w-4 text-teal-700" />
              <span>등반 기록 작성</span>
            </h2>
            <input
              type="text"
              list="dashboard-spot-suggestions"
              value={spotName}
              onChange={(e) => setSpotName(e.target.value)}
              placeholder="등반지명 (예: 더클라임연남)"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              required
            />
            <datalist id="dashboard-spot-suggestions">
              {spots.map((s) => (
                <option key={s.id} value={s.name} />
              ))}
            </datalist>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={routeName}
                onChange={(e) => setRouteName(e.target.value)}
                placeholder="루트/문제명"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="난이도 (예: V4)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </div>

            <input
              type="date"
              value={climbedAt}
              onChange={(e) => setClimbedAt(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              required
            />

            <textarea
              rows={2}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="등반 메모"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isCompleted}
                onChange={(e) => setIsCompleted(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              <span>완등 완료</span>
            </label>

            <button
              type="submit"
              disabled={savingLog}
              className="w-full rounded-lg bg-teal-700 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {savingLog ? '저장 중...' : '기록 추가'}
            </button>
          </form>
        </div>

        <div className="space-y-3 lg:col-span-8">
          {logsLoading ? (
            <p className="py-10 text-center text-sm text-slate-500">
              기록을 불러오는 중입니다...
            </p>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<Award className="h-8 w-8" />}
              title="등록된 등반 기록이 없습니다"
              description="왼쪽 폼에서 첫 완등 루트를 기록해 보세요."
            />
          ) : (
            logs.map((log) => <LogCard key={log.id} log={log} />)
          )}
        </div>
      </div>
    </div>
  );
}
