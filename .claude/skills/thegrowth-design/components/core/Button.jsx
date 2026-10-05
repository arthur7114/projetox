import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Button({variant='default',size='default',asChild,href,className,children,...rest}){
  const c=cx('tg-btn','tg-btn--'+variant,size==='sm'&&'tg-btn--sm',size==='lg'&&'tg-btn--lg',(size==='icon'||size==='icon-sm'||size==='icon-lg')&&'tg-btn--icon',size==='icon-sm'&&'tg-btn--sm',size==='icon-lg'&&'tg-btn--lg',className);
  if(href) return <a href={href} className={c} {...rest}>{children}</a>;
  return <button type="button" className={c} {...rest}>{children}</button>;
}