import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Dialog({open,onOpenChange,title,description,footer,contained,children}){
  if(!open) return null;
  const close=()=>onOpenChange&&onOpenChange(false);
  return <div className={cx('tg-dialog__overlay',contained&&'tg-dialog__overlay--contained')} onClick={close}>
    <div role="dialog" aria-modal="true" className="tg-dialog" onClick={e=>e.stopPropagation()}>
      <button className="tg-dialog__close" aria-label="Fechar" onClick={close}>✕</button>
      {(title||description)&&<div className="tg-dialog__header">
        {title&&<h2 className="tg-dialog__title">{title}</h2>}
        {description&&<p className="tg-dialog__desc">{description}</p>}
      </div>}
      {children}
      {footer&&<div className="tg-dialog__footer">{footer}</div>}
    </div>
  </div>;
}