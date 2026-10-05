import React from 'react';
export function Stat({value,label,tone='blue',size,className,style}){
  return <div className={'tg-stat'+(tone!=='blue'?' tg-stat--'+tone:'')+(className?' '+className:'')} style={style}>
    <span className="tg-stat__value" style={size?{fontSize:size}:undefined}>{value}</span>
    {label&&<span className="tg-stat__label">{label}</span>}
  </div>;
}
export function Step({number,title,description,className,style}){
  return <div className={'tg-step'+(className?' '+className:'')} style={style}>
    {number&&<span className="tg-step__num">{number}</span>}
    <span className="tg-step__title">{title}</span>
    {description&&<span className="tg-step__desc">{description}</span>}
  </div>;
}