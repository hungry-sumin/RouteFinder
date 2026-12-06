import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Search, User as UserIcon, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import type { MessengerView } from '../../contexts/MessengerContext';
import { CREW_META_QUERY_KEY, useCrewMetaMap } from '../../hooks/useCrewMetaMap';
import type { AppUser, ClimbingGroup, ClimbingSpot } from '../../types';
import { extractGroupMeta } from '../../utils/communityCategory';
import {
  approvePendingJoinRequest,
  getPendingRequestsForGroup,
  isGroupOfficiallyVerified,
  isOrganizationGroup,
  rejectPendingJoinRequest,
} from '../../utils/crewMetaStorage';
import { VerifiedOrgMark } from '../common/VerifiedOrgMark';

interface MessengerHomeViewProps {
  user: AppUser | null;
  joinedGroups: ClimbingGroup[];
  selectedGroup: ClimbingGroup | null;
  spots: ClimbingSpot[];
  loading: boolean;
  onSelectRoom: (groupId: string) => void;
  onChangeView: (view: MessengerView) => void;
}

export function MessengerHomeView({
  user,
  joinedGroups,
  selectedGroup,
  spots,
  loading,
  onSelectRoom,
  onChangeView,
}: MessengerHomeViewProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const metaMap = useCrewMetaMap();
  const [searchQuery, setSearchQuery] = useState('');
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);

  const spotById = useMemo(
    () => new Map(spots.map((s) => [s.id, s])),
    [spots],
  );

  const joinedOrganizations = useMemo(
    () =>
      user
        ? joinedGroups.filter((group) => isOrganizationGroup(group, metaMap))
        : [],
    [joinedGroups, metaMap, user],
  );

  const ledPendingItems = useMemo(() => {
    if (!user) return [];
    return joinedOrganizations
      .filter((org) => org.createdBy === user.id)
      .flatMap((org) => {
        const orgName = metaMap[org.id]?.titleOverride ?? org.title;
        return getPendingRequestsForGroup(metaMap[org.id]).map((request) => ({
          org,
          orgName,
          request,
        }));
      });
  }, [joinedOrganizations, metaMap, user]);

  const handleApproveApplicant = async (
    groupId: string,
    orgName: string,
    applicantUserId: string,
    applicantName: string,
  ) => {
    approvePendingJoinRequest(groupId, applicantUserId);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CREW_META_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['groups'] }),
      queryClient.invalidateQueries({ queryKey: ['my-joined-groups'] }),
    ]);
    toast.success(`${applicantName}님의 '${orgName}' 가입을 승인했습니다.`);
  };

  const handleRejectApplicant = async (
    groupId: string,
    orgName: string,
    applicantUserId: string,
    applicantName: string,
  ) => {
    rejectPendingJoinRequest(groupId, applicantUserId);
    await queryClient.invalidateQueries({ queryKey: CREW_META_QUERY_KEY });
    toast.info(`${applicantName}님의 '${orgName}' 가입 요청을 거절했습니다.`);
  };

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return joinedGroups;

    return joinedGroups.filter((group) => {
      const spot = group.spotId ? spotById.get(group.spotId) : undefined;
      const crewMeta = metaMap[group.id];
      const dateText =
        crewMeta?.dateLabel ?? (group.scheduledAt ?? group.createdAt).slice(0, 10);
      const searchable = [
        crewMeta?.titleOverride ?? group.title,
        crewMeta?.description ?? group.description,
        crewMeta?.spotName ?? '',
        dateText,
        spot?.name ?? '',
        spot?.region ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [joinedGroups, metaMap, searchQuery, spotById]);

  const canOpenSettings = Boolean(user);

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-hidden p-3.5">
      {/* Top Sage Search Capsule */}
      <div
        className="flex shrink-0 items-center gap-2 rounded-full border border-[var(--rf-border)] px-3.5 py-1.5"
        style={{ backgroundColor: 'var(--rf-accent)' }}
      >
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="#날짜, 암장이름 등으로 찾기"
          className="w-full bg-transparent text-xs font-medium text-[#1d201d] placeholder:text-[#232629]/70 focus:outline-none"
        />
        <Search className="h-4 w-4 shrink-0 text-[#232629]" />
      </div>

      {/* Joined Organization Indicator Capsules (Never shows crews) + Leader Pending Approval Badge */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {joinedOrganizations.length === 0 ? (
            <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3.5 py-1 text-xs font-bold text-[var(--rf-text-muted)]">
              소속된 단체가 없습니다
            </span>
          ) : (
            joinedOrganizations.map((org) => {
              const orgName = metaMap[org.id]?.titleOverride ?? org.title;
              const isVerified = isGroupOfficiallyVerified(org.id, metaMap);
              return (
                <button
                  key={org.id}
                  type="button"
                  onClick={() =>
                    navigate(
                      `/community?category=${encodeURIComponent('단체')}&orgId=${encodeURIComponent(org.id)}`,
                    )
                  }
                  title="클릭하여 해당 단체 전용 커뮤니티 게시판으로 이동"
                  className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3.5 py-1 text-xs font-bold text-[var(--rf-text)] transition-colors hover:bg-[var(--rf-accent-soft)]"
                >
                  <span>소속 단체 :</span>
                  {isVerified && <VerifiedOrgMark size="xs" />}
                  <span className="truncate">{orgName}</span>
                </button>
              );
            })
          )}
        </div>

        {user && ledPendingItems.length > 0 && (
          <button
            type="button"
            onClick={() => setApprovalModalOpen(true)}
            title="방장 단체 가입 승인 대기 목록 열기"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border-[1.5px] border-[var(--rf-border)] bg-rose-600 px-3 py-1 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-rose-700"
          >
            <span>승인</span>
            <span>{ledPendingItems.length}</span>
          </button>
        )}
      </div>

      {/* Scrollable Group Room Cards or Empty State */}
      <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
        {!user ? (
          <div className="flex h-full items-center justify-center text-center text-xs font-medium text-[var(--rf-text-muted)]">
            로그인 후 참여 중인 등반 메신저를 이용할 수 있습니다
          </div>
        ) : loading ? (
          <div className="flex h-full items-center justify-center text-center text-xs text-[var(--rf-text-muted)]">
            메신저 목록을 불러오는 중입니다...
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center text-xs font-medium text-[var(--rf-text-muted)]">
            메신저 목록이 없습니다
          </div>
        ) : (
          filteredRooms.map((group) => {
            const spot = group.spotId ? spotById.get(group.spotId) : undefined;
            const meta = extractGroupMeta(group);
            const crewMeta = metaMap[group.id];
            const isOrg = isOrganizationGroup(group, metaMap);
            const isVerifiedOrg = isGroupOfficiallyVerified(group.id, metaMap);
            const displayTitle = crewMeta?.titleOverride ?? group.title;
            const dateLabel =
              crewMeta?.dateLabel ??
              (group.scheduledAt ?? group.createdAt).slice(0, 10);
            const placeLabel = crewMeta?.meetingTime
              ? `${crewMeta.meetingTime} · ${crewMeta.meetingPlace ?? spot?.name ?? '장소협의'}`
              : spot
                ? `${spot.region} · ${group.difficultyLevel}`
                : group.difficultyLevel;
            const spotLabel =
              crewMeta?.spotName ?? (spot ? spot.name : displayTitle);
            const memoLabel =
              crewMeta?.description ||
              meta.cleanDescription ||
              '준비물 및 일정 공지 없음';

            return (
              <article
                key={group.id}
                onClick={() => onSelectRoom(group.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRoom(group.id);
                  }
                }}
                className={`cursor-pointer overflow-hidden rounded-2xl border-[1.5px] transition-transform hover:translate-y-[-1px] ${
                  selectedGroup?.id === group.id
                    ? 'ring-2 ring-[var(--rf-accent)]'
                    : ''
                }`}
                style={{ borderColor: 'var(--rf-border)' }}
              >
                {/* Charcoal Top Area */}
                <div
                  className="space-y-1.5 p-3"
                  style={{
                    backgroundColor: 'var(--rf-secondary)',
                    color: 'var(--rf-text-on-dark)',
                  }}
                >
                  <div className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-text)]">
                    <span>{isOrg ? '소속 단체 :' : '등반 크루 :'}</span>
                    {isVerifiedOrg && <VerifiedOrgMark size="xs" />}
                    <span className="truncate">{displayTitle}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-text)]">
                      {dateLabel}
                    </span>
                    <span className="truncate rounded-full bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-text)]">
                      {placeLabel}
                    </span>
                  </div>

                  <p className="truncate pt-0.5 text-sm font-bold text-[var(--rf-text-on-dark)]">
                    {spotLabel}
                  </p>
                </div>

                {/* Warm Beige Bottom Memo Area */}
                <div className="border-t-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-2 text-xs font-medium text-[var(--rf-text)]">
                  <p className="truncate">메모 : {memoLabel}</p>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Bottom 3 Action Buttons */}
      <div className="flex shrink-0 flex-col gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => onChangeView('join')}
          className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] py-1.5 text-xs font-bold text-[var(--rf-text)] transition-colors hover:bg-[var(--rf-accent-soft)]"
        >
          등반 크루 / 단체 참여하기
        </button>
        <button
          type="button"
          disabled={!canOpenSettings}
          title={
            canOpenSettings
              ? '새 단체 등록 및 내 단체 설정 열기'
              : '로그인 후 이용할 수 있습니다'
          }
          onClick={() => onChangeView('settings')}
          className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] py-1.5 text-xs font-bold text-[var(--rf-text)] transition-colors hover:bg-[var(--rf-accent-soft)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          단체 설정
        </button>
        <button
          type="button"
          onClick={() => onChangeView('create')}
          className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] py-1.5 text-xs font-bold text-[var(--rf-text)] transition-colors hover:bg-[var(--rf-accent-soft)]"
        >
          등반 크루 모집하기
        </button>
      </div>

      {/* Leader Approval Queue Modal */}
      {approvalModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
            <div className="rf-panel flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden">
              <div className="rf-panel-header flex shrink-0 items-center justify-between px-5 py-3">
                <span className="text-sm font-bold">
                  단체 가입 승인 대기 ({ledPendingItems.length})
                </span>
                <button
                  type="button"
                  onClick={() => setApprovalModalOpen(false)}
                  className="rounded-lg p-1 hover:bg-white/10"
                  aria-label="닫기"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4">
                {ledPendingItems.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[var(--rf-text-muted)]">
                    현재 승인 대기 중인 가입 신청이 없습니다.
                  </p>
                ) : (
                  ledPendingItems.map(({ org, orgName, request }) => (
                    <div
                      key={`${org.id}:${request.userId}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Link
                          to={`/users/${request.userId}`}
                          onClick={() => setApprovalModalOpen(false)}
                          title={`${request.userName} 프로필 보기`}
                          className="shrink-0 rounded-full transition-transform hover:scale-105"
                        >
                          {request.userAvatar ? (
                            <img
                              src={request.userAvatar}
                              alt={request.userName}
                              className="h-9 w-9 rounded-full border border-[var(--rf-border)] object-cover"
                            />
                          ) : (
                            <div
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--rf-border)] text-[#1d201d]"
                              style={{ backgroundColor: 'var(--rf-accent)' }}
                            >
                              <UserIcon className="h-4 w-4" />
                            </div>
                          )}
                        </Link>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[var(--rf-text)]">
                            {request.userName}
                          </p>
                          <p className="truncate text-[11px] font-semibold text-[var(--rf-text-muted)]">
                            {orgName} · {request.requestedAt.slice(0, 10)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void handleApproveApplicant(
                              org.id,
                              orgName,
                              request.userId,
                              request.userName,
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-accent)] px-3 py-1 text-[11px] font-extrabold text-[#1d201d] hover:bg-[var(--rf-accent-hover)]"
                        >
                          <Check className="h-3 w-3" />
                          <span>승인</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleRejectApplicant(
                              org.id,
                              orgName,
                              request.userId,
                              request.userName,
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <X className="h-3 w-3" />
                          <span>거절</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
