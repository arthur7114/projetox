import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Textarea({invalid,className,...rest}){
  return <textarea className={cx('tg-textarea',className)} aria-invalid={invalid||undefined} {...rest}/>;
}