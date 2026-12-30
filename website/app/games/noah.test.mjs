import {Buffer} from "node:buffer";
import {gunzipSync} from "node:zlib";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { URL } from "node:url";
import sharp from "sharp";
import { parseCitation } from "../shared/scripture/citation.ts";
import { margin, side } from "./colorArt.ts";
import { blank, color, focus, nextInk, noah, numberMarkers, pageKey, pictureFrame, restore, undo } from "./colorFixtures.mjs";
import { decodeAreas, hitArea, printPlate } from "./engraving.ts";

for(const scene of noah.pictures){
  const {engraving:print,pattern}=scene;
  const {width,glass}=print;
  const file=readFileSync(new URL(print.map));
  const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.length);
  const map=decodeAreas(bytes,width,pattern.length,true);
  const point=(x,y)=>hitArea(map,width,x/width,y/width);
  const original=new Uint8ClampedArray(await sharp(readFileSync(new URL(print.original))).ensureAlpha().raw().toBuffer());

  test(scene.title+" / compact lighting matches every source pixel in both modes and taps update only their bounds",()=>{
    const compressed=readFileSync(new URL(glass.texture));
    const texture=gunzipSync(compressed);
    assert.equal(texture.length,width*width);
    assert.ok(compressed.length<readFileSync(new URL(print.original)).length/2);
    const full=printPlate(original,map,print,pattern);
    const compact=printPlate(new Uint8ClampedArray(),map,print,pattern,texture);
    const expected=new Uint8ClampedArray(original.length);
    const actual=new Uint8ClampedArray(original.length);
    for(const numbered of [true,false]){
      const colors=numbered ? pattern.slice() : pattern.map((_,i)=>print.inks[i%print.inks.length]);
      full(expected,colors,null,numbered);
      compact(actual,colors,null,numbered);
      assert.ok(Buffer.from(actual.buffer).equals(Buffer.from(expected.buffer)));
      assert.equal(compact(actual,colors,null,numbered),undefined);
      const id=Math.floor(colors.length/2);
      colors[id]=null;
      const dirty=compact(actual,colors,null,numbered);
      assert.ok(dirty && dirty.width*dirty.height<width*width);
      for(let i=0;i<map.length;i++)if(map[i]===id){
        const x=i%width,y=Math.floor(i/width);
        assert.ok(x>=dirty.x && x<dirty.x+dirty.width && y>=dirty.y && y<dirty.y+dirty.height);
      }
      const fresh=new Uint8ClampedArray(original.length);
      full(fresh,colors,null,numbered);
      assert.ok(Buffer.from(actual.buffer).equals(Buffer.from(fresh.buffer)));
    }
  });

  test(scene.title+" / every glass pane has one interior label, one connected shape and one vector outline",async()=>{
    assert.ok(parseCitation(scene.reference,"KJV"));
    assert.equal(pageKey(noah,scene,"free"),"shk.bible-in-color.v1.noah-and-the-flood." + scene.id + ".free");
    assert.deepEqual(new Set(pattern),new Set(print.inks));
    assert.throws(()=>decodeAreas(bytes,width,pattern.length),/Invalid area run/);
    assert.equal(point(0,0),-1);
    const svg=readFileSync(new URL(print.outline));
    assert.equal(svg.toString().match(/<path id="pane-/g).length,pattern.length);
    const paper=await sharp(svg).greyscale().raw().toBuffer();
    let different=0;
    for(let i=0;i<map.length;i++)if((paper[i]<128)!==(map[i]===65535))different++;
    // The vector version smooths subpixel stairs at the edges.
    assert.ok(different<map.length*.003);
    const seen=new Uint8Array(map.length),queue=new Uint32Array(map.length);
    for(const [id,[x,y]] of scene.labels.entries()){
      const u=(x+margin)/side,v=(y+margin)/side;
      assert.equal(hitArea(map,width,u,v),id);
      const px=Math.floor(u*width),py=Math.floor(v*width),start=py*width+px;
      assert.equal(paper[start],255);
      for (const [ax,ay] of scene.markers.anchors[id]??[]) {
        assert.equal(hitArea(map,width,(ax+margin)/side,(ay+margin)/side),id);
      }
      const r=scene.markers.scales[id]*10*width/side;
      assert.ok(r>2.3);
      for(let a=0;a<360;a+=10){
        const rad=a*Math.PI/180;
        assert.equal(point(px+.5+.92*r*Math.cos(rad),py+.5+.92*r*Math.sin(rad)),id);
      }
      queue[0]=start;seen[start]=1;
      let end=1;
      for(let k=0;k<end;k++){
        const p=queue[k];
        for(const j of [p-1,p+1,p-width,p+width]){
          if(!seen[j]&&map[j]===id){queue[end++]=j;seen[j]=1;}
        }
      }
    }
    assert.ok(map.every((id,i)=>id===65535||seen[i]));
  });

  test(scene.title+" / selected glass numbers stay apart at fit and zoom, even after a neighbor is painted",()=>{
    const colors=blank(scene).colors;
    for(const zoom of [1,1.25,2,4,8,12]){
      const frame=pictureFrame(focus(90,570,zoom),.55);
      for(const ink of print.inks){
        const targets=()=>numberMarkers(scene,colors,ink,frame).filter(m=>pattern[m.i]===ink);
        const markers=targets();
        if(zoom===1)assert.equal(markers.length,pattern.filter(c=>c===ink).length);
        for(const [index,a] of markers.entries()){
          assert.ok(a.scale>0);
          for(const b of markers.slice(index+1)){
            assert.ok((a.scale+b.scale)*10.65<Math.hypot(a.x-b.x,a.y-b.y));
          }
        }
        if(markers.length>1){
          const id=markers[0].i;
          colors[id]=ink;
          assert.deepEqual(targets(),markers.slice(1));
          colors[id]=null;
        }
      }
    }
  });

  test(scene.title+" / object boundaries stay separated in Free Color",()=>{
    const groups=scene.id==="the-altar" ? [
      // Dusk, the ribbon of smoke, the river and the individual tongues of fire.
      [[594,93],[938,75],[1116,318],[774,502],[1241,535],[1059,546],[1020,533],[936,581],[970,613],[1035,608],[1063,627],[1007,620],[885,630],[916,629],[928,720],[889,695],[973,740],[831,704],[862,737]],
      // Noah's hands, sleeves, hair and shawl against the ground and his family.
      [[572,764],[600,796],[560,797],[501,807],[445,812],[331,748],[300,833],[422,665],[477,723],[485,675],[434,697],[222,866],[285,658],[520,737]],
      // Firewood and the warm facets of the altar above the cooler stone faces.
      [[856,778],[877,781],[850,798],[785,779],[817,788],[940,786],[963,793],[1096,772],[733,811],[734,851],[848,824],[882,867],[1027,815],[1058,840],[1091,796],[1157,832],[946,908],[1081,927],[814,1048],[928,1074]],
      // People at the shelter, bent arms and neighboring garments.
      [[363,386],[488,397],[583,409],[350,472],[317,472],[461,431],[564,450],[412,506],[444,510],[424,558],[543,481],[549,512],[531,559],[555,606],[571,599],[655,509],[639,557],[641,597],[676,596]],
      // Stacked lumber, jug, three glowing coals and loose stones.
      [[206,488],[200,498],[192,513],[190,525],[196,537],[71,514],[66,545],[113,567],[130,563],[151,566],[97,581],[141,583],[169,580],[185,575]],
      // The two sprouts and the six main reflections in the damp soil.
      [[786,565],[815,565],[770,601],[814,606],[1119,1051],[1172,1051],[44,638],[764,539],[1185,593],[743,681],[782,1162],[638,1210]],
    ] : scene.id==="dry-ground" ? [
      // Scarlet birds against the sky, wings, breast and tail.
      [[879,154],[833,138],[874,199],[781,190],[931,145],[1130,203],[1123,175],[1071,175],[1100,224],[1054,231],[1055,204]],
      // The jaguar's face, muzzle, shoulders, tail and paws against the ramp.
      [[1021,918],[869,745],[829,781],[928,818],[1158,946],[905,916],[846,985],[970,1093],[1114,1151],[1095,1194],[941,1050],[872,1051]],
      // The lizard's head and tail, feet, shadow and planks.
      [[654,1025],[605,1067],[533,1083],[590,1080],[590,1109],[640,1063],[659,1085],[610,1085],[549,1059],[662,1099]],
      // Leaves, moving water, reflections and banks.
      [[840,546],[874,557],[752,509],[861,544],[945,565],[772,558],[876,655],[862,516],[983,537],[927,529]],
      // Antlers, herd, panda and damp ground.
      [[308,344],[322,341],[305,401],[430,426],[577,494],[659,526],[592,685],[617,727],[728,689],[735,747],[657,777],[717,786],[679,826]],
      // Smoke, fire, roof, sleeve, hand and boards.
      [[1018,390],[1014,475],[1175,394],[1080,475],[1125,420],[1148,482],[1139,503],[1139,515]],
    ] : scene.id==="the-olive-leaf" ? [
      // Feather tips, near and far wing, body, tail and both feet.
      [[161,63],[109,102],[302,247],[704,145],[646,188],[593,209],[535,339],[457,517],[88,567],[69,633],[82,706],[400,616],[456,640],[398,654],[322,661]],
      // Leaf veins, beak, sunset and the ridge below the leaf.
      [[694,540],[719,502],[773,565],[750,598],[640,438],[839,459],[604,549],[861,598],[966,680]],
      // Noah's hand, robe, shoulder and the hills behind his fingers.
      [[443,843],[518,861],[474,873],[558,882],[668,867],[623,953],[575,1221],[752,1077],[1160,958],[1075,1191],[549,838],[768,830]],
      // The glints stay distinct from the water and the land.
      [[319,913],[339,935],[412,958],[441,977],[422,1009],[382,1068],[364,1111],[405,919],[840,943],[50,1069],[53,951]],
    ] : scene.id==="the-waiting" ? [
      // Noah's hand, the dove, wing, tail and sleeve against the sky, peaks and water.
      [[228,615],[201,568],[218,583],[258,611],[243,686],[202,516],[18,559],[130,552],[52,575],[159,574],[71,616],[156,634],[83,639],[61,665]],
      // Sheep's face, fleece and feet against the fence, the hay and the goat.
      [[625,567],[609,542],[524,574],[564,578],[543,579],[588,583],[581,600],[550,600],[778,631],[591,649],[778,696],[572,714],[762,726],[743,567],[710,595],[733,533],[721,536]],
      // Sunlit floorboards, shadow bands, stalls and distant animals.
      [[1014,741],[1058,743],[1105,743],[1151,743],[1078,670],[1114,671],[1148,671],[1121,524],[1121,512],[1157,493],[1129,469],[1067,470],[829,484],[841,500],[875,485],[888,503],[940,491],[960,489]],
      // The seated figures' faces, garments and hands.
      [[730,820],[769,829],[790,921],[696,943],[911,789],[958,791],[973,895],[850,877],[1000,853],[1009,817],[1030,1005]],
    ] : scene.id==="above-the-mountains" ? [
      // Two forks of lightning, the rain, three summits and the horizon.
      [[90,350],[47,352],[191,367],[245,322],[48,401],[68,399],[133,402],[147,401],[223,403],[48,416],[51,428]],
      // Window, roof, planks and door.
      [[880,665],[816,616],[896,648],[898,678],[891,700],[891,728],[890,755],[890,782],[883,807],[359,692],[370,694],[382,678],[396,701]],
      // The gold reflections, blue water and wake below the hull.
      [[299,704],[369,726],[342,743],[480,757],[552,758],[548,771],[490,782],[661,808],[627,819],[543,829],[669,830],[701,842],[767,859],[988,877],[810,895],[998,903]],
      // Foam, shadow and the next crest.
      [[187,770],[247,792],[172,842],[124,903],[266,927],[239,941],[749,996],[1001,1004],[1117,1029]],
    ] : scene.id==="the-rising-waters" ? [
      // The lightning, cloud, sheets of rain, ridges, valley and river.
      [[164,207],[210,177],[206,265],[268,258],[247,321],[177,340],[298,388],[157,425],[244,457],[129,506]],
      // Both faces, hair, beards, tunics, fingers on the sill, and the board below it.
      [[906,307],[896,324],[895,336],[921,336],[868,360],[990,282],[980,295],[977,306],[998,318],[1015,332],[974,368]],
      // Closed door and hull, the first crest, foam and neighboring waves.
      [[242,680],[322,649],[752,652],[835,675],[858,716],[756,783],[801,780],[842,775],[887,782],[942,775],[950,696]],
      // Reflections beside the rocks, flower petals, leaves, branch and current.
      [[875,1003],[933,1015],[952,1030],[984,1041],[1060,1031],[1053,1064],[1087,937],[1115,945],[1164,933]],
      [[225,1076],[231,1087],[250,1093],[252,1080],[272,1089],[174,1088],[128,1097],[138,1109],[151,1100],[174,1108],[446,1114],[517,1124],[498,1137]],
    ] : scene.id==="into-the-ark" ? [
      // Both monkeys, their faces, grass, the path and Noah.
      [[315,487],[335,482],[386,478],[407,479],[355,486],[359,515],[451,595],[493,484],[506,495],[505,506],[554,534],[592,499]],
      // Boards beside the hooves, zebra stripes and three sheep.
      [[603,641],[630,617],[664,574],[747,528],[747,542],[731,540],[776,434],[830,376],[951,410],[969,306],[1033,342],[1076,330],[1114,314]],
      // The peacock's feet, open ground, both birds and the tortoise shells.
      [[460,1160],[530,1185],[491,1163],[586,1045],[721,1061],[853,1094],[857,1104],[916,1078]],
      // Bears, a giraffe against the hill, the elephant and foxes.
      [[41,413],[112,390],[213,522],[258,538],[235,828],[431,866],[490,929],[619,895],[645,865]],
    ] : scene.id==="building-the-ark" ? [
      // The workers, their clothes, the pitch jar and the rope.
      [[517,320],[502,336],[533,353],[439,402],[469,406],[503,405],[878,182],[862,200],[885,197],[848,241],[877,238],[1106,351],[1092,380],[1120,376],[1049,456],[1130,447],[1151,415]],
      // Noah, his clothing, both hands, the scroll and the rollers.
      [[443,840],[337,821],[800,896],[268,890],[755,1070],[259,720],[225,705],[110,696],[86,936],[105,995],[310,1184]],
      // Both women, the baby, the blanket and the two overlapping hands.
      [[779,693],[906,564],[927,612],[1091,583],[1156,690],[1145,752],[1065,778],[1101,799],[1180,871],[1105,1036],[1200,829]],
      // Stacked supports and the dark space beneath the hull.
      [[591,501],[591,517],[648,510],[703,504],[703,519],[1025,505],[1025,523],[1165,508],[1165,526]],
    ] : scene.id==="the-call" ? [
      // Light, hair, skin, eye and beard.
      [[36,34],[143,182],[109,230],[465,208],[397,228],[374,267],[314,207],[369,314],[348,346],[246,321]],
      // Shoulder, folded cloak, hands, tunic and belt.
      [[167,370],[118,456],[382,535],[400,734],[158,806],[315,1003],[264,730],[161,614]],
      // Three fires, separate smoke columns, homes, river, pasture and hill.
      [[910,770],[968,738],[1123,721],[1096,595],[1202,595],[1007,759],[917,847],[968,832],[1208,821]],
    ] : scene.id==="the-covenant" ? [
      // Tents, family, fire, smoke, altar stones and surrounding ground.
      [[543,795],[586,810],[614,768],[712,787],[725,831],[799,825],[905,793],[929,867],[964,817]],
      // Sheep, cattle, deer, terraces and water.
      [[793,952],[853,927],[821,934],[980,981],[1062,954],[983,942],[890,1031],[855,1073],[1116,553],[1090,552]],
      // Noah, robe, hair, clouds and sky.
      [[182,275],[112,235],[45,310],[234,391],[197,425],[123,392],[291,581],[235,816]],
    ] : [
      [[258,686],[185,682],[428,673],[444,753],[108,912],[165,880]],
      [[811,631],[893,524],[685,921],[708,602],[770,799]],
      [[714,270],[719,235],[1148,301],[1149,251],[965,213]],
    ];
    for(const points of groups){
      const ids=points.map(([x,y])=>point(x,y));
      assert.ok(ids.every(id=>id>=0));
      assert.equal(new Set(ids).size,ids.length);
    }
    const render=printPlate(original,map,print,pattern),pixels=new Uint8ClampedArray(original.length);
    const empty={drawing:blank(scene),undo:[]};
    render(pixels,empty.drawing.colors,null,false);
    for(let i=0;i<map.length;i++){
      const gray=map[i]===65535?0:255;
      if(pixels[i*4]!==gray||pixels[i*4+1]!==gray||pixels[i*4+2]!==gray||pixels[i*4+3]!==255)
        assert.fail("Color in blank outline at "+i);
    }
    const before=pixels.slice(),id=point(...groups[1][0]);
    const painted=color(empty,scene,"free",id,"blue");
    assert.deepEqual(restore(scene,"free",JSON.stringify(painted.drawing)),painted.drawing);
    render(pixels,painted.drawing.colors,null,false);
    for(let i=0;i<map.length;i++){
      if((before[i*4]!==pixels[i*4])!==(map[i]===id))assert.fail("Leak at "+i);
    }
    render(pixels,undo(painted).drawing.colors,null,false);
    assert.deepEqual(pixels,before);
  });

  test(scene.title+" / numbered paint matches every swatch through completion, preview and undo",async()=>{
    const render=printPlate(original,map,print,pattern), pixels=new Uint8ClampedArray(original.length);
    // Compare each tap with a fresh preview. A later repaint at completion
    // must never hide a swatch that was wrong during play.
    const preview=new Uint8ClampedArray(original.length);
    printPlate(original,map,print,pattern)(preview,pattern,null,true);
    let page={drawing:blank(scene),undo:[]},ink=print.inks[0];
    render(pixels,page.drawing.colors,ink,true);
    assert.equal(color(page,scene,"number",0,pattern.find(c=>c!==pattern[0])),page);
    for(let i=0;i<pattern.length;i++){
      const id=pattern.findIndex((color,k)=>ink===color&&!page.drawing.colors[k]);
      assert.ok(id>=0);
      page=color(page,scene,"number",id,ink);
      ink=nextInk(scene,page.drawing,ink);
      const bounds=render(pixels,page.drawing.colors,ink,true);
      const [x,y]=scene.labels[id].map(c=>Math.floor((c+margin)*width/side));
      assert.ok(bounds && x>=bounds.x && y>=bounds.y && x<bounds.x+bounds.width && y<bounds.y+bounds.height);
      const offset=(y*width+x)*4;
      assert.deepEqual(pixels.subarray(offset,offset+4),preview.subarray(offset,offset+4));
    }
    assert.ok(page.drawing.finished);
    assert.equal(Buffer.compare(Buffer.from(pixels.buffer),Buffer.from(preview.buffer)),0);
    render(pixels,page.drawing.colors,null,true);
    const completed=pixels.slice();
    // Inspect the actual rendered pixels. Shadows and glints can change
    // brightness, but the hue must come from this pane's palette button.
    const swatches=pattern.map(ink=>print.palette[ink].hex.slice(1).match(/../g).map(c=>parseInt(c,16)));
    for(let i=0;i<map.length;i++){
      const id=map[i],j=i*4;
      if(id===65535){
        if(pixels[j]||pixels[j+1]||pixels[j+2])assert.fail("Tinted lead at "+i);
        continue;
      }
      const [r,g,b]=swatches[id],lo=Math.min(r,g,b),span=Math.max(r,g,b)-lo;
      const a=pixels[j],d=pixels[j+1],e=pixels[j+2],floor=Math.min(a,d,e);
      const ratio=(Math.max(a,d,e)-floor)/span;
      if(ratio<.48 || ratio>1.08 ||
        Math.abs(a-floor-(r-lo)*ratio)>2 || Math.abs(d-floor-(g-lo)*ratio)>2 || Math.abs(e-floor-(b-lo)*ratio)>2)
        assert.fail("Unexpected hue for "+pattern[id]+" in pane "+id+" at "+i);
    }
    // Compare decoded colors so a different WebP encoder is harmless.
    const expected=await sharp(completed,{raw:{width,height:width,channels:4}}).resize(500).removeAlpha().raw().toBuffer();
    const thumbnail=await sharp(readFileSync(new URL(print.thumbnail))).removeAlpha().raw().toBuffer();
    assert.equal(expected.length,thumbnail.length);
    const difference=expected.reduce((sum,c,i)=>sum+Math.abs(c-thumbnail[i]),0);
    assert.ok(difference/expected.length<10);
    render(pixels,undo(page).drawing.colors,null,true);
    assert.ok(!pixels.every((channel,i)=>channel===completed[i]));
    render(pixels,page.drawing.colors,null,true);
    assert.deepEqual(pixels,completed);
  });

  if(scene.id==="into-the-ark")test("The peacock keeps all thirteen 7s compact at fit and readable up close",()=>{
    const tail=(zoom)=>numberMarkers(scene,blank(scene).colors,print.inks[6],pictureFrame(focus(110,590,zoom)))
      .filter(m=>pattern[m.i]===print.inks[6] && m.x<500*side/width-margin && m.y>954*side/width-margin);
    const small=tail(1);
    assert.equal(small.length,13);
    assert.ok(small.every(m=>m.scale<=.65));
    const close=tail(4);
    assert.ok(close.length>0);
    for(const m of close)assert.ok(m.scale*4>small.find(s=>s.i===m.i).scale);
  });

  if(scene.id==="the-altar")test("The Altar separates coals, smoke, flames and reflected light from their surroundings",()=>{
    const keys=pts=>pts.map(([x,y])=>pattern[point(x,y)]);
    assert.deepEqual(keys([[113,567],[130,563],[151,566],[97,581],[141,583]]),["rust","rust","rust","sand","sand"]);
    assert.deepEqual(keys([[1116,318],[831,704],[936,581],[970,613],[928,720],[973,740]]),
      ["linen","rust","clay","gold","linen","linen"]);
    assert.deepEqual(keys([[848,824],[882,867],[1027,815],[1058,840],[1091,796],[1157,832]]),
      ["gold","straw","gold","amber","gold","amber"]);
    assert.deepEqual(keys([[572,764],[600,796],[501,807],[445,812],[331,748],[300,833]]),
      ["ochre","ochre","wool","wool","pine","teal"]);
    assert.deepEqual(keys([[786,565],[815,565],[1119,1051],[1172,1051]]),Array(4).fill("lime"));
    assert.deepEqual(keys([[44,638],[764,539],[1185,593],[743,681],[782,1162],[638,1210]]),Array(6).fill("leaf"));
  });

  if(scene.id==="dry-ground")test("Dry Ground keeps the animal markings, shadows and riverbank separate",()=>{
    const keys=pts=>pts.map(([x,y])=>pattern[point(x,y)]);
    assert.deepEqual(keys([[840,546],[874,557],[752,509],[861,544],[945,565],[862,516]]),
      ["leaf","leaf","sapphire","sapphire","sapphire","straw"]);
    assert.deepEqual(keys([[879,154],[1130,203],[1123,175],[1100,224],[1054,231]]),["rose","rose","leaf","gold","lime"]);
    assert.deepEqual(keys([[1021,918],[1158,946],[829,781],[846,985],[970,1093],[1095,1194]]),
      ["honey","honey","linen","linen","linen","linen"]);
    for(const [x,y] of [[937,792],[1010,814],[1023,886],[570,689]])assert.equal(point(x,y),-1);
    assert.deepEqual(keys([[654,1025],[605,1067],[590,1080],[640,1063],[610,1085]]),
      ["ochre","sapphire","sapphire","sapphire","umber"]);
    assert.equal(point(1018,390),point(1018,447));
  });

  if(scene.id==="the-olive-leaf")test("The Olive Leaf confines the greens to the leaf and keeps the glints gold",()=>{
    const keys=pts=>pts.map(([x,y])=>pattern[point(x,y)]);
    assert.deepEqual(keys([[694,540],[719,502],[773,565],[750,598]]),["lime","leaf","leaf","leaf"]);
    assert.equal(pattern.filter(ink=>ink==="lime"||ink==="leaf").length,4);
    assert.deepEqual(keys([[457,517],[456,640],[398,654],[640,438],[50,1069]]),
      ["linen","coral","coral","gold","blue"]);
    assert.deepEqual(keys([[319,913],[339,935],[412,958],[441,977],[422,1009],[382,1068],[364,1111]]),
      Array(7).fill("gold"));
  });

  if(scene.id==="the-waiting")test("The Waiting keeps the dove and fleece pale and the floor shadows distinct",()=>{
    const keys=pts=>pts.map(([x,y])=>pattern[point(x,y)]);
    assert.deepEqual(keys([[201,568],[218,583],[258,611],[228,615],[355,615]]),
      ["wool","wool","wool","peach","teal"]);
    assert.deepEqual(keys([[625,567],[524,574],[564,578],[829,484],[875,485]]),Array(5).fill("linen"));
    assert.deepEqual(keys([[1078,670],[1114,671],[1148,671],[1058,743],[1105,743],[1151,743]]),
      ["clay","clay","clay","gold","gold","gold"]);
  });

  if(scene.id==="above-the-mountains")test("Above the Mountains keeps the two bolts pale, peaks violet and reflections gold",()=>{
    const keys=pts=>pts.map(([x,y])=>pattern[point(x,y)]);
    assert.deepEqual(keys([[90,350],[245,322],[48,401],[68,399],[133,402],[147,401],[223,403],[48,416],[880,665]]),
      ["haze","haze","peach","rose","coral","rose","wool","meadow","indigo"]);
    const reflections=keys([[299,704],[369,726],[342,743],[480,757],[490,782],[661,808],[543,829],
      [669,830],[701,842],[767,859],[988,877],[810,895],[998,903]]);
    assert.ok(reflections.every(ink=>["honey","gold","amber"].includes(ink)));
  });

  if(scene.id==="the-rising-waters")test("The Rising Waters keeps the bolt whole and the reflections gold",()=>{
    const keys=pts=>pts.map(([x,y])=>pattern[point(x,y)]);
    assert.equal(point(164,207),point(143,288));
    assert.deepEqual(keys([[164,207],[868,360],[896,324],[980,295],[921,336],[998,318]]),
      ["linen","sand","sand","sand","clay","leaf"]);
    assert.deepEqual(keys([[225,1076],[231,1087],[250,1093],[252,1080],[272,1089]]),Array(5).fill("rose"));
    const glints=keys([[429,789],[406,804],[435,824],[600,772],[614,791],[560,868],[509,894],[626,892],
      [612,910],[626,925],[678,937],[875,1003],[933,1015],[952,1030],[984,1041],[1060,1031],[1053,1064]]);
    assert.ok(glints.every(ink=>["honey","gold","amber"].includes(ink)));
  });

  if(scene.id==="into-the-ark")test("Into the Ark keeps feather eyes, macaw feathers and fox markings distinct",()=>{
    const centers=[[178,1193],[264,1170],[338,1146],[399,1128],[316,1196],[390,1102]];
    const rims=[[158,1206],[244,1180],[323,1158],[385,1139],[296,1208],[376,1107]];
    const feathers=[...centers,...rims].map(([x,y])=>point(x,y));
    assert.equal(new Set(feathers).size,12);
    assert.deepEqual(feathers.map(id=>pattern[id]),[...centers.map(()=>"blue"),...rims.map(()=>"gold")]);
    const keys=points=>points.map(([x,y])=>pattern[point(x,y)]);
    assert.deepEqual(keys([[297,215],[305,222],[403,273],[423,277]]),["rose","blue","rose","blue"]);
    assert.deepEqual(keys([[619,895],[645,865]]),["clay","linen"]);
    assert.deepEqual(keys([[731,540],[830,376],[951,410],[969,306]]),Array(4).fill("linen"));
  });

  if(scene.id==="building-the-ark")test("The plan has twelve cells and the siding follows individual planks",()=>{
    const plan=[[380,873],[477,894],[581,912],[675,926],
      [380,903],[477,919],[581,941],[675,955],[380,941],[477,953],[581,973],[675,991]];
    const cells=plan.map(([x,y])=>point(x,y));
    assert.equal(new Set([...cells,point(443,840)]).size,13);
    assert.deepEqual(cells.map(id=>pattern[id]),[
      "amber","sand","amber","sand","sand","amber","sand","amber","amber","sand","amber","sand"
    ]);
    function siding(x,top,bottom){
      const pieces=new Set();
      for(let y=top;y<=bottom;y++){
        const id=point(x,y);
        if(id!==-1)pieces.add(id);
      }
      assert.equal(pieces.size,9);
      return pieces;
    }
    // Only the topmost board spans both sampled columns.
    assert.equal(new Set([...siding(91,295,460),...siding(335,244,465)]).size,17);
    for(const [x,y] of [[517,320],[878,182],[1106,351],[906,564],[1091,583],[1156,690]]){
      assert.equal(pattern[point(x,y)],"peach");
    }
  });

  if(scene.id==="the-call")test("The Call keeps smoke, fires and clothing in their intended color families",()=>{
    assert.deepEqual([point(910,770),point(968,738),point(1123,721)].map(id=>pattern[id]),["rose","rose","rose"]);
    assert.equal(print.palette.rose.name,"flame");
    for(const id of [point(1096,595),point(1202,595)])assert.equal(pattern[id],"coral");
    for(const id of [point(167,370),point(118,456)])assert.equal(pattern[id],"pine");
    assert.equal(pattern[point(348,346)],"sand");
    assert.equal(pattern[point(374,267)],"linen");
  });

  if(scene.id==="the-covenant")test("number 1 paints only red in both bows, even before finishing",()=>{
    const render=printPlate(original,map,print,pattern), pixels=new Uint8ClampedArray(original.length);
    const red=print.inks[0];
    assert.equal(red,"rose");
    const partial=pattern.map(ink=>ink===red?red:null);
    render(pixels,partial,null,true);
    const redIds=new Set();
    for(let i=0;i<map.length;i++){
      const id=map[i],j=i*4;
      if(partial[id]){
        if(pixels[j]-Math.max(pixels[j+1],pixels[j+2])<70)assert.fail("Red missing at "+i);
        redIds.add(id);
      }else if(id!==65535 && (pixels[j]!==255 || pixels[j+1]!==255 || pixels[j+2]!==255)){
        assert.fail("Red spread beyond its band at "+i);
      }
    }
    assert.equal(redIds.size,13);
    assert.equal([...redIds].filter(id=>glass.muted.includes(id)).length,6);
    const done=pixels.slice();
    render(pixels,pattern,null,true);
    for(let i=0;i<map.length;i++)if(redIds.has(map[i])){
      for(let j=i*4;j<i*4+4;j++)if(pixels[j]!==done[j])assert.fail("Red shifted on completion");
    }
  });

  if(scene.id==="the-covenant")test("both bows have seven distinct reversed bands and cloud crossings split the glass",()=>{
    const spectrum=["rose","coral","gold","leaf","aqua","indigo","haze"];
    function sections(x){
      const ids=new Set();
      for(let y=0;y<345;y++){
        const pane=point(x,y);
        if(pane!==-1)ids.add(pane);
      }
      const pieces=[...ids];
      const begin=pieces.findIndex(i=>pattern[i]==="haze");
      const outer=pieces.slice(begin,begin+7);
      const innerStart=pieces.findIndex((v,i)=>i>begin+6 && pattern[v]==="rose");
      const inner=pieces.slice(innerStart,innerStart+7);
      assert.deepEqual(outer.map(i=>pattern[i]),spectrum.slice().reverse());
      assert.deepEqual(inner.map(i=>pattern[i]),spectrum);
      return outer.concat(inner);
    }
    assert.equal(new Set([354,527,731,884].flatMap(sections)).size,56);
  });
}
