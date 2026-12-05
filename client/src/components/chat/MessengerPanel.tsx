import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useMessenger } from '../../contexts/MessengerContext';
import { useSpots } from '../../hooks/useSpots';
import { fetchGroups, fetchMyJoinedGroupIds } from '../../services/communityApi';
import { MessengerChatView } from './MessengerChatView';
import { MessengerCreateView } from './MessengerCreateView';
import { MessengerHomeView } from './MessengerHomeView';
import { MessengerJoinView } from './MessengerJoinView';
import { MessengerSettingsView } from './MessengerSettingsView';

export function MessengerPanel() {
  const { user } = useAuth();
  const { activeGroupId, setActiveGroupId, view, setView } = useMessenger();
  const { spots } = useSpots();

  const { data: groups = [], isLoading: loadingGroups } = useQuery({
    queryKey: ['groups'],
    queryFn: fetchGroups,
    enabled: Boolean(user),
  });

  const { data: joinedIds = [], isLoading: loadingJoined } = useQuery({
    queryKey: ['my-joined-groups', user?.id],
    queryFn: () => fetchMyJoinedGroupIds(user!.id),
    enabled: Boolean(user),
  });

  const joinedSet = useMemo(() => new Set(joinedIds), [joinedIds]);

  const joinedGroups = useMemo(() => {
    if (!user) return [];
    return groups.filter(
      (g) => g.createdBy === user.id || joinedSet.has(g.id),
    );
  }, [groups, joinedSet, user]);

  const selectedGroup = useMemo(
    () =>
      joinedGroups.find((g) => g.id === activeGroupId) ??
      groups.find((g) => g.id === activeGroupId) ??
      null,
    [joinedGroups, groups, activeGroupId],
  );

  const handleSelectRoom = (groupId: string) => {
    setActiveGroupId(groupId);
    setView('chat');
  };

  return (
    <aside className="rf-panel flex min-h-[420px] flex-col lg:sticky lg:top-[76px] lg:h-[calc(100vh-104px)]">
      <div className="rf-panel-header px-4 py-3 text-center text-sm font-semibold tracking-wide">
        등반 메신저
      </div>

      {view === 'home' && (
        <MessengerHomeView
          user={user}
          joinedGroups={joinedGroups}
          selectedGroup={selectedGroup}
          spots={spots}
          loading={loadingGroups || loadingJoined}
          onSelectRoom={handleSelectRoom}
          onChangeView={setView}
        />
      )}

      {view === 'chat' && (
        <MessengerChatView
          user={user}
          group={selectedGroup}
          spots={spots}
          onBack={() => setView('home')}
        />
      )}

      {view === 'create' && (
        <MessengerCreateView
          onBack={() => setView('home')}
          onCreated={(groupId) => handleSelectRoom(groupId)}
        />
      )}

      {view === 'join' && (
        <MessengerJoinView
          groups={groups}
          joinedGroupIds={joinedSet}
          onBack={() => setView('home')}
          onJoined={() => setView('home')}
        />
      )}

      {view === 'settings' && (
        <MessengerSettingsView
          user={user}
          group={selectedGroup}
          groups={groups}
          onBack={() => setView('home')}
          onSaved={() => setView('home')}
        />
      )}
    </aside>
  );
}
