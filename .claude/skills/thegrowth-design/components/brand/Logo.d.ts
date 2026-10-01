import * as React from 'react';
/**
 * Logo oficial The Growth (extraído das apresentações [TG]): "The Growth" + símbolo de barras crescentes.
 */
export interface LogoProps{
  /** full = wordmark + símbolo; icon = tile quadrado arredondado (avatar/cabeçalho de slide); symbol = só as barras. */
  variant?: 'full'|'icon'|'symbol';
  /** light = branco, para fundos escuros (padrão da marca); dark = preto, para fundos claros. */
  tone?: 'light'|'dark';
  /** Altura em px. Default 32. */
  height?: number;
  className?: string;
  style?: React.CSSProperties;
}
export declare function Logo(props: LogoProps): JSX.Element;