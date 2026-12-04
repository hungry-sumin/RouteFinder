import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { ChatMessageWithSender, MessageRow } from '../types';

export function useRealtimeChat(groupId: string | null) {
  const [messages, setMessages] = useState<ChatMessageWithSender[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMessages = useCallback(async () => {
    if (!supabase || !groupId) {
      setMessages([]);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('messages')
      .select('*, sender:profiles(id, nickname, avatar_url)')
      .eq('group_id', groupId)
      .order('created_at', { ascending: true })
      .limit(100);

    if (queryError) {
      setError('채팅 메시지를 불러오지 못했습니다. 그룹 멤버 권한을 확인해 주세요.');
      setLoading(false);
      return;
    }

    setMessages((data as ChatMessageWithSender[] | null) ?? []);
    setLoading(false);
  }, [groupId]);

  useEffect(() => {
    void fetchMessages();

    if (!supabase || !groupId) return;

    const client = supabase;
    const channel = client
      .channel(`group-chat-${groupId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `group_id=eq.${groupId}`,
        },
        async (payload) => {
          const inserted = payload.new as MessageRow;
          const { data: senderProfile } = await client
            .from('profiles')
            .select('id, nickname, avatar_url')
            .eq('id', inserted.sender_id)
            .maybeSingle();

          setMessages((prev) => {
            if (prev.some((m) => m.id === inserted.id)) return prev;
            return [
              ...prev,
              {
                ...inserted,
                sender: senderProfile ?? null,
              },
            ];
          });
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [fetchMessages, groupId]);

  const sendMessage = useCallback(
    async (senderId: string, content: string, taggedSpotIds: string[]) => {
      if (!supabase || !groupId) {
        return { error: 'Supabase가 설정되지 않았거나 선택된 그룹이 없습니다.' };
      }

      const trimmed = content.trim();
      if (!trimmed) {
        return { error: '메시지 내용을 입력해 주세요.' };
      }

      const { error: insertError } = await supabase.from('messages').insert({
        group_id: groupId,
        sender_id: senderId,
        content: trimmed,
        tagged_spot_ids: taggedSpotIds,
      });

      return { error: insertError ? insertError.message : null };
    },
    [groupId],
  );

  return {
    messages,
    loading,
    error,
    sendMessage,
    refetch: fetchMessages,
  };
}
