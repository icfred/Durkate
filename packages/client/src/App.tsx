import { useState } from 'react';
import { useExtend } from '@pixi/react';
import { Container, Graphics, Text } from 'pixi.js';
import type { PlayerId } from '@durak/shared';
import { AuthProvider } from './auth/AuthProvider';
import { AuthScreen } from './screens/AuthScreen';
import { MenuScreen } from './screens/MenuScreen';
import { PracticeScreen } from './screens/PracticeScreen';
import { NetworkedGameScreen } from './screens/NetworkedGameScreen';

type Route =
  | { readonly type: 'menu' }
  | { readonly type: 'auth' }
  | { readonly type: 'practice' }
  | { readonly type: 'networked'; readonly matchId: string; readonly localPlayerId: PlayerId };

function Routed() {
  const [route, setRoute] = useState<Route>({ type: 'menu' });
  const goMenu = () => {
    setRoute({ type: 'menu' });
  };

  switch (route.type) {
    case 'menu':
      return (
        <MenuScreen
          onPractice={() => {
            setRoute({ type: 'practice' });
          }}
          onHost={(code) => {
            setRoute({ type: 'networked', matchId: code, localPlayerId: 'p1' });
          }}
          onJoin={(code) => {
            setRoute({ type: 'networked', matchId: code, localPlayerId: 'p2' });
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
      return (
        <NetworkedGameScreen
          matchId={route.matchId}
          localPlayerId={route.localPlayerId}
          onExit={goMenu}
        />
      );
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
