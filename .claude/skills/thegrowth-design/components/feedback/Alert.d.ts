import * as React from 'react';
export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>,'title'>{
  variant?: 'default'|'destructive';
  /** 16px icon element (e.g. lucide svg). */
  icon?: React.ReactNode;
  title?: React.ReactNode;
  children?: React.ReactNode;
}
export declare function Alert(props: AlertProps): JSX.Element;