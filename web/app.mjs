import {parseWords,combineWords,generate,templates,eligibleWords} from "./generator.mjs";
const $=id=>document.getElementById(id);
const key="xkcdpass.custom.v1";
let custom=[],base={original:[],expanded:[]},ready=false;
try{const saved=localStorage.getItem(key);if(saved!==null){custom=parseWords(saved);$("remember").checked=true;}}catch{}
function persist(){try{if($("remember").checked)localStorage.setItem(key,custom.join("\n"));else localStorage.removeItem(key);}catch{$("status").textContent+=" Browser storage unavailable.";}}
function active(){return combineWords(base[$("source").value]||[],custom);}
function render(){
 const words=active();$("status").textContent=words.length+" unique active words; "+custom.length+" personal words.";
 $("panels").replaceChildren();
 for(const format of ["STD","ALT","WSE","STR","ALNUM64","ASCII64","ASCII128"]){
  const panel=document.createElement("article"),h=document.createElement("h2");h.textContent=format;panel.append(h);
  if(templates[format]){const count=eligibleWords(words,templates[format]).length;const info=document.createElement("p");info.textContent=count+" eligible words"+(count<1000?" — small pool; reduced security":"");panel.append(info);}
  for(let i=0;i<10;i++){try{const result=generate(format,words),row=document.createElement("div"),code=document.createElement("code"),copy=document.createElement("button");code.textContent=result.password;code.title=result.entropy.toFixed(1)+" estimated bits";copy.textContent="Copy";copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(result.password);copy.textContent="Copied";}catch{copy.textContent="Copy failed";}});const bits=document.createElement("small");bits.textContent=result.entropy.toFixed(1)+" bits";row.append(code,bits,copy);panel.append(row);}catch(e){const p=document.createElement("p");p.textContent=e.message;panel.append(p);break;}}
  $("panels").append(panel);
 }
}
$("generate").onclick=render;$("source").onchange=render;
$("import").onchange=async()=>{try{let incoming=[];for(const f of $("import").files){if(f.size>10000000)throw new Error("File exceeds 10 MB");incoming=combineWords(incoming,parseWords(await f.text()));}custom=combineWords(custom,incoming);render();persist();}catch(e){$("status").textContent=e.message;}finally{$("import").value="";}};
$("remember").onchange=persist;$("clear").onclick=()=>{custom=[];render();persist();};
$("export").onclick=()=>{const url=URL.createObjectURL(new Blob([active().join("\n")+"\n"],{type:"text/plain"}));const a=document.createElement("a");a.href=url;a.download="xkcdpass-active.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$("theme").onclick=()=>{document.body.className=document.body.className==="dark"?"light":"dark";};
try{for(const [name,path] of [["original","../xkcdpass.txt"],["expanded","../xkcdpass-expanded.txt"]]){const r=await fetch(path);if(!r.ok)throw new Error("Dictionary download failed");base[name]=parseWords(await r.text());}ready=true;render();}catch(e){render();$("status").textContent+=" "+e.message+"; import a local list to continue.";}
