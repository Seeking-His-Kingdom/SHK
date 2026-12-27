import type { Choice, Item } from "./triviaRound";

// Interface fixtures only. No Bible questions or editorial bank.
// The searchable labels keep the IDs of the corresponding SHK subject pilot records.
const people: Choice[] = [
  {id:"shk-person-0001",label:"Paul",aliases:["Saul of Tarsus"]},
  {id:"shk-person-0002",label:"Saul (king of Israel)"},
  {id:"shk-person-0003",label:"Joseph (son of Jacob)"},
  {id:"shk-person-0004",label:"Joseph (husband of Mary)"},
  {id:"shk-person-0005",label:"David"},
  {id:"shk-person-0009",label:"Moses"},
  {id:"shk-person-0010",label:"Miriam"},
  {id:"shk-person-0011",label:"Ruth"},
  {id:"shk-person-0012",label:"Esther"},
  {id:"shk-person-0017",label:"Mary (mother of Jesus)"},
  {id:"shk-person-0018",label:"Mary Magdalene"},
];
const labels = (names:string[]) => names.map(label=>({id:label,label}));
const test = { source:"Interface test", review:"test" } as const;
const marks = labels(["Circle","Square","Star","Triangle"]);
const digits = labels(["12","21","22","11"]);

export const fixtures: Item[] = [
  {...test,id:"test-shape",format:"Multiple choice",prompt:"★",choices:marks,
    answers:["Star"],explanation:"The sample shows a star."},
  {...test,id:"test-number",format:"Multiple choice",prompt:"21",choices:digits,
    answers:["21"],explanation:"The matching number is 21."},
  {...test,id:"test-same",format:"True or false",prompt:"12 = 12",choices:labels(["True","False"]),
    answers:["True"],explanation:"Both numbers are 12."},
  {...test,id:"test-different",format:"True or false",prompt:"21 = 12",choices:labels(["True","False"]),
    answers:["False"],explanation:"21 and 12 are different numbers."},
  {...test,id:"test-pair",format:"Select multiple",prompt:"●  ▲",choices:marks,
    answers:["Circle","Triangle"],explanation:"The sample contains a circle and a triangle."},
  {...test,id:"test-two",format:"Select multiple",prompt:"11  ·  22",choices:digits,
    answers:["11","22"],explanation:"The matching pair is 11 and 22."},
  ...people.slice(2,4).map(person=>({...test,id:"test-"+person.id,format:"Search" as const,
    prompt:person.label,choices:people,answers:[person.id],explanation:"The name and description both need to match."})),
];
