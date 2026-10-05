import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Card({variant='default',title,description,action,footer,className,children,...rest}){
  return <div className={cx('tg-card',variant!=='default'&&'tg-card--'+variant,className)} {...rest}>
    {(title||description||action)&&<div className="tg-card__header">
      {title&&<h3 className="tg-card__title">{title}</h3>}
      {description&&<p className="tg-card__desc">{description}</p>}
      {action&&<div className="tg-card__action">{action}</div>}
    </div>}
    {children!=null&&<div className="tg-card__content">{children}</div>}
    {footer&&<div className="tg-card__footer">{footer}</div>}
  </div>;
}