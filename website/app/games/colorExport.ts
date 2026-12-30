import type { Layer, Scene } from "./colorArt.ts";
import type { Paint } from "./colorBook.ts";

export type ExportChoice = "current" | "template" | "completed";

// The numbered solution is also the source for the full-size preview.
// A template always includes every seam, even for grouped Free Color areas.
export function completedPicture(scene:Scene) {
  return {colors:scene.pattern,numbered:true,outline:false};
}

export function pictureOutput(scene:Scene,choice:ExportChoice,colors:Paint[],numbered:boolean) {
  switch(choice) {
    case "current": return {colors,numbered,outline:false};
    case "template": return {colors:scene.pattern.map(()=>null),numbered:true,outline:true};
    case "completed": return completedPicture(scene);
  }
}

// Keep highlights and accents in grayscale, but leave the wide book frame
// open to paint along with the picture instead of printing a dark border.
function gray(hex: string) {
  const luma=Math.round(.3*parseInt(hex.slice(1,3),16)+.59*parseInt(hex.slice(3,5),16)+.11*parseInt(hex.slice(5,7),16));
  return "#"+luma.toString(16).padStart(2,"0").repeat(3)+hex.slice(7);
}

export function lineStyle({area,weight,fill,stroke}: Layer, paper: boolean) {
  if (area!==undefined) return {fill:"#fff",stroke:"#262626",strokeWidth:paper ? 1.2 : weight};
  if (fill==="#242544") return {fill:"#fff",stroke:"#222",strokeWidth:1};
  return {fill:fill ? gray(fill) : "none",stroke:stroke ? gray(stroke) : "none",strokeWidth:weight};
}

export function fileStem(title: string, choice: ExportChoice) {
  return "bible-in-color-"+title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/-$/,"")+(choice==="current" ? "" : "-"+choice);
}

// The blank engraving has the original hatch marks on cream paper. Remove
// the warm tint so blank areas are white on both paper and a drawing layer.
export function whitePaper(rgba: Uint8ClampedArray) {
  for(let i=0;i<rgba.length;i+=4) rgba[i+1]=rgba[i+2]=rgba[i]!;
}

// One lossless grayscale image, centered on a US Letter page with half-inch
// side margins. Keep this small fixed layout independent of a print dialog.
export async function templatePdf(rgba: Uint8ClampedArray, size: number) {
  if (!Number.isSafeInteger(size) || size<1 || size*size*4!==rgba.length) throw Error("Invalid picture size");
  const gray=new Uint8Array(size*size);
  for(let i=0;i<gray.length;i++) gray[i]=rgba[i*4]!;
  let image=new Blob([gray]);
  const compress=typeof CompressionStream==="function";
  if(compress) image=await new Response(image.stream().pipeThrough(new CompressionStream("deflate"))).blob();

  const contents="q\n540 0 0 540 36 126 cm\n/Art Do\nQ\n";
  const objects=[
    new Blob(["<< /Type /Catalog /Pages 2 0 R >>"]),
    new Blob(["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"]),
    new Blob(["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Art 4 0 R >> >> /Contents 5 0 R >>"]),
    new Blob(["<< /Type /XObject /Subtype /Image /Width "+size+" /Height "+size+
      " /ColorSpace /DeviceGray /BitsPerComponent 8 "+(compress ? "/Filter /FlateDecode " : "")+
      "/Length "+image.size+" >>\nstream\n",image,"\nendstream"]),
    new Blob(["<< /Length "+contents.length+" >>\nstream\n"+contents+"endstream"]),
  ];
  const parts=[new Blob(["%PDF-1.4\n%âãÏÓ\n"])];
  const count=objects.length+1;
  let offset=parts[0]!.size;
  let table="xref\n0 "+count+"\n0000000000 65535 f \n";
  for (const [i,obj] of objects.entries()) {
    table+=String(offset).padStart(10,"0")+" 00000 n \n";
    const part=new Blob([(i+1)+" 0 obj\n",obj,"\nendobj\n"]);
    offset+=part.size;
    parts.push(part);
  }
  return new Blob([...parts,table,"trailer\n<< /Size "+count+" /Root 1 0 R >>\nstartxref\n"+offset+"\n%%EOF\n"],{type:"application/pdf"});
}
