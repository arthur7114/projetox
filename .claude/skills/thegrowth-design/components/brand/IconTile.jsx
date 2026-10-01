import React from 'react';
export function IconTile({tone='violet',size=36,children,className,style}){
  return <span className={'tg-icontile tg-icontile--'+tone+(className?' '+className:'')} style={{width:size,height:size,...style}}>{children}</span>;
}