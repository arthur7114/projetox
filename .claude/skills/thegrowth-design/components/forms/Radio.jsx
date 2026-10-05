import React from 'react';
const cx=(...a)=>a.filter(Boolean).join(' ');
export function Radio({label,className,...rest}){
  const r=<input type="radio" className={cx('tg-radio',className)} {...rest}/>;
  return label?<label className="tg-label" style={{cursor:'pointer'}}>{r}{label}</label>:r;
}
export function RadioGroup({name,options=[],value,defaultValue,onChange,orientation='vertical'}){
  return <div role="radiogroup" style={{display:'flex',flexDirection:orientation==='horizontal'?'row':'column',gap:orientation==='horizontal'?'1rem':'0.75rem'}}>
    {options.map(o=>{const v=typeof o==='string'?o:o.value,l=typeof o==='string'?o:o.label;
      return <Radio key={v} name={name} value={v} label={l} {...(value!==undefined?{checked:value===v,onChange:()=>onChange&&onChange(v)}:{defaultChecked:defaultValue===v})}/>;})}
  </div>;
}