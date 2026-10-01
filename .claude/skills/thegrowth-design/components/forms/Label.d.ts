import * as React from 'react';
export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement>{ children?: React.ReactNode; }
export declare function Label(props: LabelProps): JSX.Element;