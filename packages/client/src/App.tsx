import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useExtend } from '@pixi/react';
import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { AuthProvider } from './auth/AuthProvider';
import { useGlobalMuteShortcut } from './audio/useGlobalMuteShortcut';
import { useAuth } from './auth/useAuth';
import { AuthFlow } from './screens/AuthFlow';
import { MenuScreen, type HubKey } from './screens/MenuScreen';
import { OfflineMenu } from './screens/OfflineMenu';
import { OnlineMenu } from './screens/OnlineMenu';
import { CosmeticsMenu } from './screens/CosmeticsMenu';
import { SettingsMenu } from './screens/SettingsMenu';
import { PracticeScreen } from './screens/PracticeScreen';
import { NetworkedGameScreen } from './screens/NetworkedGameScreen';
import { CatalogueScreen } from './screens/CatalogueScreen';
import { LootboxScreen } from './screens/LootboxScreen';
import { EarningsProvider, useEarnings } from './ui/EarningsToast';
import { DevPanelProvider } from './ui/DevPanel';
import { postDailyTopup } from './economy/api';

type Route =
  | { readonly type: 'menu' }
  | { readonly type: 'offline' }
  | { readonly type: 'online' }
  | { readonly type: 'cosmetics' }
  | { readonly type: 'settings' }
  | { readonly type: 'practice' }
  | { readonly type: 'networked'; readonly matchId: string }
  | { readonly type: 'catalogue' }
  | { readonly type: 'lootbox' };

function Routed() {
  const auth = useAuth();
  const earnings = useEarnings();
  const [route, setRoute] = useState<Route>({ type: 'menu' });
  const [hubFocus, setHubFocus] = useState<HubKey>('quickplay');
  const dailyClaimedFor = useRef<string | null>(null);
  const goMenu = () => {
    setRoute({ type: 'menu' });
  };
  const enter = (key: HubKey, next: Route) => {
    setHubFocus(key);
    setRoute(next);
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
          initialFocus={hubFocus}
          onQuickplay={() => {
            enter('quickplay', { type: 'practice' });
          }}
          onOffline={() => {
            enter('offline', { type: 'offline' });
          }}
          onOnline={() => {
            enter('online', { type: 'online' });
          }}
          onCosmetics={() => {
            enter('cosmetics', { type: 'cosmetics' });
          }}
          onSettings={() => {
            enter('settings', { type: 'settings' });
          }}
        />
      );
    case 'offline':
      return (
        <OfflineMenu
          onPractice={() => {
            setRoute({ type: 'practice' });
          }}
          onBack={goMenu}
        />
      );
    case 'online':
      return (
        <OnlineMenu
          onHost={(code) => {
            setRoute({ type: 'networked', matchId: code });
          }}
          onJoin={(code) => {
            setRoute({ type: 'networked', matchId: code });
          }}
          onBack={goMenu}
        />
      );
    case 'cosmetics':
      return (
        <CosmeticsMenu
          onWardrobe={() => {
            setRoute({ type: 'catalogue' });
          }}
          onLootbox={() => {
            setRoute({ type: 'lootbox' });
          }}
          onBack={goMenu}
        />
      );
    case 'settings':
      return <SettingsMenu onBack={goMenu} />;
    case 'practice':
      return <PracticeScreen onExit={goMenu} />;
    case 'networked':
      return <NetworkedGameScreen matchId={route.matchId} onExit={goMenu} />;
    case 'catalogue':
      return <CatalogueScreen onExit={() => { setRoute({ type: 'cosmetics' }); }} />;
    case 'lootbox':
      return <LootboxScreen onExit={() => { setRoute({ type: 'cosmetics' }); }} />;
  }
}

function LoadingScreen() {
  return (
    <div style={loadingStyle}>
      <div style={loadingBrandStyle}>DURAK</div>
      <div style={loadingHintStyle}>processing credentials…</div>
    </div>
  );
}

const loadingStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'var(--bureau-100)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'var(--font-typewriter)',
  gap: 12,
};

const loadingBrandStyle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 36,
  letterSpacing: 'var(--ls-stamp)',
  textTransform: 'uppercase',
  color: 'var(--stamp-red)',
};

const loadingHintStyle: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: 'var(--ls-mono)',
  textTransform: 'uppercase',
  color: 'var(--fg3)',
};

export function App() {
  useExtend({ Container, Graphics, Sprite, Text });
  useGlobalMuteShortcut();
  return (
    <AuthProvider>
      <EarningsProvider>
        <DevPanelProvider>
          <Routed />
        </DevPanelProvider>
      </EarningsProvider>
    </AuthProvider>
  );
}
