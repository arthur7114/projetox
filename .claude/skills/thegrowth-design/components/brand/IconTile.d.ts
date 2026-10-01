import * as React from 'react';
export interface IconTileProps{
  /** violet = gradiente violeta→magenta (padrão das apresentações); ocean; cyan; glass. */
  tone?: 'violet'|'ocean'|'cyan'|'glass';
  /** Lado em px. Default 36. */
  size?: number;
  /** Ícone branco (Lucide). */
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}
export declare function IconTile(props: IconTileProps): JSX.Element;