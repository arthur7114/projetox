import * as React from 'react';
/** Bordered surface with optional header, content and footer. */
export interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>,'title'>{
  /** default = shadcn card; glass = vidro translúcido (padrão das apresentações); highlight = ciano/azul p/ objetivo ou destaque; feature = gradiente violeta p/ case/hero; solid = oceano sólido (etapas numeradas). */
  variant?: 'default'|'glass'|'highlight'|'feature'|'solid';
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Top-right slot (button, badge). */
  action?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
}
export declare function Card(props: CardProps): JSX.Element;