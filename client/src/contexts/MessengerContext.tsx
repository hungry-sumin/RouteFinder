import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';

export type MessengerView = 'home' | 'chat' | 'create' | 'join' | 'settings';

interface MessengerContextValue {
  activeGroupId: string | null;
  setActiveGroupId: (groupId: string | null) => void;
  view: MessengerView;
  setView: (view: MessengerView) => void;
}

const MessengerContext = createContext<MessengerContextValue | null>(null);

export function MessengerProvider({ children }: { children: ReactNode }) {
  const [activeGroupId, setActiveGroupIdState] = useState<string | null>(null);
  const [view, setView] = useState<MessengerView>('home');

  const setActiveGroupId = useCallback((groupId: string | null) => {
    setActiveGroupIdState(groupId);
    if (groupId) {
      setView('chat');
    } else {
      setView('home');
    }
  }, []);

  return (
    <MessengerContext.Provider
      value={{ activeGroupId, setActiveGroupId, view, setView }}
    >
      {children}
    </MessengerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMessenger(): MessengerContextValue {
  const ctx = useContext(MessengerContext);
  if (!ctx) {
    throw new Error('useMessenger must be used inside MessengerProvider');
  }
  return ctx;
}
