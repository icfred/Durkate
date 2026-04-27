import { useExtend } from '@pixi/react';
import { Container, Graphics, Text } from 'pixi.js';
import { GameScreen } from './screens/GameScreen';

export function App() {
  useExtend({ Container, Graphics, Text });
  return <GameScreen />;
}
