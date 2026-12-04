import { useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Hash, MessageSquare, Plus, Send, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import { TagMessageText } from '../components/chat/TagMessageText';
import { EmptyState } from '../components/common/EmptyState';
import { SpotSummaryCard } from '../components/map/SpotSummaryCard';
import { useAuth } from '../contexts/AuthContext';
import { useRealtimeChat } from '../hooks/useRealtimeChat';
import { useSpots } from '../hooks/useSpots';
import { createGroup, fetchGroups, joinGroup } from '../services/communityApi';
import type { ClimbingSpot } from '../types';
import { extractErrorMessage } from '../utils/errorMessage';
import {
  findTagAutocompleteCandidates,
  matchSpotsByHashtags,
} from '../utils/tagParser';

export function GroupChatPage() {
  const { user } = useAuth();
  const { spots } = useSpots();
  const queryClient = useQueryClient();

  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newSpotId, setNewSpotId] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);

  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [activeTagSpot, setActiveTagSpot] = useState<ClimbingSpot | null>(null);

  const { data: groups = [], isLoading: groupsLoading } = useQuery({
    queryKey: ['groups'],
    queryFn: fetchGroups,
    enabled: Boolean(user),
  });

  const activeGroupId = selectedGroupId ?? groups[0]?.id ?? null;
  const chat = useRealtimeChat(activeGroupId);

  const autocompleteSpots = useMemo(
    () => findTagAutocompleteCandidates(messageInput, spots),
    [messageInput, spots],
  );

  const handleSelectAutocomplete = (spotName: string) => {
    setMessageInput((prev) =>
      prev.replace(/(^|\s)#([가-힣a-zA-Z0-9_-]*)$/, `$1#${spotName} `),
    );
  };

  const handleCreateGroup = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreatingGroup(true);
    try {
      const created = await createGroup({
        title: newTitle.trim(),
        spotId: newSpotId || null,
      });
      setNewTitle('');
      setNewSpotId('');
      setSelectedGroupId(created.id);
      await queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast.success('새 등반 그룹이 생성되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleJoinGroup = async (groupId: string) => {
    try {
      await joinGroup(groupId);
      await chat.refetch();
      toast.success('그룹에 참여했습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const matchedSpots = matchSpotsByHashtags(messageInput, spots);
    setSending(true);
    const { error } = await chat.sendMessage(
      messageInput,
      matchedSpots.map((s) => s.id),
    );
    setSending(false);
    if (error) {
      toast.error(error);
      return;
    }
    setMessageInput('');
    if (matchedSpots.length > 0) {
      setActiveTagSpot(matchedSpots[0]);
    }
  };

  const selectedGroup = groups.find((g) => g.id === activeGroupId) ?? null;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-slate-900 p-6 text-white shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          실시간 그룹 메신저 & #등반지 태그
        </p>
        <h1 className="mt-1 text-2xl font-bold">동호인 모집 및 실시간 채팅</h1>
        <p className="mt-1 text-sm text-slate-300">
          채팅창에서 <code>#등반지명</code>을 입력해 등반지 요약 카드를 즉시 호출해 보세요.
        </p>
      </section>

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
              placeholder="예: 토요일 연남 볼더링 크루"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              required
            />
            <select
              value={newSpotId}
              onChange={(e) => setNewSpotId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
              aria-label="등반지 선택"
            >
              <option value="">목적지 등반지 (선택사항)</option>
              {spots.map((spot) => (
                <option key={spot.id} value={spot.id}>
                  {spot.name} ({spot.region})
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={creatingGroup}
              className="w-full rounded-lg bg-teal-700 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {creatingGroup ? '생성 중...' : '그룹 생성'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-teal-700" />
              <span>등반 그룹 목록</span>
            </h2>
            {groupsLoading ? (
              <p className="py-6 text-center text-sm text-slate-500">
                그룹을 불러오는 중입니다...
              </p>
            ) : groups.length === 0 ? (
              <EmptyState
                icon={<Users className="h-7 w-7" />}
                title="생성된 그룹이 없습니다"
                description="첫 번째 등반 그룹을 만들어 보세요."
              />
            ) : (
              <ul className="space-y-2">
                {groups.map((group) => (
                  <li key={group.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedGroupId(group.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        activeGroupId === group.id
                          ? 'border-teal-600 bg-teal-50/70'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-semibold text-slate-900">
                        {group.title}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        난이도: {group.difficultyLevel}
                      </p>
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
              <h2 className="text-base font-bold text-slate-900">
                {selectedGroup ? selectedGroup.title : '그룹을 선택해 주세요'}
              </h2>
              {selectedGroup && (
                <button
                  type="button"
                  onClick={() => void handleJoinGroup(selectedGroup.id)}
                  className="rounded-lg border border-teal-700 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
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
                  description="왼쪽 목록에서 그룹을 선택하거나 새로 생성할 수 있습니다."
                />
              ) : chat.error ? (
                <EmptyState
                  icon={<Users className="h-8 w-8" />}
                  title="그룹 참여가 필요합니다"
                  description={chat.error}
                  action={
                    <button
                      type="button"
                      onClick={() => void handleJoinGroup(selectedGroup.id)}
                      className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      그룹 참여하기
                    </button>
                  }
                />
              ) : chat.loading ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  메시지를 불러오는 중입니다...
                </p>
              ) : chat.messages.length === 0 ? (
                <EmptyState
                  icon={<Hash className="h-8 w-8" />}
                  title="첫 메시지를 작성해 보세요"
                  description="예: 이번 주말 #북한산인수봉 같이 가실 분 계신가요?"
                />
              ) : (
                chat.messages.map((msg) => {
                  const isMine = msg.senderId === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <span className="mb-1 text-xs text-slate-500">
                        {msg.senderName}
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

            <div className="border-t border-slate-100 p-3">
              {autocompleteSpots.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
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
              )}

              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  disabled={!selectedGroup || sending}
                  placeholder="메시지 입력 (#등반지명 으로 태그 호출)"
                  className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!selectedGroup || sending || !messageInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>전송</span>
                </button>
              </form>
            </div>
          </div>

          {activeTagSpot && (
            <SpotSummaryCard spot={activeTagSpot} showDetailLink showMapLink />
          )}
        </section>
      </div>
    </div>
  );
}
