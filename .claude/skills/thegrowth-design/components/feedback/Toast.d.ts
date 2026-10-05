import * as React from 'react';
export interface ToastProps extends Omit<React.HTMLAttributes<HTMLDivElement>,'title'>{
  variant?: 'default'|'destructive';
  icon?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Trailing button (e.g. Desfazer). */
  action?: React.ReactNode;
}
export declare function Toast(props: ToastProps): JSX.Element;