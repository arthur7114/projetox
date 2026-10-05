import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Input({invalid,className,...rest}){
  return <input className={cx('tg-input',className)} aria-invalid={invalid||undefined} {...rest}/>;
}