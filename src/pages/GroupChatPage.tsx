import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Hash, MessageSquare, Plus, Send, Users } from 'lucide-react';
import { TagMessageText } from '../components/chat/TagMessageText';
import { EmptyState } from '../components/common/EmptyState';
import { SpotSummaryCard } from '../components/map/SpotSummaryCard';
import type { AuthState } from '../hooks/useAuth';
import { useClimbingSpots } from '../hooks/useClimbingSpots';
import { useRealtimeChat } from '../hooks/useRealtimeChat';
import { supabase } from '../lib/supabase';
import type { ClimbingSpotRow, GroupWithDetails } from '../types';
import {
  findTagAutocompleteCandidates,
  matchSpotsByHashtags,
} from '../utils/tagParser';

interface GroupChatPageProps {
  auth: AuthState;
  onOpenAuthModal: () => void;
}

export function GroupChatPage({ auth, onOpenAuthModal }: GroupChatPageProps) {
  const { spots } = useClimbingSpots();
  const [groups, setGroups] = useState<GroupWithDetails[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [joinedGroupIds, setJoinedGroupIds] = useState<Set<string>>(new Set());
  const [groupsLoading, setGroupsLoading] = useState<boolean>(false);
  const [groupError, setGroupError] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newSpotId, setNewSpotId] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);

  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [activeTagSpot, setActiveTagSpot] = useState<ClimbingSpotRow | null>(null);

  const chat = useRealtimeChat(
    selectedGroupId && joinedGroupIds.has(selectedGroupId)
      ? selectedGroupId
      : null,
  );

  const loadGroups = useCallback(async () => {
    if (!supabase) return;
    setGroupsLoading(true);
    setGroupError(null);

    const { data, error } = await supabase
      .from('groups')
      .select('*, spot:climbing_spots(*)')
      .order('created_at', { ascending: false });

    if (error) {
      setGroupError('등반 그룹 목록을 불러오지 못했습니다.');
      setGroupsLoading(false);
      return;
    }

    const rows = (data as GroupWithDetails[] | null) ?? [];
    setGroups(rows);
    if (!selectedGroupId && rows.length > 0) {
      setSelectedGroupId(rows[0].id);
    }

    if (auth.user) {
      const { data: memberships } = await supabase
        .from('group_members')
        .select('group_id')
        .eq('user_id', auth.user.id);
      setJoinedGroupIds(
        new Set((memberships ?? []).map((m) => m.group_id as string)),
      );
    } else {
      setJoinedGroupIds(new Set());
    }

    setGroupsLoading(false);
  }, [auth.user, selectedGroupId]);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

  const autocompleteSpots = useMemo(
    () => findTagAutocompleteCandidates(messageInput, spots),
    [messageInput, spots],
  );

  const handleSelectAutocomplete = (spotName: string) => {
    const replaced = messageInput.replace(
      /(^|\s)#([가-힣a-zA-Z0-9_-]*)$/,
      `$1#${spotName} `,
    );
    setMessageInput(replaced);
  };

  const handleCreateGroup = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !auth.user) {
      onOpenAuthModal();
      return;
    }
    if (!newTitle.trim()) return;

    setCreatingGroup(true);
    setGroupError(null);

    const { data, error } = await supabase
      .from('groups')
      .insert({
        title: newTitle.trim(),
        spot_id: newSpotId || null,
        created_by: auth.user.id,
      })
      .select('id')
      .single();

    setCreatingGroup(false);
    if (error) {
      setGroupError(error.message);
      return;
    }

    setNewTitle('');
    setNewSpotId('');
    if (data?.id) {
      setSelectedGroupId(data.id as string);
    }
    await loadGroups();
  };

  const handleJoinGroup = async (groupId: string) => {
    if (!supabase || !auth.user) {
      onOpenAuthModal();
      return;
    }
    const { error } = await supabase.from('group_members').insert({
      group_id: groupId,
      user_id: auth.user.id,
      role: 'member',
    });
    if (error) {
      setGroupError(error.message);
      return;
    }
    await loadGroups();
  };

  const handleSendMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!auth.user) {
      onOpenAuthModal();
      return;
    }
    const matchedSpots = matchSpotsByHashtags(messageInput, spots);
    setSending(true);
    const { error } = await chat.sendMessage(
      auth.user.id,
      messageInput,
      matchedSpots.map((s) => s.id),
    );
    setSending(false);

    if (!error) {
      setMessageInput('');
      if (matchedSpots.length > 0) {
        setActiveTagSpot(matchedSpots[0]);
      }
    } else {
      setGroupError(error);
    }
  };

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? null;
  const isJoined = Boolean(selectedGroupId && joinedGroupIds.has(selectedGroupId));

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-slate-900 p-6 text-white shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          Step 2 & 3 · 동호인 모집 & #태그 정보 공유
        </p>
        <h1 className="mt-1 text-2xl font-bold">소규모 등반 그룹 & 실시간 채팅</h1>
        <p className="mt-1 text-sm text-slate-300">
          채팅 중 <code>#등반지명</code>을 입력하면 자동완성과 등반지 요약 카드를 즉시 호출할 수 있습니다.
        </p>
      </section>

      {!auth.isConfigured && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Supabase 환경변수가 설정되면 그룹 생성, 참여, 실시간 채팅(Realtime)을 바로 사용할 수 있습니다.
        </div>
      )}

      {groupError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {groupError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-4">
          <form
            onSubmit={handleCreateGroup}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Plus className="h-4 w-4 text-teal-700" />
              <span>새 등반 그룹 만들기</span>
            </h2>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="예: 이번 주 토요일 연남 볼더링"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              required
            />
            <select
              value={newSpotId}
              onChange={(e) => setNewSpotId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
              aria-label="목적지 등반지 선택"
            >
              <option value="">등반지 선택 (선택사항)</option>
              {spots.map((spot) => (
                <option key={spot.id} value={spot.id}>
                  {spot.name} ({spot.region})
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={creatingGroup || !auth.isConfigured}
              className="w-full rounded-lg bg-teal-700 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {auth.user ? (creatingGroup ? '생성 중...' : '그룹 생성') : '로그인 후 생성'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-teal-700" />
              <span>모집 중인 그룹</span>
            </h2>

            {groupsLoading ? (
              <p className="py-6 text-center text-sm text-slate-500">
                그룹 목록을 불러오는 중입니다...
              </p>
            ) : groups.length === 0 ? (
              <EmptyState
                icon={<Users className="h-7 w-7" />}
                title="아직 생성된 그룹이 없습니다"
                description="첫 번째 등반 그룹을 만들어 동호인을 모집해 보세요."
              />
            ) : (
              <ul className="space-y-2">
                {groups.map((group) => (
                  <li key={group.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedGroupId(group.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        selectedGroupId === group.id
                          ? 'border-teal-600 bg-teal-50/70'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-semibold text-slate-900">
                        {group.title}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                        <span>{group.spot?.name ?? '장소 미정'}</span>
                        <span>{group.difficulty_level}</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        <section className="space-y-4 lg:col-span-8">
          <div className="flex h-[480px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedGroup ? selectedGroup.title : '그룹을 선택해 주세요'}
                </h2>
                {selectedGroup?.spot && (
                  <p className="text-xs text-slate-500">
                    목적지: #{selectedGroup.spot.name}
                  </p>
                )}
              </div>

              {selectedGroup && !isJoined && (
                <button
                  type="button"
                  onClick={() => void handleJoinGroup(selectedGroup.id)}
                  className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  그룹 참여하기
                </button>
              )}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {!selectedGroup ? (
                <EmptyState
                  icon={<MessageSquare className="h-8 w-8" />}
                  title="채팅할 그룹을 선택해 주세요"
                  description="왼쪽 목록에서 등반 그룹을 선택하거나 새 그룹을 생성할 수 있습니다."
                />
              ) : !auth.user ? (
                <EmptyState
                  icon={<MessageSquare className="h-8 w-8" />}
                  title="로그인이 필요합니다"
                  description="그룹 채팅 메시지는 그룹에 참여한 인증된 회원만 열람 및 전송할 수 있습니다."
                  action={
                    <button
                      type="button"
                      onClick={onOpenAuthModal}
                      className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      로그인하기
                    </button>
                  }
                />
              ) : !isJoined ? (
                <EmptyState
                  icon={<Users className="h-8 w-8" />}
                  title="그룹 참여 후 대화를 시작해 보세요"
                  description="상단의 '그룹 참여하기' 버튼을 누르면 실시간 채팅 내역을 확인할 수 있습니다."
                />
              ) : chat.loading ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  메시지를 불러오는 중입니다...
                </p>
              ) : chat.messages.length === 0 ? (
                <EmptyState
                  icon={<Hash className="h-8 w-8" />}
                  title="첫 메시지를 남겨보세요"
                  description="예: 이번 주말 #북한산인수봉 같이 가실 분 계신가요?"
                />
              ) : (
                chat.messages.map((msg) => {
                  const isMine = msg.sender_id === auth.user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <span className="mb-1 text-xs text-slate-500">
                        {msg.sender?.nickname ?? '클라이머'}
                      </span>
                      <div
                        className={`max-w-md rounded-2xl px-4 py-2.5 text-sm ${
                          isMine
                            ? 'bg-teal-700 text-white'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        <TagMessageText
                          content={msg.content}
                          spots={spots}
                          onSelectSpot={setActiveTagSpot}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="relative border-t border-slate-100 p-3">
              {autocompleteSpots.length > 0 && (
                <div className="mb-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <p className="px-2 py-1 text-[11px] font-semibold text-slate-400">
                    등반지 태그 자동완성
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {autocompleteSpots.map((spot) => (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => handleSelectAutocomplete(spot.name)}
                        className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100"
                      >
                        #{spot.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  disabled={!isJoined || sending}
                  placeholder={
                    isJoined
                      ? '메시지 입력 (#등반지명 으로 정보 태그)'
                      : '그룹 참여 후 메시지를 보낼 수 있습니다'
                  }
                  className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none disabled:bg-slate-50"
                />
                <button
                  type="submit"
                  disabled={!isJoined || sending || !messageInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>전송</span>
                </button>
              </form>
            </div>
          </div>

          {activeTagSpot && (
            <SpotSummaryCard spot={activeTagSpot} showMapLink />
          )}
        </section>
      </div>
    </div>
  );
}
