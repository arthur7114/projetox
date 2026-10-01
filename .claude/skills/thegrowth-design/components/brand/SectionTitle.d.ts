import * as React from 'react';
/**
 * Padrão de título da marca: EYEBROW ciano em caixa alta → título Poppins regular com trecho-chave em semibold branco → lead opcional.
 * @startingPoint section="Brand" subtitle="Eyebrow + título com ênfase" viewport="700x260"
 */
export interface SectionTitleProps{
  /** Rótulo curto em caixa alta, ex. "CONTEXTO ATUAL". */
  eyebrow?: string;
  /** Parte regular do título. */
  title?: React.ReactNode;
  /** Trecho em destaque (semibold, --emphasis). */
  emphasis?: React.ReactNode;
  /** Texto regular após a ênfase. */
  after?: React.ReactNode;
  lead?: React.ReactNode;
  /** Font-size do título em px. Default 48. */
  size?: number;
  align?: 'left'|'center';
  as?: 'h1'|'h2'|'h3';
  className?: string;
  style?: React.CSSProperties;
}
export declare function SectionTitle(props: SectionTitleProps): JSX.Element;