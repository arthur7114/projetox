import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Switch({label,className,...rest}){
  const s=<input type="checkbox" role="switch" className={cx('tg-switch',className)} {...rest}/>;
  return label?<label className="tg-label" style={{cursor:'pointer'}}>{s}{label}</label>:s;
}