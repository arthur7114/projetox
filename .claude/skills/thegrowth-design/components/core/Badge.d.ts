import * as React from 'react';
export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>{
  variant?: 'default'|'secondary'|'outline'|'destructive';
  children?: React.ReactNode;
}
export declare function Badge(props: BadgeProps): JSX.Element;