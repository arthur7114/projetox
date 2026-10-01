import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Badge({variant='default',className,children,...rest}){
  return <span className={cx('tg-badge','tg-badge--'+variant,className)} {...rest}>{children}</span>;
}