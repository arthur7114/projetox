import React from 'react';
export function BrandSurface({glow='ocean',ribbed=false,noise=true,theme,className,style,children}){
  return <div className={'tg-surface'+(theme==='light'?' light':'')+(className?' '+className:'')} style={style}>
    {glow&&glow!=='none'&&<div className={'tg-surface__glow tg-surface__glow--'+glow} aria-hidden="true"></div>}
    {ribbed&&<div className="tg-surface__ribs" aria-hidden="true"></div>}
    {noise&&<div className="tg-surface__noise" aria-hidden="true"></div>}
    {children}
  </div>;
}