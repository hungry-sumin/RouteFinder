import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Award,
  Backpack,
  Compass,
  Lock,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { VerifiedOrgMark } from '../components/common/VerifiedOrgMark';
import { useAuth } from '../contexts/AuthContext';
import { useCrewMetaMap } from '../hooks/useCrewMetaMap';
import { useSpots } from '../hooks/useSpots';
import {
  fetchGroups,
  fetchMyJoinedGroupIds,
  fetchMyLogs,
} from '../services/communityApi';
import {
  getUserProfileExtras,
  resolveLogPhotoUrl,
  resolvePublicUserProfile,
} from '../services/userProfileService';
import { TERRAIN_LABELS } from '../types';
import { computeClimbingStats } from '../utils/climbingStats';
import {
  isAffiliationOfficiallyVerified,
  isGroupOfficiallyVerified,
  isOrganizationGroup,
} from '../utils/crewMetaStorage';

export function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const { user: currentUser } = useAuth();
  const { spots } = useSpots();
  const metaMap = useCrewMetaMap();
  const navigate = useNavigate();

  const isOwnProfile = Boolean(currentUser && userId && currentUser.id === userId);

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: fetchGroups,
    enabled: Boolean(currentUser),
  });

  const { data: ownJoinedIds = [] } = useQuery({
    queryKey: ['my-joined-groups', currentUser?.id],
    queryFn: () => fetchMyJoinedGroupIds(currentUser!.id),
    enabled: isOwnProfile && Boolean(currentUser),
  });

  const { data: ownLogs = [] } = useQuery({
    queryKey: ['my-logs', currentUser?.id],
    queryFn: fetchMyLogs,
    enabled: isOwnProfile && Boolean(currentUser),
  });

  const spotById = useMemo(
    () => new Map(spots.map((s) => [s.id, s])),
    [spots],
  );
  const spotByName = useMemo(
    () => new Map(spots.map((s) => [s.name, s])),
    [spots],
  );

  const profile = useMemo(() => {
    if (!userId) return null;
    const base = resolvePublicUserProfile(userId);

    if (isOwnProfile && currentUser) {
      const stored = getUserProfileExtras(currentUser.id);
      const joinedSet = new Set(ownJoinedIds);
      const myOrgs = groups
        .filter(
          (g) =>
            (joinedSet.has(g.id) || g.createdBy === currentUser.id) &&
            isOrganizationGroup(g, metaMap),
        )
        .map((org) => ({
          id: org.id,
          name: metaMap[org.id]?.titleOverride ?? org.title,
          isVerified: isGroupOfficiallyVerified(org.id, metaMap),
        }));

      const isLogsPublic = stored?.isLogsPublic ?? false;
      const resolvedOwnLogs = ownLogs.map((log) => ({
        ...log,
        photoUrl: resolveLogPhotoUrl(log),
      }));

      return {
        userId: currentUser.id,
        name: currentUser.name,
        avatar: currentUser.avatar,
        affiliationLabel: myOrgs[0] ? `<${myOrgs[0].name}>` : base?.affiliationLabel,
        organizations: myOrgs.length > 0 ? myOrgs : (base?.organizations ?? []),
        skills: stored?.skills ?? base?.skills ?? null,
        isLogsPublic,
        publicLogs: isLogsPublic ? resolvedOwnLogs : [],
      };
    }

    return base;
  }, [userId, isOwnProfile, currentUser, ownJoinedIds, groups, metaMap, ownLogs]);

  const publicStats = useMemo(
    () =>
      profile && profile.isLogsPublic
        ? computeClimbingStats(profile.publicLogs)
        : null,
    [profile],
  );

  if (!profile) {
    return (
      <div className="space-y-4">
        <div
          className="rounded-2xl border-[1.5px] px-5 py-3 text-center shadow-sm"
          style={{
            backgroundColor: 'var(--rf-header-bg)',
            borderColor: 'var(--rf-border)',
            color: 'var(--rf-text-on-dark)',
          }}
        >
          <h1 className="text-base font-bold tracking-wide sm:text-lg">
            프로필
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rf-border)] bg-[var(--rf-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>뒤로가기</span>
        </button>
        <EmptyState
          title="사용자 프로필을 찾을 수 없습니다"
          description="아직 활동 내역이나 공개 프로필이 등록되지 않은 사용자입니다."
        />
      </div>
    );
  }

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
          클라이머 프로필
        </h1>
      </div>

      {/* Top Back & Edit Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rf-border)] bg-[var(--rf-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>뒤로가기</span>
        </button>

        {isOwnProfile && (
          <Link
            to="/dashboard"
            className="rounded-full border border-[var(--rf-border)] px-4 py-1.5 text-xs font-bold text-[#1d201d]"
            style={{ backgroundColor: 'var(--rf-accent)' }}
          >
            내 등반에서 편집하기
          </Link>
        )}
      </div>

      {/* 2-Column Profile Layout */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
        {/* Left Profile Card */}
        <aside className="flex flex-col items-center rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-5 text-center">
          {profile.avatar ? (
            <img
              src={profile.avatar}
              alt={profile.name}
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

          <p className="mt-3 text-lg font-bold text-[var(--rf-text)]">
            {profile.name}
          </p>

          {/* Organization Badges */}
          {profile.organizations.length > 0 ? (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              {profile.organizations.map((org) => {
                const verified =
                  org.isVerified || isGroupOfficiallyVerified(org.id, metaMap);
                return (
                  <span
                    key={org.id}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-text)]"
                  >
                    {verified && <VerifiedOrgMark size="xs" />}
                    <span>&lt;{org.name}&gt;</span>
                  </span>
                );
              })}
            </div>
          ) : profile.affiliationLabel ? (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-text)]">
              {isAffiliationOfficiallyVerified(
                profile.affiliationLabel,
                groups,
                metaMap,
              ) && <VerifiedOrgMark size="xs" />}
              <span>{profile.affiliationLabel}</span>
            </span>
          ) : (
            <span className="mt-2 rounded-full border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] text-[var(--rf-text-muted)]">
              소속 단체 없음
            </span>
          )}

          {publicStats && (
            <div
              className="mt-3 rounded-full px-3 py-1 text-[11px] font-bold text-[#1d201d]"
              style={{ backgroundColor: 'var(--rf-accent)' }}
            >
              {publicStats.tierLabel} · 최고 {publicStats.highestGrade} · 완등{' '}
              {publicStats.completedLogs}회
            </div>
          )}
        </aside>

        {/* Right Content: Climbing Skills + Public Logs */}
        <div className="space-y-4">
          {/* Climbing Skills Card */}
          <section className="rf-card space-y-4 p-5">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-[var(--rf-text)]">
              <ShieldCheck className="h-4 w-4 text-[var(--rf-secondary)]" />
              <span>등반 능력</span>
            </h2>

            {!profile.skills ? (
              <p className="rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-4 text-xs text-[var(--rf-text-muted)]">
                아직 등반 능력 정보가 등록되지 않았습니다.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { label: '선등', value: profile.skills.leadClimbing },
                      { label: '선등 빌레이', value: profile.skills.leadBelay },
                      { label: '후등 빌레이', value: profile.skills.followBelay },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-bold text-[var(--rf-text)]">
                        {item.label}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-extrabold ${
                          item.value === '능숙'
                            ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                            : item.value === '미숙'
                              ? 'bg-[var(--rf-surface-elevated)] text-[var(--rf-text)]'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-3.5 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-[var(--rf-text)]">
                    <Backpack className="h-3.5 w-3.5 text-[var(--rf-secondary)]" />
                    <span>보유장비</span>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[var(--rf-text-muted)]">
                    {profile.skills.gear.trim() || '등록된 보유장비 정보가 없습니다.'}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-3.5 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-[var(--rf-text)]">
                    <Compass className="h-3.5 w-3.5 text-[var(--rf-secondary)]" />
                    <span>경력 및 특이사항</span>
                  </p>
                  <p className="mt-1 font-semibold text-[var(--rf-text)]">
                    활동 년수:{' '}
                    {profile.skills.experienceYears.trim() || '미입력'}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[var(--rf-text-muted)]">
                    {profile.skills.experienceNotes.trim() ||
                      '등록된 특이사항이 없습니다.'}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Public Climbing Logs Section */}
          <section className="rf-card space-y-4 p-5">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-[var(--rf-text)]">
              <Award className="h-4 w-4 text-[var(--rf-secondary)]" />
              <span>등반 기록</span>
            </h2>

            {!profile.isLogsPublic ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-8 text-center">
                <Lock className="mb-2 h-6 w-6 text-[var(--rf-secondary)]" />
                <p className="text-sm font-bold text-[var(--rf-text)]">
                  비공개 설정된 등반 기록입니다
                </p>
                <p className="mt-1 text-xs text-[var(--rf-text-muted)]">
                  사용자가 등반 기록 공개를 허용한 경우에만 열람할 수 있습니다.
                </p>
              </div>
            ) : profile.publicLogs.length === 0 ? (
              <EmptyState
                title="공개된 등반 기록이 없습니다"
                description="아직 작성된 등반 기록이 없습니다."
              />
            ) : (
              <div className="space-y-3">
                {profile.publicLogs.map((log) => {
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
                        <span className="rounded-full bg-[var(--rf-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--rf-text)]">
                          {log.climbedAt}
                        </span>
                      </div>

                      <div
                        className={`mt-2.5 grid grid-cols-1 gap-2.5 ${
                          log.photoUrl ? 'sm:grid-cols-[1fr_140px]' : ''
                        }`}
                      >
                        <div className="rounded-xl bg-[var(--rf-bg)] p-3 text-xs text-[var(--rf-text)]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold">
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
                          <p className="mt-2 whitespace-pre-line leading-relaxed text-[var(--rf-text-muted)]">
                            {log.memo || '작성된 등반 메모가 없습니다.'}
                          </p>
                        </div>

                        {log.photoUrl && (
                          <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl bg-[var(--rf-bg)]">
                            <img
                              src={log.photoUrl}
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
          </section>
        </div>
      </div>
    </div>
  );
}
