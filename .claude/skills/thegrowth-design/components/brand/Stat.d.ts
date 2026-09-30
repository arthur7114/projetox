import * as React from 'react';
export interface StatProps{
  /** Número já formatado: "+55%", "8×", "R$ 48,2 mil". */
  value: React.ReactNode;
  label?: React.ReactNode;
  /** blue = --number (padrão); light = branco (sobre feature); cyan. */
  tone?: 'blue'|'light'|'cyan';
  /** Font-size do valor em px. */
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}
export declare function Stat(props: StatProps): JSX.Element;
export interface StepProps{
  /** "01", "02"… */
  number?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}
export declare function Step(props: StepProps): JSX.Element;