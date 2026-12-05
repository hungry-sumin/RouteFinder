import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BarChart3,
  Camera,
  Edit3,
  PlusCircle,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ProfileSettingsPanel } from '../components/auth/ProfileSettingsPanel';
import { EmptyState } from '../components/common/EmptyState';
import { VerifiedOrgMark } from '../components/common/VerifiedOrgMark';
import { LogFormModal, type LogFormValues } from '../components/log/LogFormModal';
import { SpotSubmissionForm } from '../components/map/SpotSubmissionForm';
import { useAuth } from '../contexts/AuthContext';
import { useCrewMetaMap } from '../hooks/useCrewMetaMap';
import { useSpots } from '../hooks/useSpots';
import {
  createLog,
  deleteLog,
  fetchGroups,
  fetchMyJoinedGroupIds,
  fetchMyLogs,
  updateLog,
} from '../services/communityApi';
import { TERRAIN_LABELS, type ClimbingLog } from '../types';
import { computeClimbingStats } from '../utils/climbingStats';
import {
  isGroupOfficiallyVerified,
  isOrganizationGroup,
} from '../utils/crewMetaStorage';
import { extractErrorMessage } from '../utils/errorMessage';

type DashboardTab = 'skills' | 'logs' | 'settings' | 'submit';

export function DashboardPage() {
  const { user, signOut } = useAuth();
  const { spots } = useSpots();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<DashboardTab>('logs');
  const [sortOrder, setSortOrder] = useState<'latest' | 'oldest'>('latest');
  const [showDetails, setShowDetails] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<ClimbingLog | null>(null);
  const [defaultSpotName, setDefaultSpotName] = useState('');

  useEffect(() => {
    const spotParam = searchParams.get('spotName');
    if (spotParam) {
      setActiveTab('logs');
      setDefaultSpotName(spotParam);
      setEditingLog(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['my-logs', user?.id],
    queryFn: fetchMyLogs,
    enabled: Boolean(user),
  });

  const metaMap = useCrewMetaMap();
  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: fetchGroups,
    enabled: Boolean(user),
  });
  const { data: joinedIds = [] } = useQuery({
    queryKey: ['my-joined-groups', user?.id],
    queryFn: () => fetchMyJoinedGroupIds(user!.id),
    enabled: Boolean(user),
  });

  const myOrganizations = useMemo(() => {
    if (!user) return [];
    const joinedSet = new Set(joinedIds);
    return groups.filter(
      (group) =>
        (joinedSet.has(group.id) || group.createdBy === user.id) &&
        isOrganizationGroup(group, metaMap),
    );
  }, [groups, joinedIds, metaMap, user]);

  const stats = useMemo(() => computeClimbingStats(logs), [logs]);

  const spotById = useMemo(
    () => new Map(spots.map((s) => [s.id, s])),
    [spots],
  );
  const spotByName = useMemo(
    () => new Map(spots.map((s) => [s.name, s])),
    [spots],
  );

  const sortedLogs = useMemo(() => {
    const copy = [...logs];
    copy.sort((a, b) =>
      sortOrder === 'latest'
        ? b.climbedAt.localeCompare(a.climbedAt)
        : a.climbedAt.localeCompare(b.climbedAt),
    );
    return copy;
  }, [logs, sortOrder]);

  const handleSaveLog = async (values: LogFormValues, editingId?: string) => {
    const trimmedPhoto = values.photoUrl.trim();
    if (trimmedPhoto && !trimmedPhoto.startsWith('https://')) {
      toast.error('인증 사진 URL은 https:// 로 시작해야 합니다.');
      return;
    }

    try {
      const matchedSpot = spotByName.get(values.spotName.trim());
      if (editingId) {
        await updateLog(editingId, {
          spotName: values.spotName.trim(),
          routeName: values.routeName.trim(),
          grade: values.grade.trim(),
          climbedAt: values.climbedAt,
          memo: values.memo.trim(),
          photoUrl: trimmedPhoto || null,
          isCompleted: values.isCompleted,
        });
        toast.success('등반 기록이 수정되었습니다.');
      } else {
        await createLog({
          spotName: values.spotName.trim(),
          spotId: matchedSpot?.id ?? null,
          routeName: values.routeName.trim(),
          grade: values.grade.trim(),
          climbedAt: values.climbedAt,
          memo: values.memo.trim(),
          photoUrl: trimmedPhoto || null,
          isCompleted: values.isCompleted,
        });
        toast.success('새 등반 기록이 저장되었습니다.');
      }

      setModalOpen(false);
      setEditingLog(null);
      await queryClient.invalidateQueries({ queryKey: ['my-logs', user?.id] });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!window.confirm('이 등반 기록을 삭제하시겠습니까?')) return;
    try {
      await deleteLog(logId);
      await queryClient.invalidateQueries({ queryKey: ['my-logs', user?.id] });
      toast.info('등반 기록이 삭제되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleLogout = async () => {
    await signOut();
    queryClient.clear();
    navigate('/');
  };

  const menuButtonClass = (tabKey: DashboardTab) =>
    `w-full rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
      activeTab === tabKey
        ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)] shadow-sm'
        : 'text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
    }`;

  return (
    <div className="space-y-4">
      {/* Top Rounded Charcoal Header */}
      <div
        className="rounded-2xl border-[1.5px] px-5 py-3 text-center shadow-sm"
        style={{
          backgroundColor: 'var(--rf-header-bg)',
          borderColor: 'var(--rf-border)',
          color: 'var(--rf-text-on-dark)',
        }}
      >
        <h1 className="text-base font-bold tracking-wide sm:text-lg">
          내 등반
        </h1>
      </div>

      {/* 2-Column Split: Left Profile Sidebar + Right Content */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[230px_minmax(0,1fr)]">
        {/* Left Profile Sidebar (Ordered 1~8 per Spec) */}
        <aside className="flex flex-col items-center rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-5 text-center">
          {/* 1) Circular Profile Avatar */}
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="h-24 w-24 rounded-full border-[1.5px] border-[var(--rf-border)] object-cover"
            />
          ) : (
            <div
              className="flex h-24 w-24 items-center justify-center rounded-full border-[1.5px] border-[var(--rf-border)] text-[#1d201d]"
              style={{ backgroundColor: 'var(--rf-accent)' }}
            >
              <UserIcon className="h-10 w-10" />
            </div>
          )}

          {/* 2) Nickname & Organizations */}
          <p className="mt-3 text-lg font-bold text-[var(--rf-text)]">
            {user?.name}
          </p>

          {myOrganizations.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1">
              {myOrganizations.map((org) => {
                const orgName = metaMap[org.id]?.titleOverride ?? org.title;
                const verified = isGroupOfficiallyVerified(org.id, metaMap);
                return (
                  <span
                    key={org.id}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-text)]"
                  >
                    {verified && <VerifiedOrgMark size="xs" />}
                    <span>&lt;{orgName}&gt;</span>
                  </span>
                );
              })}
            </div>
          )}

          {/* 3) Climbing Ability & Grade Summary Badge */}
          <div
            className="mt-2 rounded-full px-3 py-1 text-[11px] font-bold text-[#1d201d]"
            style={{ backgroundColor: 'var(--rf-accent)' }}
          >
            {stats.tierLabel} · 최고 {stats.highestGrade} · 완등{' '}
            {stats.completedLogs}회
          </div>

          {/* 4~8) Sidebar Menu */}
          <nav className="mt-5 flex w-full flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('skills')}
              className={menuButtonClass('skills')}
            >
              등반 능력
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={menuButtonClass('logs')}
            >
              등반 기록
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={menuButtonClass('settings')}
            >
              개인정보 변경
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('submit')}
              className={menuButtonClass('submit')}
            >
              신규 암장 제보
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-2 w-full rounded-xl px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              로그아웃
            </button>
          </nav>
        </aside>

        {/* Right Main Content Area */}
        <div>
          {/* View: 등반 능력 */}
          {activeTab === 'skills' && (
            <section className="rf-card space-y-5 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-base font-bold text-[var(--rf-text)]">
                  <BarChart3 className="h-4 w-4 text-[var(--rf-secondary)]" />
                  <span>등반 능력 및 완등 통계</span>
                </h2>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold text-[#1d201d]"
                  style={{ backgroundColor: 'var(--rf-accent)' }}
                >
                  {stats.tierLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-4">
                  <p className="text-xs text-[var(--rf-text-muted)]">
                    최고 완등 난이도
                  </p>
                  <p className="mt-1 text-xl font-bold text-[var(--rf-secondary)]">
                    {stats.highestGrade}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-4">
                  <p className="text-xs text-[var(--rf-text-muted)]">
                    총 완등 횟수
                  </p>
                  <p className="mt-1 text-xl font-bold text-[var(--rf-text)]">
                    {stats.completedLogs}회
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-4">
                  <p className="text-xs text-[var(--rf-text-muted)]">
                    완등률
                  </p>
                  <p className="mt-1 text-xl font-bold text-[var(--rf-text)]">
                    {stats.totalLogs > 0
                      ? `${Math.round((stats.completedLogs / stats.totalLogs) * 100)}%`
                      : '0%'}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-[var(--rf-text-muted)]">
                  난이도별 기록 분포
                </h3>
                {stats.gradeDistribution.length === 0 ? (
                  <p className="text-xs text-[var(--rf-text-muted)]">
                    집계할 등반 기록이 아직 없습니다.
                  </p>
                ) : (
                  stats.gradeDistribution.map((entry) => {
                    const pct = Math.max(
                      12,
                      Math.round((entry.totalCount / stats.totalLogs) * 100),
                    );
                    return (
                      <div key={entry.grade} className="space-y-1 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span>{entry.grade}</span>
                          <span>
                            완등 {entry.completedCount} / 전체 {entry.totalCount}
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--rf-bg)]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: 'var(--rf-accent)',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* View: 등반 기록 (Default) */}
          {activeTab === 'logs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-full border border-[var(--rf-border-subtle)] bg-[var(--rf-surface)] p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setSortOrder('latest')}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        sortOrder === 'latest'
                          ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                          : 'text-[var(--rf-text-muted)]'
                      }`}
                    >
                      최신순
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortOrder('oldest')}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        sortOrder === 'oldest'
                          ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                          : 'text-[var(--rf-text-muted)]'
                      }`}
                    >
                      오래된순
                    </button>
                  </div>

                  <div className="inline-flex rounded-full border border-[var(--rf-border-subtle)] bg-[var(--rf-surface)] p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setShowDetails(true)}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        showDetails
                          ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                          : 'text-[var(--rf-text-muted)]'
                      }`}
                    >
                      세부보기
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDetails(false)}
                      className={`rounded-full px-3 py-1 transition-colors ${
                        !showDetails
                          ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                          : 'text-[var(--rf-text-muted)]'
                      }`}
                    >
                      세부숨기기
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingLog(null);
                    setDefaultSpotName('');
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rf-border)] px-3.5 py-1.5 text-xs font-bold text-[#1d201d]"
                  style={{ backgroundColor: 'var(--rf-accent)' }}
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>기록 추가</span>
                </button>
              </div>

              {isLoading ? (
                <p className="py-12 text-center text-sm text-[var(--rf-text-muted)]">
                  등반 기록을 불러오는 중입니다...
                </p>
              ) : sortedLogs.length === 0 ? (
                <EmptyState
                  icon={<Award className="h-8 w-8" />}
                  title="아직 작성된 등반 기록이 없습니다"
                  description="상단 '기록 추가' 버튼을 눌러 첫 완등 루트를 남겨보세요."
                />
              ) : (
                <div className="space-y-3">
                  {sortedLogs.map((log) => {
                    const matchedSpot =
                      (log.spotId ? spotById.get(log.spotId) : undefined) ??
                      spotByName.get(log.spotName);

                    return (
                      <article
                        key={log.id}
                        className="rounded-2xl border-[1.5px] p-3"
                        style={{
                          backgroundColor: 'var(--rf-secondary)',
                          borderColor: 'var(--rf-border)',
                        }}
                      >
                        {/* Top Capsule Tags */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-[var(--rf-bg)] px-3 py-1 text-xs font-bold text-[var(--rf-text)]">
                              {log.spotName}
                            </span>
                            <span
                              className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#1d201d]"
                              style={{ backgroundColor: 'var(--rf-accent)' }}
                            >
                              {matchedSpot?.region ?? '지역미상'}
                            </span>
                            <span
                              className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#1d201d]"
                              style={{ backgroundColor: 'var(--rf-accent)' }}
                            >
                              {matchedSpot
                                ? TERRAIN_LABELS[matchedSpot.terrainType]
                                : '클라이밍'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-[var(--rf-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--rf-text)]">
                              {log.climbedAt}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLog(log);
                                setModalOpen(true);
                              }}
                              className="rounded-full bg-[var(--rf-bg)] p-1.5 text-[var(--rf-text)] hover:bg-[var(--rf-surface-elevated)]"
                              aria-label="수정"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteLog(log.id)}
                              className="rounded-full bg-rose-700 p-1.5 text-white hover:bg-rose-800"
                              aria-label="삭제"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Bottom Left (Route + Grade + Memo) & Right (Photo Placeholder) */}
                        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_140px]">
                          <div className="rounded-xl bg-[var(--rf-bg)] p-3 text-xs text-[var(--rf-text)]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-sm">
                                #{log.routeName}
                              </span>
                              <span
                                className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#1d201d]"
                                style={{ backgroundColor: 'var(--rf-accent)' }}
                              >
                                {log.grade}
                              </span>
                              <span className="rounded-full bg-[var(--rf-surface-elevated)] px-2 py-0.5 text-[11px] font-medium">
                                {log.isCompleted ? '완등' : '프로젝트'}
                              </span>
                            </div>

                            {showDetails && (
                              <p className="mt-2 whitespace-pre-line leading-relaxed text-[var(--rf-text-muted)]">
                                {log.memo || '작성된 등반 메모가 없습니다.'}
                              </p>
                            )}
                          </div>

                          <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl bg-[var(--rf-bg)] text-[11px] text-[var(--rf-text-muted)]">
                            {log.photoUrl ? (
                              <img
                                src={log.photoUrl}
                                alt={log.routeName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-1">
                                <Camera className="h-4 w-4 text-[var(--rf-secondary)]" />
                                <span>인증 사진 없음</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* View: 개인정보 변경 */}
          {activeTab === 'settings' && <ProfileSettingsPanel />}

          {/* View: 신규 암장 제보 */}
          {activeTab === 'submit' && (
            <SpotSubmissionForm onSuccess={() => setActiveTab('logs')} />
          )}
        </div>
      </div>

      <LogFormModal
        open={modalOpen}
        editingLog={editingLog}
        defaultSpotName={defaultSpotName}
        onClose={() => {
          setModalOpen(false);
          setEditingLog(null);
        }}
        onSave={handleSaveLog}
      />
    </div>
  );
}
