import * as React from 'react';
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>{
  /** Visual style. Default: "default" (primary blue). */
  variant?: 'default'|'secondary'|'outline'|'ghost'|'destructive'|'link';
  /** Height/padding. icon* = square. */
  size?: 'sm'|'default'|'lg'|'icon'|'icon-sm'|'icon-lg';
  /** Renders an <a> instead of <button>. */
  href?: string;
  children?: React.ReactNode;
}
export declare function Button(props: ButtonProps): JSX.Element;