import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from 'react';

interface ChatContextValue {
  selectedGroupId: string | null;
  setSelectedGroupId: (groupId: string | null) => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  return (
    <ChatContext.Provider value={{ selectedGroupId, setSelectedGroupId }}>
      {children}
    </ChatContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useChatContext(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChatContext must be used inside ChatProvider');
  }
  return ctx;
}
