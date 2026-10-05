import * as React from 'react';
export interface TabItem{ value: string; label: React.ReactNode; content?: React.ReactNode; }
export interface TabsProps{
  tabs: Array<TabItem|string>;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Rendered when the active tab has no content. */
  children?: React.ReactNode;
}
export declare function Tabs(props: TabsProps): JSX.Element;