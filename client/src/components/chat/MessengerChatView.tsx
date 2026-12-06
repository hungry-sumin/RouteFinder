import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowLeft, MapPin, Send, User as UserIcon, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCrewMetaMap } from '../../hooks/useCrewMetaMap';
import { useRealtimeChat } from '../../hooks/useRealtimeChat';
import {
  ensureBasicUserProfile,
  getUserProfileExtras,
} from '../../services/userProfileService';
import { TERRAIN_LABELS, type AppUser, type ClimbingGroup, type ClimbingSpot } from '../../types';
import { extractGroupMeta } from '../../utils/communityCategory';
import { isGroupOfficiallyVerified } from '../../utils/crewMetaStorage';
import { VerifiedOrgMark } from '../common/VerifiedOrgMark';
import {
  findTagAutocompleteCandidates,
  matchSpotsByHashtags,
} from '../../utils/tagParser';
import { TagMessageText } from './TagMessageText';

interface MessengerChatViewProps {
  user: AppUser | null;
  group: ClimbingGroup | null;
  spots: ClimbingSpot[];
  onBack: () => void;
}

export function MessengerChatView({
  user,
  group,
  spots,
  onBack,
}: MessengerChatViewProps) {
  const chat = useRealtimeChat(group?.id ?? null);
  const metaMap = useCrewMetaMap();
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [previewSpot, setPreviewSpot] = useState<ClimbingSpot | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const spot = useMemo(
    () => (group?.spotId ? spots.find((s) => s.id === group.spotId) : undefined),
    [group?.spotId, spots],
  );
  const meta = group ? extractGroupMeta(group) : null;

  const autocompleteSpots = useMemo(
    () => findTagAutocompleteCandidates(messageInput, spots),
    [messageInput, spots],
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.messages.length]);

  useEffect(() => {
    for (const msg of chat.messages) {
      if (msg.senderId && msg.senderName) {
        ensureBasicUserProfile(msg.senderId, msg.senderName);
      }
    }
  }, [chat.messages]);

  const handleSelectAutocomplete = (spotName: string) => {
    setMessageInput((prev) =>
      prev.replace(/(^|\s)#([가-힣a-zA-Z0-9_-]*)$/, `$1#${spotName} `),
    );
  };

  const submitMessage = async () => {
    const trimmed = messageInput.trim();
    if (!trimmed || !group || sending) return;

    const matchedSpots = matchSpotsByHashtags(trimmed, spots);
    setSending(true);
    const { error } = await chat.sendMessage(
      trimmed,
      matchedSpots.map((s) => s.id),
    );
    setSending(false);

    if (error) {
      toast.error(error);
      return;
    }
    setMessageInput('');
    if (matchedSpots.length > 0) {
      setPreviewSpot(matchedSpots[0]);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
  };

  if (!group || !meta) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-5 text-center">
        <p className="text-xs text-[var(--rf-text-muted)]">
          선택된 단체방을 찾을 수 없습니다.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="rounded-full border border-[var(--rf-border)] bg-[var(--rf-surface)] px-4 py-1.5 text-xs font-bold"
        >
          메신저 홈으로
        </button>
      </div>
    );
  }

  const crewMeta = group ? (metaMap[group.id] ?? null) : null;
  const isVerifiedOrg = group
    ? isGroupOfficiallyVerified(group.id, metaMap)
    : false;
  const dateLabel =
    crewMeta?.dateLabel ?? (group.scheduledAt ?? group.createdAt).slice(0, 10);
  const placeLabel = crewMeta?.meetingTime
    ? `${crewMeta.meetingTime} · ${crewMeta.meetingPlace ?? spot?.name ?? '장소협의'}`
    : spot
      ? `${spot.region} · ${group.difficultyLevel}`
      : group.difficultyLevel;
  const displayTitle = crewMeta?.titleOverride ?? group.title;
  const displaySpot = crewMeta?.spotName ?? (spot ? spot.name : displayTitle);
  const displayMemo =
    crewMeta?.description || meta.cleanDescription || '준비물 및 안내 사항 없음';

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Top Pinned Schedule Card */}
      <div className="shrink-0 p-3 pb-1">
        <div
          className="overflow-hidden rounded-2xl border-[1.5px]"
          style={{ borderColor: 'var(--rf-border)' }}
        >
          <div
            className="space-y-1.5 p-3"
            style={{
              backgroundColor: 'var(--rf-secondary)',
              color: 'var(--rf-text-on-dark)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-semibold hover:bg-black/40"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>뒤로가기</span>
              </button>
              <span className="inline-flex min-w-0 items-center gap-1 truncate text-[11px] font-semibold text-[var(--rf-accent)]">
                {isVerifiedOrg && <VerifiedOrgMark size="xs" />}
                <span className="truncate">{displayTitle}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-text)]">
                {dateLabel}
              </span>
              <span className="truncate rounded-full bg-[var(--rf-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-text)]">
                {placeLabel}
              </span>
            </div>

            <p className="truncate text-sm font-bold">{displaySpot}</p>
          </div>

          <div className="border-t-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-2 text-xs font-medium text-[var(--rf-text)]">
            <p className="truncate">메모 : {displayMemo}</p>
          </div>
        </div>
      </div>

      {/* #Tag Spot Summary Popover Card (when a #spot tag is clicked) */}
      {previewSpot && (
        <div className="mx-3 mt-1 shrink-0 rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface-elevated)] p-3 text-xs shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold text-[#1d201d]"
                style={{ backgroundColor: 'var(--rf-accent)' }}
              >
                {TERRAIN_LABELS[previewSpot.terrainType]} ·{' '}
                {previewSpot.gradeMin}~{previewSpot.gradeMax}
              </span>
              <p className="mt-1 font-bold text-[var(--rf-text)]">
                #{previewSpot.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewSpot(null)}
              className="rounded-lg p-1 text-[var(--rf-text-muted)] hover:bg-[var(--rf-accent-soft)]"
              aria-label="요약 닫기"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-[var(--rf-text-muted)]">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">
              [{previewSpot.region}] {previewSpot.address}
            </span>
          </p>
          <div className="mt-2 flex justify-end">
            <Link
              to={`/spots/${previewSpot.id}`}
              className="rounded-full bg-[var(--rf-secondary)] px-3 py-1 text-[11px] font-semibold text-[var(--rf-text-on-dark)] hover:opacity-90"
            >
              상세 페이지 이동 →
            </Link>
          </div>
        </div>
      )}

      {/* Realtime Message Feed */}
      <div className="flex-1 space-y-2 overflow-y-auto px-3.5 py-2.5">
        {chat.loading ? (
          <p className="py-8 text-center text-xs text-[var(--rf-text-muted)]">
            메시지를 불러오는 중입니다...
          </p>
        ) : chat.error ? (
          <p className="py-8 text-center text-xs text-rose-700">{chat.error}</p>
        ) : chat.messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--rf-text-muted)]">
            첫 메시지를 남겨보세요! (#암장명 으로 정보 공유 가능)
          </p>
        ) : (
          chat.messages.map((msg, index) => {
            const isMine = msg.senderId === user?.id;
            const prevMsg = index > 0 ? chat.messages[index - 1] : null;
            const isGroupedWithPrev = prevMsg?.senderId === msg.senderId;
            const senderProfile = getUserProfileExtras(msg.senderId);
            const senderAvatar = isMine
              ? (user?.avatar ?? senderProfile?.avatar ?? null)
              : (senderProfile?.avatar ?? null);

            if (isMine) {
              return (
                <div
                  key={msg.id}
                  className={`flex items-start justify-end gap-2 ${
                    isGroupedWithPrev ? 'mt-0.5' : 'mt-2'
                  }`}
                >
                  <div
                    className="max-w-[78%] rounded-2xl px-3.5 py-2 text-xs font-medium text-[#1d201d]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    <TagMessageText
                      content={msg.content}
                      spots={spots}
                      onSelectSpot={setPreviewSpot}
                    />
                  </div>
                  {isGroupedWithPrev ? (
                    <div className="h-7 w-7 shrink-0" />
                  ) : (
                    <Link
                      to={`/users/${msg.senderId}`}
                      title="내 프로필 보기"
                      className="shrink-0 rounded-full transition-transform hover:scale-105"
                    >
                      {senderAvatar ? (
                        <img
                          src={senderAvatar}
                          alt={msg.senderName}
                          className="h-7 w-7 rounded-full border border-[var(--rf-border)] object-cover hover:ring-2 hover:ring-[var(--rf-accent)]"
                        />
                      ) : (
                        <div
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--rf-border)] text-[10px] font-bold text-[#1d201d] hover:ring-2 hover:ring-[var(--rf-accent)]"
                          style={{ backgroundColor: 'var(--rf-accent)' }}
                        >
                          {msg.senderName ? (
                            msg.senderName.slice(0, 1).toUpperCase()
                          ) : (
                            <UserIcon className="h-3.5 w-3.5" />
                          )}
                        </div>
                      )}
                    </Link>
                  )}
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2 ${
                  isGroupedWithPrev ? 'mt-0.5' : 'mt-2'
                }`}
              >
                {isGroupedWithPrev ? (
                  <div className="h-7 w-7 shrink-0" />
                ) : (
                  <Link
                    to={`/users/${msg.senderId}`}
                    title={`${msg.senderName} 프로필 보기`}
                    className="shrink-0 rounded-full transition-transform hover:scale-105"
                  >
                    {senderAvatar ? (
                      <img
                        src={senderAvatar}
                        alt={msg.senderName}
                        className="h-7 w-7 rounded-full border border-[var(--rf-border)] object-cover hover:ring-2 hover:ring-[var(--rf-accent)]"
                      />
                    ) : (
                      <div
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--rf-border)] text-[10px] font-bold text-[#1d201d] hover:ring-2 hover:ring-[var(--rf-accent)]"
                        style={{ backgroundColor: 'var(--rf-accent)' }}
                      >
                        {msg.senderName ? (
                          msg.senderName.slice(0, 1).toUpperCase()
                        ) : (
                          <UserIcon className="h-3.5 w-3.5" />
                        )}
                      </div>
                    )}
                  </Link>
                )}

                <div className="flex max-w-[80%] flex-col items-start">
                  {!isGroupedWithPrev && (
                    <span className="mb-0.5 text-[10px] font-semibold text-[var(--rf-text-muted)]">
                      {msg.senderName}
                    </span>
                  )}
                  <div
                    className="rounded-2xl px-3.5 py-2 text-xs font-medium text-[#1d201d]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    <TagMessageText
                      content={msg.content}
                      spots={spots}
                      onSelectSpot={setPreviewSpot}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Autocomplete + Rounded Message Input + Charcoal Send Bar */}
      <div className="shrink-0 p-3 pt-1">
        {autocompleteSpots.length > 0 && (
          <div className="mb-1.5 flex flex-wrap gap-1 rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface-elevated)] p-1.5 shadow-sm">
            {autocompleteSpots.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectAutocomplete(s.name)}
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-[#1d201d] hover:opacity-90"
                style={{ backgroundColor: 'var(--rf-accent)' }}
              >
                #{s.name}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          className="overflow-hidden rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)]"
        >
          <textarea
            rows={2}
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending}
            placeholder="메시지 입력 (#암장명 태그 가능, Enter 전송)"
            className="w-full resize-none bg-transparent px-3.5 py-2.5 text-xs text-[var(--rf-text)] placeholder:text-[var(--rf-text-muted)] focus:outline-none"
          />
          <div
            className="flex items-center justify-between px-3 py-1.5"
            style={{ backgroundColor: 'var(--rf-secondary)' }}
          >
            <span className="text-[10px] text-[var(--rf-text-on-dark)]/70">
              Shift+Enter 줄바꿈
            </span>
            <button
              type="submit"
              disabled={sending || !messageInput.trim()}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-[var(--rf-bg)] transition-opacity hover:opacity-85 disabled:opacity-40"
              aria-label="메시지 전송"
            >
              <Send className="h-3.5 w-3.5 fill-current" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
