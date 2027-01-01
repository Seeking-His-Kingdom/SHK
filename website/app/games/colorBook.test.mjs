import test from "node:test";
import assert from "node:assert/strict";
import { inks, paletteFor, swatch, side, margin } from "./colorArt.ts";
import { available, blank, collections, color, fillZoom, fit, focus, nextInk, noah, pageKey, pagePalette, pictureFrame, pinchPicture, progress, restore, stepInk, swatchText, undo, zoomLimit, zoomPicture } from "./colorFixtures.mjs";
import { previews } from "./previews.ts";
import { parseCitation } from "../shared/scripture/citation.ts";
import { days } from "./creationDays.ts";

const scenes=collections[0].pictures;
const playable = collections.flatMap(c=>c.pictures);
const eden = collections.find(c=>c.id==="eden");

test("numbers and check marks contrast with each scene's actual palette",()=>{
  const luminance=hex=>{
    const [r,g,b]=hex.slice(1).match(/../g).map(pair=>parseInt(pair,16)/255)
      .map(x=>x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  };
  for (const scene of playable) for (const ink of paletteFor(scene)) {
    const hex=swatch(scene,ink).hex;
    const bg=luminance(hex), fg=luminance(swatchText(hex));
    assert.ok((Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)>=4.5,scene.title+" "+ink);
  }
});

test("The Garden of Eden keeps Scripture, palettes and progress separate for each picture and mode",()=>{
  const [first,second,third,fourth,fifth,sixth,seventh,eighth,ninth]=eden.pictures;
  assert.deepEqual(eden.pictures.map(s=>[s.title,s.reference]),[
    ["The Breath of Life","Genesis 2:4–7"],
    ["The Garden of Eden","Genesis 2:8–17"],
    ["Naming the Animals","Genesis 2:18–20"],
    ["The First Meeting","Genesis 2:21–25"],
    ["The Temptation","Genesis 3:1–5"],
    ["Open Eyes","Genesis 3:6–7"],
    ["Hiding Among the Trees","Genesis 3:8–13"],
    ["The Curse","Genesis 3:14–19"],
    ["East of Eden","Genesis 3:20–24"],
  ]);
  assert.equal(eden.cover,eden.pictures[5]);
  assert.equal(pageKey(eden,first,"number"),"shk.bible-in-color.v1.eden.breath-of-life.number");
  const keys=new Set();
  for (const scene of eden.pictures) {
    assert.ok(parseCitation(scene.reference,"KJV"));
    assert.equal(scene.paper,true);
    assert.deepEqual(Object.keys(scene.palette),inks);
    for (const mode of ["number","free"]) keys.add(pageKey(eden,scene,mode));
  }
  assert.equal(keys.size,2*eden.pictures.length);
  assert.equal(eden.reference,"Genesis 2:4–3:24");
  assert.equal(pageKey(eden,fifth,"number"),"shk.bible-in-color.v1.eden.the-temptation.number");
  assert.equal(pageKey(eden,sixth,"free"),"shk.bible-in-color.v1.eden.open-eyes.free");
  assert.equal(pageKey(eden,seventh,"number"),"shk.bible-in-color.v1.eden.hiding-among-the-trees.number");
  assert.deepEqual(eden.pictures.map(s=>s.label),Array.from({length:9},(_,i)=>"Picture "+(i+1)));
  assert.equal(pageKey(eden,eighth,"free"),"shk.bible-in-color.v1.eden.the-curse.free");
  assert.equal(pageKey(eden,ninth,"number"),"shk.bible-in-color.v1.eden.east-of-eden.number");
  const exile=color({drawing:blank(ninth),undo:[]},ninth,"number",0,ninth.pattern[0]).drawing;
  const thorns=color({drawing:blank(eighth),undo:[]},eighth,"free",0,"rose").drawing;
  const hidden=color({drawing:blank(seventh),undo:[]},seventh,"number",0,seventh.pattern[0]).drawing;
  const eyes=color({drawing:blank(sixth),undo:[]},sixth,"free",0,"rose").drawing;
  const dawn=color({drawing:blank(fourth),undo:[]},fourth,"free",0,"blue").drawing;
  const numbered=color({drawing:blank(third),undo:[]},third,"number",0,third.pattern[0]).drawing;
  const drawing=color({drawing:blank(second),undo:[]},second,"free",0,"gold").drawing;
  const book={
    [pageKey(eden,ninth,"number")]:restore(ninth,"number",JSON.stringify(exile)),
    [pageKey(eden,eighth,"free")]:restore(eighth,"free",JSON.stringify(thorns)),
    [pageKey(eden,seventh,"number")]:restore(seventh,"number",JSON.stringify(hidden)),
    [pageKey(eden,sixth,"free")]:restore(sixth,"free",JSON.stringify(eyes)),
    [pageKey(eden,first,"number")]:{colors:first.pattern,finished:true},
    [pageKey(eden,third,"number")]:restore(third,"number",JSON.stringify(numbered)),
    [pageKey(eden,fifth,"number")]:restore(fifth,"number",JSON.stringify({colors:fifth.pattern})),
    [pageKey(eden,fourth,"free")]:restore(fourth,"free",JSON.stringify(dawn)),
    [pageKey(eden,second,"free")]:restore(second,"free",JSON.stringify(drawing)),
  };
  assert.deepEqual(progress(eden,book,"free"),["empty","started","empty","started","empty","started","empty","started","empty"]);
  assert.deepEqual(progress(eden,book,"number"),["finished","empty","started","empty","finished","empty","started","empty","started"]);
  assert.ok(progress(collections[0],book,"free").every(state=>state==="empty"));
});

test("Bible in Color opens in Miscellaneous and follows the seven Genesis passages in order", () => {
  assert.equal(previews.color.parent_id,"misc-games");
  assert.equal(previews.color.url,"/games/bible-in-color");
  assert.deepEqual(scenes.map(s=>s.reference),days.map(d=>d.reference));
  for (const scene of scenes) assert.ok(parseCitation(scene.reference,"KJV"));
});

test("every shape has one numbered target, with non-overlapping centers and a reachable palette color", () => {
  for (const scene of playable) {
    assert.equal(scene.pattern.length,scene.labels.length);
    if (!scene.engraving) assert.deepEqual(scene.layers.filter(l=>l.area!==undefined).map(l=>l.area),scene.pattern.map((_,i)=>i));
    scene.labels.forEach(([x,y],i)=>{
      assert.ok(paletteFor(scene).includes(scene.pattern[i]));
      assert.ok(x>=-margin && y>=-margin && x<side-margin && y<side-margin);
      for (const [a,b] of scene.labels.slice(0,i)) {
        assert.ok(Math.hypot(x-a,y-b)>=19,scene.label+", area "+i);
      }
    });
  }
});

test("all playable numbered drawings can be finished using the suggested color and Find", () => {
  for (const scene of playable) {
    let page={drawing:blank(scene),undo:[]};
    let brush=inks[0];
    for (let step=0;step<scene.pattern.length;step++) {
      brush=nextInk(scene,page.drawing,brush);
      assert.ok(available(scene,page.drawing,brush)>0);
      const i=scene.pattern.findIndex((ink,n)=>ink===brush && !page.drawing.colors[n]);
      assert.equal(color(page,scene,"number",i,inks.find(c=>c!==brush)),page);
      assert.equal(page.drawing.finished,false);
      page=color(page,scene,"number",i,brush);
      assert.equal(color(page,scene,"number",i,null),page);
    }
    assert.equal(page.drawing.finished,true);
    assert.deepEqual(page.drawing.colors,scene.pattern);
    assert.deepEqual(restore(scene,"number",JSON.stringify(page.drawing)),page.drawing);
  }
});

test("free painting supports repaint, erasing, undo and finishing a partially colored picture", () => {
  const scene=scenes[0];
  const fresh={drawing:blank(scene),undo:[]};
  const first=color(fresh,scene,"free",0,"pine");
  const second=color(first,scene,"free",0,"rose");
  assert.equal(second.drawing.colors[0],"rose");
  assert.deepEqual(undo(second),first);
  assert.deepEqual(color(second,scene,"free",0,null).drawing,fresh.drawing);
  assert.equal(color(first,scene,"free",-1,"aqua"),first);
  const done={...first.drawing,finished:true};
  assert.deepEqual(restore(scene,"free",JSON.stringify(done)),done);
  assert.deepEqual(restore(scene,"number",JSON.stringify(done)),fresh.drawing);
  assert.deepEqual(restore(scene,"free","corrupt"),fresh.drawing);
  assert.deepEqual(restore(scene,"free",'{"colors":[]}'),fresh.drawing);
});

test("fullscreen grows into unused space without stretching, then fills the stage",()=>{
  const center=side/2-margin;
  for(const aspect of [1, 393/744, 852/274, 1/3, 4/3, 16/9, 32/9]) {
    assert.deepEqual(pictureFrame(fit,aspect),{...fit,width:side,height:side});
    const fill=fillZoom(aspect);
    assert.ok(fill>=aspect && fill>=1/aspect);
    for(const zoom of [1.25,1.5,1.75,2,fill,4,12]) {
      const frame=pictureFrame(focus(center,center,zoom),aspect);
      assert.equal(frame.zoom,zoom);
      const displayWidth=Math.min(zoom,Math.max(1,aspect));
      const displayHeight=Math.min(zoom,Math.max(1,1/aspect));
      assert.ok(Math.abs(frame.width/frame.height-displayWidth/displayHeight)<1e-8);
      assert.ok(Math.abs(Math.min(frame.width,frame.height)-side/zoom)<1e-8);
      assert.ok(Math.abs(frame.x+frame.width/2-center)<1e-8);
      assert.ok(Math.abs(frame.y+frame.height/2-center)<1e-8);
      const start=pictureFrame(focus(-margin,-margin,zoom),aspect);
      const end=pictureFrame(focus(side-margin,side-margin,zoom),aspect);
      assert.equal(start.x,-margin);
      assert.equal(start.y,-margin);
      assert.ok(Math.abs(end.x+end.width-(side-margin))<1e-8);
      assert.ok(Math.abs(end.y+end.height-(side-margin))<1e-8);
    }
  }
});

test("wheel zoom keeps the picture point at the pointer across fit and rectangular views",()=>{
  const scene=scenes[0];
  for(const aspect of [1,1.5,1/1.5,2.21,1/2.21]) {
    const dx=aspect>1 ? 0 : -.22;
    const dy=aspect<1 ? 0 : .18;
    const atPointer=view=>{
      const frame=pictureFrame(view,aspect);
      return [frame.x+frame.width/2+dx*side/frame.zoom,frame.y+frame.height/2+dy*side/frame.zoom];
    };
    const [x,y]=atPointer(fit);
    let view=fit;
    for(const direction of [1,1,1,1,1,1,-1,-1,-1,-1,-1,-1]){
      view=zoomPicture(scene,view,aspect,direction,dx,dy);
      const [u,v]=atPointer(view);
      assert.ok(Math.hypot(x-u,y-v)<1e-7);
    }
    assert.deepEqual(view,fit);
  }
});

test("a pinch keeps the chosen detail between the fingers as they move together or apart",()=>{
  const scene=scenes[0];
  const start={x:.08,y:-.09,distance:100}, end={x:.14,y:-.04,distance:217};
  for(const aspect of [1,1.6,1/1.6]){
    const point=(view,p)=>{
      const f=pictureFrame(view,aspect);
      return [f.x+f.width/2+p.x*side/view.zoom,f.y+f.height/2+p.y*side/view.zoom];
    };
    const zoomed=pinchPicture(scene,fit,aspect,start,end);
    assert.equal(zoomed.zoom,2.17);
    const [x,y]=point(fit,start),[u,v]=point(zoomed,end);
    assert.ok(Math.hypot(x-u,y-v)<1e-7);
    assert.deepEqual(pinchPicture(scene,zoomed,aspect,end,start),fit);
    assert.equal(zoomPicture(scene,zoomed,aspect,1).zoom,2.5);
    assert.equal(zoomPicture(scene,zoomed,aspect,-1).zoom,2);
  }
});

test("pinching respects picture limits, including a collapsed finger span",()=>{
  const p={x:0,y:0,distance:0},near={...p,distance:10},far={...p,distance:850};
  for(const scene of [scenes[0],noah.pictures[0]])for(const aspect of [1,5,.4]){
    const large=pinchPicture(scene,fit,aspect,near,far);
    assert.equal(large.zoom,zoomLimit(scene,aspect));
    assert.deepEqual(pinchPicture(scene,large,aspect,far,p),fit);
    assert.deepEqual(pinchPicture(scene,large,aspect,p,near),large);
  }
});

test("wheel and button zoom use gradual, reversible stops at every aspect ratio",()=>{
  const scene=scenes[0];
  // Before the width fills, only the vertical axis can move.
  const wide=pictureFrame(zoomPicture(scene,fit,2.5,1,.4,-.2),2.5);
  assert.equal(wide.x,-margin);
  assert.equal(wide.width,side);
  assert.ok(Math.abs(wide.y+wide.height*.3-(side*.3-margin))<1e-7);
  const steps=[1,1.25,1.5,1.75,2,2.5,3,3.5,4];
  for(const aspect of [1,.4,2.35,3.8]) {
    let view=fit;
    for(const direction of [1,-1]){
      for(const zoom of direction>0 ? steps.slice(1) : steps.slice(0,-1).reverse()){
        view=zoomPicture(scene,view,aspect,direction,.47,-.48);
        assert.equal(view.zoom,zoom);
        const frame=pictureFrame(view,aspect);
        assert.ok(frame.x>=-margin && frame.y>=-margin);
        assert.ok(frame.x+frame.width<=side-margin && frame.y+frame.height<=side-margin);
      }
      assert.deepEqual(zoomPicture(scene,view,aspect,direction),view);
    }
  }
});

test("picture numbers are consecutive and stable while Free Color keeps all swatches",()=>{
  for(const story of [...collections,noah]) for(const scene of story.pictures) {
    const inks=pagePalette(scene,"number");
    assert.deepEqual(pagePalette(scene,"free"),paletteFor(scene));
    assert.deepEqual(inks,paletteFor(scene).filter(c=>scene.pattern.includes(c)));
    assert.equal(inks.length,story.totals[scene.id].colors);
    const numbers=scene.pattern.map(c=>inks.indexOf(c)+1);
    assert.deepEqual([...new Set(numbers)].sort((a,b)=>a-b),inks.map((_,i)=>i+1));
    const saved=scene.pattern.map(c=>c===inks[0] ? c : null);
    const restored=restore(scene,"number",JSON.stringify({colors:saved}));
    assert.deepEqual(restored.colors,saved);
    assert.equal(nextInk(scene,restored,inks[0]),inks[1]);
    assert.deepEqual(pagePalette(scene,"number"),inks);
  }
});

test("color arrows wrap and skip finished and unused numbers only in Color by Number",()=>{
  const scene=scenes[2];
  const palette=paletteFor(scene);
  const used=palette.filter(ink=>scene.pattern.includes(ink));
  assert.ok(used.length<palette.length);
  const drawing=blank(scene);
  assert.equal(stepInk(scene,drawing,"free",palette[0],-1),palette.at(-1));
  assert.equal(stepInk(scene,drawing,"free",palette.at(-1),1),palette[0]);
  assert.equal(stepInk(scene,drawing,"number",used[0],-1),used.at(-1));
  assert.equal(stepInk(scene,drawing,"number",used.at(-1),1),used[0]);
  drawing.colors=scene.pattern.map(c=>c===used[1] ? c : null);
  assert.equal(stepInk(scene,drawing,"number",used[0],1),used[2]);
  assert.equal(stepInk(scene,drawing,"number",used[2],-1),used[0]);
  drawing.colors=scene.pattern.map(c=>c===used[2] ? null : c);
  assert.equal(stepInk(scene,drawing,"number",used[2],1),used[2]);
});

test("the zoomed view reaches the four corners and keeps every number visible when centered", () => {
  for (const {labels} of playable) for (const [x,y] of labels) {
    assert.deepEqual(focus(x,y,1),fit);
    for (const zoom of [2,3,4]) {
      const view=focus(x,y,zoom);
      for (const [start,point] of [[view.x,x],[view.y,y]]) {
        assert.ok(start>=-margin && start+side/zoom<=side-margin);
        assert.ok(point>=start+10 && point<=start+side/zoom-10);
      }
    }
  }
});

test("Collections follow Bible order and Creation keeps the original seven illustrations and save keys",()=>{
  assert.deepEqual(collections.map(c=>c.id),["creation","eden","cain-and-abel"]);
  const creation=collections[0];
  assert.equal(creation.pictures.length,7);
  assert.equal(creation.cover,creation.pictures[6]);
  for (const [i,scene] of creation.pictures.entries()) {
    assert.equal(scene.label,"Day "+(i+1));
    assert.equal(scene.reference,days[i].reference);
    for (const mode of ["number","free"]) {
      assert.equal(pageKey(creation,scene,mode),"shk.bible-in-color.v1."+(i+1)+"."+mode);
    }
  }
});

test("Eden drawings saved during art review still open in the collection in either mode",()=>{
  const original = [
    ["breath-of-life",95],["garden-of-eden",165],["naming-the-animals",130],
    ["the-first-meeting",164],["the-temptation",144],["open-eyes",160],
    ["hiding-among-the-trees",169],["the-curse",102],["east-of-eden",124],
  ];
  for (const [i,[id,count]] of original.entries()) {
    const picture=eden.pictures[i];
    for (const mode of ["free","number"]) {
      const key="shk.bible-in-color.v1.eden."+id+"."+mode;
      assert.equal(pageKey(eden,picture,mode),key);
      const colors=Array(count).fill(null);
      colors[0]=mode==="number" ? picture.pattern[0] : "teal";
      const saved={colors,finished:false};
      assert.deepEqual(restore(picture,mode,JSON.stringify(saved)),saved);
    }
  }
});

test("progress stays separate by collection and mode and follows pictures when reordered",()=>{
  const creation=collections[0];
  const [a,b]=creation.pictures;
  const other={...creation,id:"test",pictures:[a,b]};
  const book={
    [pageKey(creation,a,"free")]:{colors:["rose",...a.pattern.slice(1)],finished:true},
    [pageKey(creation,b,"free")]:{colors:["blue",...blank(b).colors.slice(1)],finished:false},
    [pageKey(creation,b,"number")]:{colors:b.pattern,finished:true}
  };
  assert.deepEqual(progress(creation,book,"free").slice(0,3),["finished","started","empty"]);
  assert.deepEqual(progress(creation,book,"number").slice(0,2),["empty","finished"]);
  assert.deepEqual(progress(other,book,"free"),["empty","empty"]);
  assert.deepEqual(progress({...creation,pictures:[b,a]},book,"free"),["started","finished"]);
});
