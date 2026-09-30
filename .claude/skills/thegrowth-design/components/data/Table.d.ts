import * as React from 'react';
export interface TableColumn{ key: string; header: React.ReactNode; align?: 'left'|'right'; width?: string|number; render?: (row: any) => React.ReactNode; }
/**
 * Data table with hairline rows, hover and optional footer totals.
 * @startingPoint section="Dados" subtitle="Tabela de dados com totais" viewport="700x320"
 */
export interface TableProps{
  columns: TableColumn[];
  rows: Array<Record<string, any>>;
  caption?: React.ReactNode;
  /** Values keyed by column key for a totals row. */
  footer?: Record<string, React.ReactNode>;
  className?: string;
}
export declare function Table(props: TableProps): JSX.Element;