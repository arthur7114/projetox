import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Checkbox({label,className,id,...rest}){
  const box=<input type="checkbox" id={id} className={cx('tg-check',className)} {...rest}/>;
  return label?<label className="tg-label" style={{cursor:'pointer'}}>{box}{label}</label>:box;
}