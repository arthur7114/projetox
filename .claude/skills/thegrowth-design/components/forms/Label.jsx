import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Label({className,children,...rest}){
  return <label className={cx('tg-label',className)} {...rest}>{children}</label>;
}