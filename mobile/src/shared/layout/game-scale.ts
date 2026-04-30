import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export const GAME_DESIGN_WIDTH = 844;
export const GAME_DESIGN_HEIGHT = 390;

export type GameScale = ReturnType<typeof createGameScale>;

export function createGameScale(width: number, height: number) {
  const safeWidth = Math.max(width, 1);
  const safeHeight = Math.max(height, 1);
  const widthRatio = safeWidth / GAME_DESIGN_WIDTH;
  const heightRatio = safeHeight / GAME_DESIGN_HEIGHT;
  const baseScale = Math.min(widthRatio, heightRatio);

  return {
    baseScale,
    height: safeHeight,
    isLandscape: safeWidth > safeHeight,
    s: (value: number) => Math.round(value * baseScale),
    sx: (value: number) => Math.round(value * widthRatio),
    sy: (value: number) => Math.round(value * heightRatio),
    fs: (value: number) => Math.max(7, Math.round(value * baseScale)),
    width: safeWidth,
  };
}

export function useGameScale() {
  const { height, width } = useWindowDimensions();

  return useMemo(() => createGameScale(width, height), [height, width]);
}
