import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Separator({orientation='horizontal',className,...rest}){
  return <div role="separator" aria-orientation={orientation} className={cx('tg-sep',orientation==='vertical'?'tg-sep--v':'tg-sep--h',className)} {...rest}/>;
}