import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Table({columns=[],rows=[],caption,footer,className}){
  return <div className="tg-table-wrap"><table className={cx('tg-table',className)}>
    {caption&&<caption>{caption}</caption>}
    <thead><tr>{columns.map(c=><th key={c.key} className={c.align==='right'?'tg-num':undefined} style={c.width?{width:c.width}:undefined}>{c.header}</th>)}</tr></thead>
    <tbody>{rows.map((r,i)=><tr key={r.id??i}>{columns.map(c=><td key={c.key} className={c.align==='right'?'tg-num':undefined}>{c.render?c.render(r):r[c.key]}</td>)}</tr>)}</tbody>
    {footer&&<tfoot><tr>{columns.map(c=><td key={c.key} className={c.align==='right'?'tg-num':undefined}>{footer[c.key]}</td>)}</tr></tfoot>}
  </table></div>;
}