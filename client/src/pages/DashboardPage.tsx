import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BarChart3,
  Edit3,
  Eye,
  Lock,
  PlusCircle,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
import {
  DEFAULT_CLIMBING_SKILLS,
  SKILL_PROFICIENCY_OPTIONS,
  getClimbingBadgeSummary,
  getUserProfileExtras,
  resolveLogPhotoUrl,
  saveLogLocalPhoto,
  saveUserProfileExtras,
  type SkillProficiency,
  type UserClimbingSkills,
} from '../services/userProfileService';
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
  const [skills, setSkills] = useState<UserClimbingSkills>({
    ...DEFAULT_CLIMBING_SKILLS,
  });
  const [isLogsPublic, setIsLogsPublic] = useState(false);
  const [profileVersion, setProfileVersion] = useState(0);

  useEffect(() => {
    if (!user) return;
    const stored = getUserProfileExtras(user.id);
    if (stored) {
      setSkills(stored.skills);
      setIsLogsPublic(stored.isLogsPublic);
    } else {
      setSkills({ ...DEFAULT_CLIMBING_SKILLS });
      setIsLogsPublic(false);
    }
  }, [user]);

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

  useEffect(() => {
    if (!user) return;
    const orgBadges = myOrganizations.map((org) => ({
      id: org.id,
      name: metaMap[org.id]?.titleOverride ?? org.title,
      isVerified: isGroupOfficiallyVerified(org.id, metaMap),
    }));
    saveUserProfileExtras(user.id, {
      name: user.name,
      avatar: user.avatar,
      organizations: orgBadges,
      affiliationLabel: orgBadges[0] ? `<${orgBadges[0].name}>` : undefined,
      publicLogsSnapshot: isLogsPublic ? logs : [],
    });
  }, [user, myOrganizations, metaMap, isLogsPublic, logs]);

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
        const updated = await updateLog(editingId, {
          spotName: values.spotName.trim(),
          routeName: values.routeName.trim(),
          grade: values.grade.trim(),
          climbedAt: values.climbedAt,
          memo: values.memo.trim(),
          photoUrl: trimmedPhoto || null,
          isCompleted: values.isCompleted,
        });
        saveLogLocalPhoto(updated.id, values.localImageDataUrl || null);
        toast.success('등반 기록이 수정되었습니다.');
      } else {
        const created = await createLog({
          spotName: values.spotName.trim(),
          spotId: matchedSpot?.id ?? null,
          routeName: values.routeName.trim(),
          grade: values.grade.trim(),
          climbedAt: values.climbedAt,
          memo: values.memo.trim(),
          photoUrl: trimmedPhoto || null,
          isCompleted: values.isCompleted,
        });
        if (values.localImageDataUrl) {
          saveLogLocalPhoto(created.id, values.localImageDataUrl);
        }
        toast.success('새 등반 기록이 저장되었습니다.');
      }

      setModalOpen(false);
      setEditingLog(null);
      await queryClient.invalidateQueries({ queryKey: ['my-logs', user?.id] });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSaveSkills = (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const orgBadges = myOrganizations.map((org) => ({
      id: org.id,
      name: metaMap[org.id]?.titleOverride ?? org.title,
      isVerified: isGroupOfficiallyVerified(org.id, metaMap),
    }));
    saveUserProfileExtras(user.id, {
      name: user.name,
      avatar: user.avatar,
      organizations: orgBadges,
      affiliationLabel: orgBadges[0] ? `<${orgBadges[0].name}>` : undefined,
      skills,
      isLogsPublic,
      publicLogsSnapshot: isLogsPublic ? logs : [],
    });
    setProfileVersion((v) => v + 1);
    toast.success('등반 능력 및 기록 공개 설정이 저장되었습니다.');
  };

  const handleDeleteLog = async (logId: string) => {
    if (!window.confirm('이 등반 기록을 삭제하시겠습니까?')) return;
    try {
      await deleteLog(logId);
      saveLogLocalPhoto(logId, null);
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

          {/* 3) Climbing Belay & Experience Summary Badge */}
          <div
            data-profile-version={profileVersion}
            className="mt-2 rounded-full px-3 py-1 text-[11px] font-bold text-[#1d201d]"
            style={{ backgroundColor: 'var(--rf-accent)' }}
          >
            {user ? getClimbingBadgeSummary(user.id) : '빌레이 미설정'}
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
            <div className="space-y-4">
              {/* Editable Climbing Skills & Privacy Form */}
              <form
                onSubmit={handleSaveSkills}
                className="rf-card space-y-4 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[var(--rf-text)]">
                      등반 능력 및 기록 공개 설정
                    </h2>
                    <p className="text-xs text-[var(--rf-text-muted)]">
                      입력한 능력 정보는 내 공개 프로필에 표시되며, 등반 기록 공개 여부를 선택할 수 있습니다.
                    </p>
                  </div>
                  {user && (
                    <Link
                      to={`/users/${user.id}`}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-1 text-xs font-bold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>내 공개 프로필 보기</span>
                    </Link>
                  )}
                </div>

                {/* 1~3) Capsule Selectors: 선등 / 선등 빌레이 / 후등 빌레이 */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(
                    [
                      { key: 'leadClimbing', label: '선등' },
                      { key: 'leadBelay', label: '선등 빌레이' },
                      { key: 'followBelay', label: '후등 빌레이' },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-3"
                    >
                      <p className="mb-2 text-xs font-bold text-[var(--rf-text)]">
                        {item.label}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {SKILL_PROFICIENCY_OPTIONS.map((opt: SkillProficiency) => {
                          const selected = skills[item.key] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setSkills((prev) => ({
                                  ...prev,
                                  [item.key]: opt,
                                }))
                              }
                              className={`rounded-full border border-[var(--rf-border)] px-3 py-1 text-xs font-bold transition-colors ${
                                selected
                                  ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                                  : 'bg-[var(--rf-surface-elevated)] text-[var(--rf-text-muted)] hover:bg-[var(--rf-accent-soft)]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 4) 보유장비 */}
                <div>
                  <label
                    htmlFor="skills-gear"
                    className="block text-xs font-bold text-[var(--rf-text)]"
                  >
                    보유장비
                  </label>
                  <input
                    id="skills-gear"
                    type="text"
                    value={skills.gear}
                    onChange={(e) =>
                      setSkills((prev) => ({ ...prev, gear: e.target.value }))
                    }
                    placeholder="예: 암벽화, 하네스, 퀵드로우 12개, 60m 싱글 자일, 헬멧"
                    className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2 text-sm text-[var(--rf-text)]"
                  />
                </div>

                {/* 5) 경력 (활동 년수 + 특이사항) */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[180px_1fr]">
                  <div>
                    <label
                      htmlFor="skills-years"
                      className="block text-xs font-bold text-[var(--rf-text)]"
                    >
                      경력 (활동 년수)
                    </label>
                    <input
                      id="skills-years"
                      type="text"
                      value={skills.experienceYears}
                      onChange={(e) =>
                        setSkills((prev) => ({
                          ...prev,
                          experienceYears: e.target.value,
                        }))
                      }
                      placeholder="예: 3년"
                      className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2 text-sm text-[var(--rf-text)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="skills-notes"
                      className="block text-xs font-bold text-[var(--rf-text)]"
                    >
                      특이사항 (자격증, 기관 소속 등)
                    </label>
                    <textarea
                      id="skills-notes"
                      rows={2}
                      value={skills.experienceNotes}
                      onChange={(e) =>
                        setSkills((prev) => ({
                          ...prev,
                          experienceNotes: e.target.value,
                        }))
                      }
                      placeholder="예: 대한산악연맹 스포츠클라이밍 지도자, 대학산악연맹 수료"
                      className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2 text-sm text-[var(--rf-text)]"
                    />
                  </div>
                </div>

                {/* Public Logs Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-3">
                  <div>
                    <p className="text-xs font-bold text-[var(--rf-text)]">
                      내 등반 기록 타인 공개
                    </p>
                    <p className="text-[11px] text-[var(--rf-text-muted)]">
                      공개로 설정하면 다른 사용자가 내 프로필에서 완등 기록을 열람할 수 있습니다.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsLogsPublic(true)}
                      className={`inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] px-3.5 py-1 text-xs font-bold ${
                        isLogsPublic
                          ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                          : 'bg-[var(--rf-surface-elevated)] text-[var(--rf-text-muted)]'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>공개</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsLogsPublic(false)}
                      className={`inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] px-3.5 py-1 text-xs font-bold ${
                        !isLogsPublic
                          ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                          : 'bg-[var(--rf-surface-elevated)] text-[var(--rf-text-muted)]'
                      }`}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>비공개</span>
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-full border border-[var(--rf-border)] px-5 py-2 text-xs font-bold text-[var(--rf-text-on-dark)] hover:opacity-90"
                    style={{ backgroundColor: 'var(--rf-secondary)' }}
                  >
                    능력 및 공개 설정 저장
                  </button>
                </div>
              </form>

              {/* Existing Stats Card */}
              <section className="rf-card space-y-5 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-base font-bold text-[var(--rf-text)]">
                    <BarChart3 className="h-4 w-4 text-[var(--rf-secondary)]" />
                    <span>완등 통계</span>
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
            </div>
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
                    const resolvedPhoto = resolveLogPhotoUrl(log);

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

                        {/* Bottom: 2-column when photo exists, full-width text when no photo */}
                        <div
                          className={`mt-2.5 grid grid-cols-1 gap-2.5 ${
                            resolvedPhoto ? 'sm:grid-cols-[1fr_140px]' : ''
                          }`}
                        >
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

                          {resolvedPhoto && (
                            <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl bg-[var(--rf-bg)]">
                              <img
                                src={resolvedPhoto}
                                alt={log.routeName}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          )}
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
