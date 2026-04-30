import { useWindowDimensions } from 'react-native';

export type ViewportLayout = {
  horizontalPadding: number;
  isLandscape: boolean;
  maxContentWidth: number;
  prefersTwoColumn: boolean;
  verticalPadding: number;
};

export function getViewportLayout(width: number, height: number): ViewportLayout {
  const isLandscape = width > height;
  const prefersTwoColumn = isLandscape && width >= 700;

  return {
    horizontalPadding: isLandscape ? 28 : 22,
    isLandscape,
    maxContentWidth: prefersTwoColumn ? 1120 : 560,
    prefersTwoColumn,
    verticalPadding: isLandscape ? 14 : 34,
  };
}

export function useViewportLayout(): ViewportLayout {
  const { height, width } = useWindowDimensions();
  return getViewportLayout(width, height);
}
