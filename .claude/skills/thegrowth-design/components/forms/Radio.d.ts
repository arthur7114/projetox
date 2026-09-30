import * as React from 'react';
export interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>,'type'>{ label?: React.ReactNode; }
export declare function Radio(props: RadioProps): JSX.Element;
export interface RadioGroupProps{
  name: string;
  options: Array<string|{value:string;label:React.ReactNode}>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  orientation?: 'vertical'|'horizontal';
}
export declare function RadioGroup(props: RadioGroupProps): JSX.Element;