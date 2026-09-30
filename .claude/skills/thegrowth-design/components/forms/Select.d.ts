import * as React from 'react';
export interface SelectOption{ value: string; label: string; }
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement>{
  options?: Array<string|SelectOption>;
  placeholder?: string;
  invalid?: boolean;
}
export declare function Select(props: SelectProps): JSX.Element;