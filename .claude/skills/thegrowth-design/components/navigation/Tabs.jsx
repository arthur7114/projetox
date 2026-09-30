import React from 'react';
export function Tabs({tabs=[],value,defaultValue,onValueChange,children}){
  const [inner,setInner]=React.useState(defaultValue??(tabs[0]&&(tabs[0].value??tabs[0])));
  const cur=value??inner;
  const set=v=>{setInner(v);onValueChange&&onValueChange(v);};
  const active=tabs.find(t=>(t.value??t)===cur);
  return <div className="tg-tabs">
    <div className="tg-tabs__list" role="tablist">
      {tabs.map(t=>{const v=t.value??t;return <button key={v} role="tab" type="button" aria-selected={v===cur} className="tg-tabs__trigger" onClick={()=>set(v)}>{t.label??t}</button>;})}
    </div>
    {active&&active.content!=null?<div role="tabpanel">{active.content}</div>:children}
  </div>;
}