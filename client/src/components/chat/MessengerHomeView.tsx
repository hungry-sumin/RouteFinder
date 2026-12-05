import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { MessengerView } from '../../contexts/MessengerContext';
import type { AppUser, ClimbingGroup, ClimbingSpot } from '../../types';
import { extractGroupMeta } from '../../utils/communityCategory';
import { getCrewMeta } from '../../utils/crewMetaStorage';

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
  const [searchQuery, setSearchQuery] = useState('');

  const spotById = useMemo(
    () => new Map(spots.map((s) => [s.id, s])),
    [spots],
  );

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return joinedGroups;

    return joinedGroups.filter((group) => {
      const spot = group.spotId ? spotById.get(group.spotId) : undefined;
      const crewMeta = getCrewMeta(group.id);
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
  }, [joinedGroups, searchQuery, spotById]);

  const selectedMeta = selectedGroup ? getCrewMeta(selectedGroup.id) : null;
  const isSelectedVerified =
    selectedMeta?.crewType === 'org' &&
    selectedMeta?.verificationStatus === 'approved';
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

      {/* Selected Group Indicator Capsule */}
      <div className="shrink-0">
        <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3.5 py-1 text-xs font-bold text-[var(--rf-text)]">
          <span>단체방 :</span>
          {selectedGroup ? (
            <>
              {isSelectedVerified && (
                <span
                  title="관리자 인증 공식 단체"
                  className="inline-flex shrink-0 items-center rounded-full bg-[var(--rf-accent)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--rf-text)]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                    className="h-3 w-3"
                  >
                    <path d="M13.5 4.2a1 1 0 0 0-1.72 0L7.3 11.7 5.65 9.1a1 1 0 0 0-1.7.02L1.18 13.7A1.5 1.5 0 0 0 2.47 16h19.06a1.5 1.5 0 0 0 1.28-2.29l-9.3-9.51ZM12.64 6.6l3.48 5.4-2.12 1.2-1.95-1.95a1 1 0 0 0-1.42 0l-1.5 1.5 3.51-6.15Z" />
                  </svg>
                </span>
              )}
              <span className="truncate">
                {selectedMeta?.titleOverride ?? selectedGroup.title}
              </span>
            </>
          ) : (
            <span>선택된 단체 없음</span>
          )}
        </span>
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
            const crewMeta = getCrewMeta(group.id);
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
                  <div className="inline-block max-w-full truncate rounded-full bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-text)]">
                    단체방 : {displayTitle}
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
    </div>
  );
}
