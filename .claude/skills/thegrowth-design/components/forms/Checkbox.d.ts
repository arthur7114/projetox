import * as React from 'react';
export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>,'type'>{
  /** Optional inline label to the right. */
  label?: React.ReactNode;
}
export declare function Checkbox(props: CheckboxProps): JSX.Element;