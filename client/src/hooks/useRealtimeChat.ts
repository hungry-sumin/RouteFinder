import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../config/supabase';
import { fetchGroupMessages, sendGroupMessage } from '../services/communityApi';
import type { ChatMessage } from '../types';
import { extractErrorMessage } from '../utils/errorMessage';

interface RealtimeMessageRow {
  id: string;
  group_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  tagged_spot_ids: string[] | null;
  created_at: string;
}

export function useRealtimeChat(groupId: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRoomRef = useRef<string | null>(groupId);
  activeRoomRef.current = groupId;

  const loadMessages = useCallback(async () => {
    if (!groupId) {
      setMessages([]);
      setError(null);
      return;
    }

    const targetRoom = groupId;
    setMessages([]);
    setLoading(true);
    setError(null);

    try {
      const data = await fetchGroupMessages(targetRoom);
      if (activeRoomRef.current !== targetRoom) return;
      setMessages(data);
    } catch (err) {
      if (activeRoomRef.current !== targetRoom) return;
      setError(extractErrorMessage(err, '메시지를 불러오지 못했습니다.'));
    } finally {
      if (activeRoomRef.current === targetRoom) {
        setLoading(false);
      }
    }
  }, [groupId]);

  useEffect(() => {
    void loadMessages();
    if (!supabase || !groupId) return;

    const targetRoom = groupId;
    const client = supabase;
    const channel = client
      .channel(`group-chat-${targetRoom}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `group_id=eq.${targetRoom}`,
        },
        (payload) => {
          if (activeRoomRef.current !== targetRoom) return;
          const row = payload.new as RealtimeMessageRow;
          if (row.group_id !== targetRoom) return;

          const nextMsg: ChatMessage = {
            id: row.id,
            groupId: row.group_id,
            senderId: row.sender_id,
            senderName: row.sender_name || '클라이머',
            content: row.content,
            taggedSpotIds: row.tagged_spot_ids ?? [],
            createdAt: row.created_at,
          };
          setMessages((prev) =>
            prev.some((m) => m.id === nextMsg.id) ? prev : [...prev, nextMsg],
          );
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [groupId, loadMessages]);

  const sendMessage = useCallback(
    async (content: string, taggedSpotIds: string[]) => {
      if (!groupId) {
        return { error: '선택된 그룹이 없습니다.' };
      }
      try {
        const sent = await sendGroupMessage(groupId, content, taggedSpotIds);
        setMessages((prev) =>
          prev.some((m) => m.id === sent.id) ? prev : [...prev, sent],
        );
        return { error: null };
      } catch (err) {
        return {
          error: extractErrorMessage(err, '메시지 전송에 실패했습니다.'),
        };
      }
    },
    [groupId],
  );

  return { messages, loading, error, sendMessage, refetch: loadMessages };
}
