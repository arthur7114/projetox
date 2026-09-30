import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Tooltip({content,side='top',open,children}){
  return <span className="tg-tip">{children}<span role="tooltip" data-open={open?'true':undefined} className={cx('tg-tip__content',side==='bottom'&&'tg-tip__content--bottom')}>{content}</span></span>;
}