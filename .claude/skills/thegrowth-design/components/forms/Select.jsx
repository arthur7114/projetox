import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Select({options=[],placeholder,invalid,className,children,...rest}){
  return <span className="tg-select-wrap"><select className={cx('tg-select',className)} aria-invalid={invalid||undefined} {...rest}>
    {placeholder&&<option value="" disabled>{placeholder}</option>}
    {options.map(o=>typeof o==='string'?<option key={o} value={o}>{o}</option>:<option key={o.value} value={o.value}>{o.label}</option>)}
    {children}
  </select></span>;
}