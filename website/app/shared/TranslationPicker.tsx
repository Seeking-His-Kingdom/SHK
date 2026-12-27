import { ChoicePicker } from "./ChoicePicker";

type Translation = {id: string; label: string; language: string; detail?: string};

const languages: Record<string,string>={en:"English",he:"Hebrew",grc:"Greek",el:"Greek"};
function languageName(code:string) {
  return languages[code.split("-")[0]!]??code;
}

// Group variants such as en-US and en-GB together, retaining the website's order
// within each language. The caller controls which editions are eligible.
export function TranslationPicker({editions,value,onChange,label="Translation",id,defaultLabel}: {
  editions: readonly Translation[];
  value: string;
  onChange: (id:string)=>void;
  label?: string;
  id?: string;
  defaultLabel?: string;
}) {
  const groups=new Map<string,Translation[]>();
  for (const item of editions) {
    const name=languageName(item.language);
    if (!groups.has(name)) groups.set(name,[]);
    groups.get(name)!.push(item);
  }
  const choices=Array.from(groups,([group,items])=>items.map(item=>({...item,group}))).flat();
  return <ChoicePicker id={id} label={label} value={value} onChange={onChange}
    choices={defaultLabel?[{id:"",label:defaultLabel},...choices]:choices} />;
}
