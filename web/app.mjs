import {parseWords,combineWords,generate,templates,eligibleWords,generateCustom} from "./generator.mjs";
const $=id=>document.getElementById(id);
const key="xkcdpass.custom.v1";
let custom=[],base={original:[],expanded:[]},ready=false;
try{const saved=localStorage.getItem(key);if(saved!==null){custom=parseWords(saved);$("remember").checked=true;}}catch{}
function persist(){try{if($("remember").checked)localStorage.setItem(key,custom.join("\n"));else localStorage.removeItem(key);}catch{$("status").textContent+=" Browser storage unavailable.";}}
function active(){return combineWords(base[$("source").value]||[],custom);}
let settings={length:32,numbers:true,symbols:true};
function passwordRow(result){
 const row=document.createElement("div"),code=document.createElement("code"),copy=document.createElement("button");
 row.className="password-row";code.textContent=result.password;code.title=result.entropy.toFixed(1)+" estimated bits";copy.type="button";copy.className="copy-icon";copy.setAttribute("aria-label","Copy");copy.title="Copy password";copy.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="8" y="3" width="12" height="14" rx="2"/><path d="M16 17v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2"/></svg>';
 copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(result.password);copy.setAttribute("aria-label","Copied");copy.title="Copied";copy.classList.add("copied");}catch{copy.setAttribute("aria-label","Copy failed");copy.title="Copy failed";copy.classList.remove("copied");}});
 row.append(copy,code);return row;
}
function showResults(container, results){
 const entropy=results.map(result=>result.entropy);
 const min=Math.min(...entropy).toFixed(1);
 const max=Math.max(...entropy).toFixed(1);
 const summary=document.createElement("small");
 summary.className="entropy-summary";
 summary.textContent="Estimated entropy: "+(min===max?min:min+"–"+max)+" bits";
 container.replaceChildren(...results.map(passwordRow),summary);
}
function customPanel(){
 const panel=document.createElement("article");panel.id="custom-random";panel.className="wide-panel";
 panel.innerHTML='<h2>Custom Random Password Generator</h2><div class="random-controls"><label for="random-length">Password length: <output id="random-length-value" for="random-length"></output> characters</label><input id="random-length" type="range" min="8" max="128" step="1"><label><input id="random-numbers" type="checkbox"> Include numbers</label><label><input id="random-symbols" type="checkbox"> Include symbols</label><button id="random-refresh" type="button">Refresh Passwords</button></div><div class="password-list random-results" role="group" aria-label="Custom random passwords"></div>';
 const length=panel.querySelector("#random-length"),value=panel.querySelector("#random-length-value"),numbers=panel.querySelector("#random-numbers"),symbols=panel.querySelector("#random-symbols"),results=panel.querySelector(".random-results");
 length.value=settings.length;value.textContent=length.value;numbers.checked=settings.numbers;symbols.checked=settings.symbols;
 function refresh(){settings={length:Number(length.value),numbers:numbers.checked,symbols:symbols.checked};value.textContent=length.value;showResults(results,Array.from({length:5},()=>generateCustom(settings.length,settings.numbers,settings.symbols)));}
 length.addEventListener("input",()=>{value.textContent=length.value;});length.addEventListener("change",refresh);numbers.addEventListener("change",refresh);symbols.addEventListener("change",refresh);panel.querySelector("#random-refresh").addEventListener("click",refresh);refresh();return panel;
}
function render(){
 const words=active();$("status").textContent=words.length+" unique active words; "+custom.length+" personal words.";
 $("panels").replaceChildren();
 for(const format of ["STD","ALT","WSE","STR","ALNUM64","ASCII64","ASCII128"]){
  if(format==="ALNUM64")$("panels").append(customPanel());
  const panel=document.createElement("article"),h=document.createElement("h2");h.textContent=format;panel.append(h);
  if(format==="ASCII128")panel.className="wide-panel";
  if(templates[format]){const count=eligibleWords(words,templates[format]).length;const info=document.createElement("p");info.textContent=count+" eligible words"+(count<1000?" — small pool; reduced security":"");panel.append(info);}
  const list=document.createElement("div");
  list.className="password-list";
  try {
   showResults(list,Array.from({length:templates[format]?10:5},()=>generate(format,words)));
  } catch(e) {
   list.textContent=e.message;
  }
  panel.append(list);
  $("panels").append(panel);
 }
}
$("generate").onclick=render;$("source").onchange=render;
$("import").onchange=async()=>{try{let incoming=[];for(const f of $("import").files){if(f.size>10000000)throw new Error("File exceeds 10 MB");incoming=combineWords(incoming,parseWords(await f.text()));}custom=combineWords(custom,incoming);render();persist();}catch(e){$("status").textContent=e.message;}finally{$("import").value="";}};
$("remember").onchange=persist;$("clear").onclick=()=>{custom=[];render();persist();};
$("export").onclick=()=>{const url=URL.createObjectURL(new Blob([active().join("\n")+"\n"],{type:"text/plain"}));const a=document.createElement("a");a.href=url;a.download="xkcdpass-active.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$("theme").onclick=()=>{document.body.className=document.body.className==="dark"?"light":"dark";};
try{for(const [name,path] of [["original","../xkcdpass.txt"],["expanded","../xkcdpass-expanded.txt"]]){const r=await fetch(path);if(!r.ok)throw new Error("Dictionary download failed");base[name]=parseWords(await r.text());}ready=true;render();}catch(e){render();$("status").textContent+=" "+e.message+"; import a local list to continue.";}
