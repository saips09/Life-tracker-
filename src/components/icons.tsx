import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'today' | 'meals' | 'workouts' | 'profile' | 'plus' | 'close' | 'check' | 'search' | 'timer'
  | 'trash' | 'copy' | 'edit' | 'back' | 'chevron' | 'breakfast' | 'lunch' | 'dinner' | 'snack'
  | 'flame' | 'system' | 'sun' | 'moon' | 'scale' | 'key' | 'sparkle' | 'bolt';

/** Line icons on a 24 grid, 1.8pt strokes, drawn with react-native-svg. */
export function Icon({ name, color, size = 24 }: { name: IconName; color: string; size?: number }) {
  const p = { stroke: color, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'today' && (<><Circle cx={12} cy={12} r={8.5} {...p} /><Path d="M12 3.5 A8.5 8.5 0 0 1 20.5 12 L12 12 Z" fill={color} stroke="none" /></>)}
      {name === 'meals' && (<><Path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2" {...p} /><Path d="M9 3v6" {...p} /><Path d="M17 21V3c-2 1.5-3 4-3 7v3h3" {...p} /></>)}
      {name === 'workouts' && (<><Rect x={2.5} y={8.5} width={3} height={7} rx={1} {...p} /><Rect x={18.5} y={8.5} width={3} height={7} rx={1} {...p} /><Rect x={5.5} y={6.5} width={3} height={11} rx={1} {...p} /><Rect x={15.5} y={6.5} width={3} height={11} rx={1} {...p} /><Path d="M8.5 12h7" {...p} /></>)}
      {name === 'profile' && (<><Circle cx={12} cy={8.5} r={4} {...p} /><Path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" {...p} /></>)}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...p} strokeWidth={2.4} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" {...p} strokeWidth={2.2} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} strokeWidth={2.4} />}
      {name === 'search' && (<><Circle cx={11} cy={11} r={6.5} {...p} /><Path d="M16 16l4.5 4.5" {...p} /></>)}
      {name === 'timer' && (<><Circle cx={12} cy={13} r={7.5} {...p} /><Path d="M12 9v4l2.5 2M10 2.5h4" {...p} /></>)}
      {name === 'trash' && (<><Path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5" {...p} /><Path d="M10 10.5v6M14 10.5v6" {...p} /></>)}
      {name === 'copy' && (<><Rect x={8} y={8} width={12} height={12} rx={2.5} {...p} /><Path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" {...p} /></>)}
      {name === 'edit' && <Path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" {...p} />}
      {name === 'back' && <Path d="M15 5l-7 7 7 7" {...p} strokeWidth={2.2} />}
      {name === 'chevron' && <Path d="M9 5l7 7-7 7" {...p} strokeWidth={2.2} />}
      {name === 'breakfast' && (<><Path d="M3 18h18M7 18a5 5 0 0 1 10 0" {...p} /><Path d="M12 4v3M5 8.5l2 2M19 8.5l-2 2" {...p} /></>)}
      {name === 'lunch' && (<><Circle cx={12} cy={12} r={4} {...p} /><Path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" {...p} /></>)}
      {(name === 'dinner' || name === 'moon') && <Path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" {...p} />}
      {name === 'snack' && (<><Path d="M12 8c-1.5-1.5-5.5-1.8-6.5 2-1 3.8 1.5 9.5 4 9.5 1 0 1.5-.5 2.5-.5s1.5.5 2.5.5c2.5 0 5-5.7 4-9.5-1-3.8-5-3.5-6.5-2z" {...p} /><Path d="M12 8c0-2 1-3.5 3-4" {...p} /></>)}
      {name === 'flame' && <Path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.8-3-6.3-4.5-10.3-2.2 1.6-3 3.9-3 5.7-1-.5-1.8-1.5-2.1-2.6C7.3 9.2 5.5 11.6 5.5 14.8 5.5 18.4 8.1 21 12 21z" {...p} />}
      {name === 'system' && (<><Rect x={3.5} y={4.5} width={17} height={12} rx={2} {...p} /><Path d="M8.5 20h7M12 16.5V20" {...p} /></>)}
      {name === 'sun' && (<><Circle cx={12} cy={12} r={4} {...p} /><Path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" {...p} /></>)}
      {name === 'scale' && (<><Rect x={3.5} y={3.5} width={17} height={17} rx={4} {...p} /><Path d="M8 9.5a5.5 5.5 0 0 1 8 0l-2.5 2.5h-3z" {...p} /></>)}
      {name === 'key' && (<><Circle cx={8} cy={15} r={4} {...p} /><Path d="M11 12l8.5-8.5M16.5 6.5l2 2M14.5 8.5l1.5 1.5" {...p} /></>)}
      {name === 'sparkle' && <Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" {...p} />}
      {name === 'bolt' && <Path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" {...p} />}
    </Svg>
  );
}
