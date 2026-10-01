import * as React from 'react';
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>{
  /** Red border + destructive ring. */
  invalid?: boolean;
}
export declare function Input(props: InputProps): JSX.Element;