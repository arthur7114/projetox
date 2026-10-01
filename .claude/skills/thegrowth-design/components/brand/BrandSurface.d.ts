import * as React from 'react';
/**
 * Fundo de marca: oceano escuro com brilho difuso, vidro canelado e grão (moodboard).
 * @startingPoint section="Brand" subtitle="Fundo oceano com brilho, canelado e grão" viewport="700x300"
 */
export interface BrandSurfaceProps{
  /** Brilho difuso: ocean (azul/ciano), aurora (violeta/lilás/rosa), mist (azul sobre névoa clara), none. */
  glow?: 'ocean'|'aurora'|'mist'|'none';
  /** Faixas verticais de vidro canelado sobre o brilho. */
  ribbed?: boolean;
  /** Grão fino. Default true. */
  noise?: boolean;
  /** light aplica tema claro (use com glow="mist"). */
  theme?: 'dark'|'light';
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}
export declare function BrandSurface(props: BrandSurfaceProps): JSX.Element;