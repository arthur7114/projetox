import React from 'react';
export function SectionTitle({eyebrow,title,emphasis,after,lead,size=48,align='left',as:Tag='h2',className,style}){
  return <div className={className} style={{display:'flex',flexDirection:'column',gap:size*0.32,textAlign:align,alignItems:align==='center'?'center':'flex-start',...style}}>
    {eyebrow&&<p className="tg-eyebrow" style={{fontSize:Math.max(12,size*0.3)}}>{eyebrow}</p>}
    <Tag className="tg-title" style={{fontSize:size}}>{title}{emphasis&&<>{title?' ':''}<strong>{emphasis}</strong></>}{after&&<>{' '}{after}</>}</Tag>
    {lead&&<p className="tg-lead" style={{maxWidth:'60ch'}}>{lead}</p>}
  </div>;
}