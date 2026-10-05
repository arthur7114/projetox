import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Alert({variant='default',icon,title,children,className,...rest}){
  return <div role="alert" className={cx('tg-alert',variant==='destructive'&&'tg-alert--destructive',!icon&&'tg-alert--noicon',className)} {...rest}>
    {icon}
    {title&&<div className="tg-alert__title">{title}</div>}
    {children&&<div className="tg-alert__desc">{children}</div>}
  </div>;
}