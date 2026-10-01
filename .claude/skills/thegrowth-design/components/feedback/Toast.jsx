import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Toast({variant='default',icon,title,description,action,className,...rest}){
  return <div role="status" className={cx('tg-toast',variant==='destructive'&&'tg-toast--destructive',className)} {...rest}>
    {icon}
    <div className="tg-toast__body">{title&&<div className="tg-toast__title">{title}</div>}{description&&<div className="tg-toast__desc">{description}</div>}</div>
    {action}
  </div>;
}