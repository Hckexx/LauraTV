import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'home' | 'search' | 'compass' | 'users' | 'eye' | 'info' | 'bookmark' | 'user'
  | 'plus' | 'check' | 'play' | 'film' | 'tv' | 'chevron-right' | 'chevron-left' | 'close'
  | 'share' | 'bell' | 'refresh' | 'swap' | 'bolt' | 'list' | 'chat' | 'video';

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  /** Soft tint inside closed shapes (used for active tab state). */
  filled?: boolean;
  strokeWidth?: number;
};

/** Hand-drawn 24px line icon set. Stroke-based so it matches the app's thin typography. */
export function Icon({ name, size = 22, color = '#fff', filled = false, strokeWidth = 1.8 }: Props) {
  const fill = filled ? color : 'none';
  const fo = filled ? 0.2 : 0;
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  const soft = { ...common, fill, fillOpacity: fo };

  let body: React.ReactNode = null;
  switch (name) {
    case 'home':
      body = <Path {...soft} d="M3.5 10.6 12 3.5l8.5 7.1V19a1.5 1.5 0 0 1-1.5 1.5h-4v-5.8h-6v5.8H5A1.5 1.5 0 0 1 3.5 19z" />;
      break;
    case 'search':
      body = (<><Circle {...soft} cx={11} cy={11} r={6.8} /><Path {...common} d="m16.2 16.2 4.3 4.3" /></>);
      break;
    case 'compass':
      body = (<><Circle {...soft} cx={12} cy={12} r={9} /><Path {...common} d="m15.6 8.4-1.9 5.3-5.3 1.9 1.9-5.3z" /></>);
      break;
    case 'users':
      body = (<>
        <Circle {...soft} cx={9} cy={8} r={3.5} />
        <Path {...common} d="M2.8 20c.4-3.1 3-5.2 6.2-5.2s5.8 2.1 6.2 5.2" />
        <Path {...common} d="M15.6 4.8a3.4 3.4 0 0 1 0 6.4M18 14.9c1.9.7 3.2 2.4 3.4 5" />
      </>);
      break;
    case 'eye':
      body = (<>
        <Path {...soft} d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" />
        <Circle {...common} cx={12} cy={12} r={3} fill={filled ? color : 'none'} fillOpacity={filled ? 0.9 : 0} />
      </>);
      break;
    case 'bell':
      body = (<>
        <Path {...soft} d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z" />
        <Path {...common} d="M10 20.8a2.2 2.2 0 0 0 4 0" />
      </>);
      break;
    case 'refresh':
      body = (<>
        <Path {...common} d="M20 12a8 8 0 1 1-2.5-5.8" />
        <Path {...common} d="M20.2 4.2v4.4h-4.4" />
      </>);
      break;
    case 'info':
      body = (<><Circle {...soft} cx={12} cy={12} r={9} /><Path {...common} d="M12 11v5.2M12 7.8v.1" /></>);
      break;
    case 'bookmark':
      body = <Path {...soft} d="M6.5 3.5h11a1 1 0 0 1 1 1V21l-6.5-4.4L5.5 21V4.5a1 1 0 0 1 1-1z" />;
      break;
    case 'user':
      body = (<><Circle {...soft} cx={12} cy={8} r={4} /><Path {...common} d="M4.2 20.5c.5-3.7 3.7-6 7.8-6s7.3 2.3 7.8 6" /></>);
      break;
    case 'plus':
      body = <Path {...common} d="M12 5v14M5 12h14" />;
      break;
    case 'check':
      body = <Path {...common} d="m5 12.5 4.6 4.6L19 7.6" />;
      break;
    case 'play':
      body = <Path stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" fill={color} d="M7.5 4.8v14.4a.7.7 0 0 0 1.07.6l11-7.2a.7.7 0 0 0 0-1.2l-11-7.2a.7.7 0 0 0-1.07.6z" />;
      break;
    case 'film':
      body = (<>
        <Rect {...soft} x={3} y={4.5} width={18} height={15} rx={2.5} />
        <Path {...common} d="M7.5 4.5v15M16.5 4.5v15M3 9.5h4.5M3 14.5h4.5M16.5 9.5H21M16.5 14.5H21" />
      </>);
      break;
    case 'tv':
      body = (<><Rect {...soft} x={3} y={6.5} width={18} height={13} rx={2.5} /><Path {...common} d="m8.5 2.8 3.5 3.7 3.5-3.7" /></>);
      break;
    case 'share':
      body = <Path {...common} d="M12 15V3.5M7.5 7.5 12 3l4.5 4.5M5 12.5v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />;
      break;
    case 'chevron-right':
      body = <Path {...common} d="m9.5 5.5 6.5 6.5-6.5 6.5" />;
      break;
    case 'chevron-left':
      body = <Path {...common} d="M14.5 5.5 8 12l6.5 6.5" />;
      break;
    case 'close':
      body = <Path {...common} d="m6 6 12 12M18 6 6 18" />;
      break;
    case 'swap':
      body = <Path {...common} d="M4 8h13m0 0-3.5-3.5M17 8l-3.5 3.5M20 16H7m0 0 3.5-3.5M7 16l3.5 3.5" />;
      break;
    case 'bolt':
      body = <Path {...soft} d="M13.2 2.8 5 13.4h6l-.9 7.8 8.4-10.8h-6z" />;
      break;
    case 'list':
      body = <Path {...common} d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20M4 6.5h.01M4 12h.01M4 17.5h.01" />;
      break;
    case 'chat':
      body = <Path {...soft} d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z" />;
      break;
    case 'video':
      body = (<><Rect {...soft} x={3} y={6.5} width={12.5} height={11} rx={2.5} /><Path {...common} d="m15.5 10.5 5-2.7v8.4l-5-2.7" /></>);
      break;
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body}
    </Svg>
  );
}
