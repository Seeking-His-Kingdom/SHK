import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import "./choice-picker.css";

export type Choice = { id: string; label: string; shortLabel?: string; group?: string; detail?: string };
type Props = {
  label: string;
  value: string;
  choices: readonly Choice[];
  onChange: (id: string) => void;
  id?: string;
};

// A select-only combobox. Keep DOM focus on the trigger so the popup also works
// inside a modal dialog, a scrolling play area and a fullscreen element.
export function ChoicePicker({label,value,choices,onChange,id}: Props) {
  const uid=useId();
  const trigger=useRef<HTMLButtonElement>(null);
  const menu=useRef<HTMLDivElement>(null);
  const search=useRef({time:0,text:""});
  const [cursor,setCursor]=useState<number | null>(null);
  const open=cursor!==null;
  const selected=choices.findIndex(c=>c.id===value);
  const active=cursor??Math.max(0,selected);
  const groups=new Map<string, {choice:Choice; index:number}[]>();
  choices.forEach((choice,index)=>{
    const key=choice.group??"";
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push({choice,index});
  });

  useLayoutEffect(()=>{
    if (!open) return;
    const popup=menu.current!,button=trigger.current!;
    popup.showPopover?.();
    function position() {
      const r=button.getBoundingClientRect();
      const view=window.visualViewport;
      const top=(view?.offsetTop??0)+8;
      const bottom=top+(view?.height??window.innerHeight)-16;
      const left=(view?.offsetLeft??0)+8;
      const right=left+(view?.width??window.innerWidth)-16;
      if (r.bottom<=top || r.top>=bottom) { setCursor(null); return; }
      const width=Math.min(right-left,Math.max(r.width,270));
      const above=r.top-top-6,below=bottom-r.bottom-6;
      const up=below<Math.min(285,popup.scrollHeight+2) && above>below;
      popup.style.width=width+"px";
      popup.style.left=Math.max(left,Math.min(r.left,right-width))+"px";
      popup.style.maxHeight=Math.max(0,Math.min(up?above:below,370))+"px";
      popup.style.top=(up?r.top-popup.offsetHeight-6:r.bottom+6)+"px";
    }
    function dismiss(event: Event) {
      if (!event.composedPath().includes(button) && !event.composedPath().includes(popup)) setCursor(null);
    }
    const controller=new AbortController();
    const {signal}=controller;
    document.addEventListener("pointerdown",dismiss,{signal,capture:true});
    document.addEventListener("focusin",dismiss,{signal,capture:true});
    document.addEventListener("scroll",position,{signal,capture:true});
    window.addEventListener("resize",position,{signal});
    window.visualViewport?.addEventListener("resize",position,{signal});
    window.visualViewport?.addEventListener("scroll",position,{signal});
    position();
    return ()=>{
      controller.abort();
      if (popup.isConnected) popup.hidePopover?.();
    };
  },[open]);

  useLayoutEffect(()=>{
    const popup=menu.current;
    const option=popup?.querySelector<HTMLElement>('[data-current="true"]');
    if (!open || !popup || !option) return;
    const margin=option.offsetTop<60?option.offsetTop:34;
    if (option.offsetTop-margin<popup.scrollTop) popup.scrollTop=option.offsetTop-margin;
    else if (option.offsetTop+option.offsetHeight>popup.scrollTop+popup.clientHeight) {
      popup.scrollTop=option.offsetTop+option.offsetHeight-popup.clientHeight+4;
    }
  },[active,open]);

  function choose(index:number) {
    const choice=choices[index];
    if (choice && choice.id!==value) onChange(choice.id);
    setCursor(null);
    trigger.current?.focus({preventScroll:true});
  }
  function keyDown(event:KeyboardEvent<HTMLButtonElement>) {
    const key=event.key;
    if (key==="Tab") { setCursor(null); return; }
    if (key==="Escape" && open) setCursor(null);
    else if (key==="ArrowDown") setCursor(open?Math.min(active+1,choices.length-1):active);
    else if (key==="ArrowUp") setCursor(open?Math.max(active-1,0):active);
    else if (key==="Home") setCursor(0);
    else if (key==="End") setCursor(choices.length-1);
    else if (key==="Enter" || key===" ") {
      if (open) choose(active);
      else setCursor(active);
    } else if (key.length===1 && !event.altKey && !event.metaKey && !event.ctrlKey) {
      const time=performance.now();
      const text=(time-search.current.time<700?search.current.text:"")+key.toLowerCase();
      search.current={time,text};
      const match=choices.findIndex(c=>[c.id,c.label,c.group??""].some(v=>v.toLowerCase().startsWith(text)));
      if (match!==-1) setCursor(match);
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }

  return <div className="choice-picker">
    <label htmlFor={id??uid} id={uid+"-label"}>{label}</label>
    <button id={id??uid} ref={trigger} type="button" role="combobox" className="choice-trigger"
      disabled={!choices.length} aria-labelledby={uid+"-label"} aria-expanded={open}
      aria-controls={open?uid+"-list":undefined} aria-haspopup="listbox"
      aria-activedescendant={open?uid+"-"+active:undefined} onKeyDown={keyDown}
      onClick={()=>setCursor(open?null:active)}>
      <span>{choices[selected]?.shortLabel ?? choices[selected]?.label}</span>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      </svg>
    </button>
    {open && <div ref={menu} role="listbox" popover="manual" aria-labelledby={uid+"-label"}
      id={uid+"-list"} className="choice-menu" onMouseDown={e=>e.preventDefault()}>
      {Array.from(groups,([group,items])=><div key={group} role={group?"group":undefined} aria-label={group||undefined}>
        {group && <div className="choice-heading" aria-hidden="true">{group}</div>}
        {items.map(({choice,index})=><div key={choice.id} role="option" id={uid+"-"+index}
          data-current={index===active} aria-selected={index===selected} onClick={()=>choose(index)}>
          <span>{choice.label}{choice.detail && <small>{choice.detail}</small>}</span>
          {index===selected && <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="m3 9 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>}
        </div>)}
      </div>)}
    </div>}
  </div>;
}
