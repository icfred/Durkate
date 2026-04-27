import { useEffect, useState } from 'react';
import { useExtend } from '@pixi/react';
import { Container, Graphics, Text } from 'pixi.js';
import { AuthProvider } from './auth/AuthProvider';
import { useAuth } from './auth/useAuth';
import { AuthScreen } from './screens/AuthScreen';
import { MenuScreen } from './screens/MenuScreen';
import { PracticeScreen } from './screens/PracticeScreen';
import { NetworkedGameScreen } from './screens/NetworkedGameScreen';

type Route =
  | { readonly type: 'menu' }
  | { readonly type: 'auth' }
  | { readonly type: 'practice' }
  | { readonly type: 'networked'; readonly matchId: string };

function Routed() {
  const auth = useAuth();
  const [route, setRoute] = useState<Route>({ type: 'menu' });
  const goMenu = () => {
    setRoute({ type: 'menu' });
  };

  // Auto-redirect from auth screen once signed in.
  useEffect(() => {
    if (route.type === 'auth' && auth.status === 'authenticated') {
      setRoute({ type: 'menu' });
    }
  }, [auth.status, route.type]);

  // Block networked routes for anonymous users.
  useEffect(() => {
    if (route.type === 'networked' && auth.status === 'anonymous') {
      setRoute({ type: 'auth' });
    }
  }, [auth.status, route.type]);

  switch (route.type) {
    case 'menu':
      return (
        <MenuScreen
          onPractice={() => {
            setRoute({ type: 'practice' });
          }}
          onHost={(code) => {
            if (auth.status !== 'authenticated') {
              setRoute({ type: 'auth' });
              return;
            }
            setRoute({ type: 'networked', matchId: code });
          }}
          onJoin={(code) => {
            if (auth.status !== 'authenticated') {
              setRoute({ type: 'auth' });
              return;
            }
            setRoute({ type: 'networked', matchId: code });
          }}
          onSignIn={() => {
            setRoute({ type: 'auth' });
          }}
        />
      );
    case 'auth':
      return <AuthScreen onCancel={goMenu} />;
    case 'practice':
      return <PracticeScreen onExit={goMenu} />;
    case 'networked':
      return <NetworkedGameScreen matchId={route.matchId} onExit={goMenu} />;
  }
}

export function App() {
  useExtend({ Container, Graphics, Text });
  return (
    <AuthProvider>
      <Routed />
    </AuthProvider>
  );
}
