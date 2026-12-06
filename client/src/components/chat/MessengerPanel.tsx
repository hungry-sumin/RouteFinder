import { useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useMessenger } from '../../contexts/MessengerContext';
import { useCrewMetaMap } from '../../hooks/useCrewMetaMap';
import { useSpots } from '../../hooks/useSpots';
import {
  fetchGroups,
  fetchMyJoinedGroupIds,
  joinGroup,
} from '../../services/communityApi';
import { saveUserProfileExtras } from '../../services/userProfileService';
import {
  isGroupOfficiallyVerified,
  isOrganizationGroup,
} from '../../utils/crewMetaStorage';
import { MessengerChatView } from './MessengerChatView';
import { MessengerCreateView } from './MessengerCreateView';
import { MessengerHomeView } from './MessengerHomeView';
import { MessengerJoinView } from './MessengerJoinView';
import { MessengerSettingsView } from './MessengerSettingsView';

export function MessengerPanel() {
  const { user } = useAuth();
  const { activeGroupId, setActiveGroupId, view, setView } = useMessenger();
  const { spots } = useSpots();
  const metaMap = useCrewMetaMap();
  const queryClient = useQueryClient();
  const syncedApprovedRef = useRef<Set<string>>(new Set());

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

  const serverJoinedSet = useMemo(() => new Set(joinedIds), [joinedIds]);

  const joinedSet = useMemo(() => {
    const next = new Set(joinedIds);
    if (user) {
      for (const group of groups) {
        if (group.createdBy === user.id) {
          next.add(group.id);
          continue;
        }
        if (metaMap[group.id]?.approvedUserIds?.includes(user.id)) {
          next.add(group.id);
        }
      }
    }
    return next;
  }, [groups, joinedIds, metaMap, user]);

  useEffect(() => {
    if (!user || loadingJoined) return;
    const toSync = groups.filter(
      (g) =>
        g.createdBy !== user.id &&
        !serverJoinedSet.has(g.id) &&
        Boolean(metaMap[g.id]?.approvedUserIds?.includes(user.id)) &&
        !syncedApprovedRef.current.has(`${user.id}:${g.id}`),
    );
    if (toSync.length === 0) return;

    void Promise.all(
      toSync.map(async (group) => {
        const key = `${user.id}:${group.id}`;
        syncedApprovedRef.current.add(key);
        try {
          await joinGroup(group.id);
        } catch {
          // Keep client-approved fallback if group capacity or network fails
        }
      }),
    ).then(() => {
      void queryClient.invalidateQueries({
        queryKey: ['my-joined-groups', user.id],
      });
      void queryClient.invalidateQueries({ queryKey: ['groups'] });
    });
  }, [groups, loadingJoined, metaMap, queryClient, serverJoinedSet, user]);

  const joinedGroups = useMemo(() => {
    if (!user) return [];
    return groups.filter(
      (g) => g.createdBy === user.id || joinedSet.has(g.id),
    );
  }, [groups, joinedSet, user]);

  useEffect(() => {
    if (!user || loadingGroups || loadingJoined) return;
    const orgBadges = joinedGroups
      .filter((group) => isOrganizationGroup(group, metaMap))
      .map((org) => ({
        id: org.id,
        name: metaMap[org.id]?.titleOverride ?? org.title,
        isVerified: isGroupOfficiallyVerified(org.id, metaMap),
      }));

    saveUserProfileExtras(user.id, {
      name: user.name,
      avatar: user.avatar,
      organizations: orgBadges,
      affiliationLabel: orgBadges[0] ? `<${orgBadges[0].name}>` : undefined,
    });
  }, [joinedGroups, loadingGroups, loadingJoined, metaMap, user]);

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
