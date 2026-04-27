import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useExtend } from '@pixi/react';
import { Container, Graphics, Text } from 'pixi.js';
import { AuthProvider } from './auth/AuthProvider';
import { useAuth } from './auth/useAuth';
import { AuthFlow } from './screens/AuthFlow';
import { MenuScreen } from './screens/MenuScreen';
import { PracticeScreen } from './screens/PracticeScreen';
import { NetworkedGameScreen } from './screens/NetworkedGameScreen';
import { EarningsProvider, useEarnings } from './ui/EarningsToast';
import { postDailyTopup } from './economy/api';

type Route =
  | { readonly type: 'menu' }
  | { readonly type: 'practice' }
  | { readonly type: 'networked'; readonly matchId: string };

function Routed() {
  const auth = useAuth();
  const earnings = useEarnings();
  const [route, setRoute] = useState<Route>({ type: 'menu' });
  const dailyClaimedFor = useRef<string | null>(null);
  const goMenu = () => {
    setRoute({ type: 'menu' });
  };

  useEffect(() => {
    if (auth.status !== 'authenticated' || !auth.user) return;
    if (dailyClaimedFor.current === auth.user.uid) return;
    dailyClaimedFor.current = auth.user.uid;
    postDailyTopup()
      .then((res) => {
        if (res.claimed && res.awarded) {
          earnings.push(res.awarded.coins, 0);
        }
      })
      .catch((e: unknown) => {
        console.warn('daily topup failed', e);
      });
  }, [auth.status, auth.user, earnings]);

  if (auth.status === 'loading') {
    return <LoadingScreen />;
  }

  if (auth.status === 'anonymous') {
    return <AuthFlow />;
  }

  switch (route.type) {
    case 'menu':
      return (
        <MenuScreen
          onPractice={() => {
            setRoute({ type: 'practice' });
          }}
          onHost={(code) => {
            setRoute({ type: 'networked', matchId: code });
          }}
          onJoin={(code) => {
            setRoute({ type: 'networked', matchId: code });
          }}
        />
      );
    case 'practice':
      return <PracticeScreen onExit={goMenu} />;
    case 'networked':
      return <NetworkedGameScreen matchId={route.matchId} onExit={goMenu} />;
  }
}

function LoadingScreen() {
  return (
    <div style={loadingStyle}>
      <div style={{ color: '#888', fontSize: 14 }}>loading…</div>
    </div>
  );
}

const loadingStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: '#0e0e14',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'system-ui, sans-serif',
};

export function App() {
  useExtend({ Container, Graphics, Text });
  return (
    <AuthProvider>
      <EarningsProvider>
        <Routed />
      </EarningsProvider>
    </AuthProvider>
  );
}
