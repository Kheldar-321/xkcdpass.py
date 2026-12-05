import {parseWords,combineWords,generate,templates,eligibleWords,generateCustom} from "./generator.mjs";
const $=id=>document.getElementById(id);
const key="xkcdpass.custom.v1";
let custom=[],importedFiles=[];
const base={original:[],expanded:[]};

try {
 const saved=localStorage.getItem(key);
 if(saved!==null){
  // Earlier versions stored a plain word list under the same key.
  const remembered=saved.startsWith("{")?JSON.parse(saved):{words:saved,files:[]};
  custom=parseWords(remembered.words);
  importedFiles=remembered.files.filter(name=>typeof name==="string");
  $("remember").checked=true;
 }
} catch {}

function persist(){
 try {
  if($("remember").checked){
   localStorage.setItem(key,JSON.stringify({words:custom.join("\n"),files:importedFiles}));
  } else {
   localStorage.removeItem(key);
  }
 } catch {
  $("import-status").textContent="Browser storage unavailable.";
 }
}

function active(){
 const source=$("source").value;
 if(source==="custom")return custom;
 if(source==="expanded-personal")return combineWords(base.expanded,custom);
 if(source==="original-personal")return combineWords(base.original,custom);
 return base[source];
}
let settings={length:32,numbers:true,symbols:true};
function passwordRow(result){
 const row=document.createElement("div"),code=document.createElement("code"),copy=document.createElement("button");
 row.className="password-row";code.textContent=result.password;copy.type="button";copy.className="copy-icon";copy.setAttribute("aria-label","Copy");copy.title="Copy password";copy.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="8" y="3" width="12" height="14" rx="2"/><path d="M16 17v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2"/></svg>';
 copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(result.password);copy.setAttribute("aria-label","Copied");copy.title="Copied";copy.classList.add("copied");}catch{copy.setAttribute("aria-label","Copy failed");copy.title="Copy failed";copy.classList.remove("copied");}});
 row.append(copy,code);return row;
}
const strengthTargets={moderate:50,strong:64};

function panelHeading(title,refresh){
 const heading=document.createElement("h2");
 const button=document.createElement("button");
 button.type="button";
 button.className="refresh-icon";
 button.setAttribute("aria-label","Refresh "+title);
 button.title="Refresh "+title;
 button.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4v5h-5M4 13a8 8 0 0 0 15 3M20 9A8 8 0 0 0 5 8"/></svg>';
 button.addEventListener("click",refresh);
 heading.append(title,button);
 return heading;
}

function formatRange(values,decimals=0){
 const min=Math.min(...values).toFixed(decimals);
 const max=Math.max(...values).toFixed(decimals);
 return min===max?min:min+"–"+max;
}

function showResults(container,results){
 const lengths=results.map(result=>result.password.length);
 const entropy=results.map(result=>result.entropy);
 const lowest=Math.min(...entropy);
 const rating=lowest>=strengthTargets.strong?"Strong":lowest>=strengthTargets.moderate?"Moderate":"Weak";

 const summary=document.createElement("div");
 summary.className="password-stats";
 summary.innerHTML='<div class="stats-overview"><span>Strength <strong class="strength-badge"></strong></span><details><summary>Details</summary><p>Length <strong class="stats-length"></strong> characters</p><p>Estimated strength <strong class="stats-known"></strong> assuming someone knows how it was generated.</p></details></div>';
 const strength=summary.querySelector(".strength-badge");
 strength.textContent=rating;
 strength.dataset.rating=rating.toLowerCase();
 summary.querySelector("details").open=container.querySelector("details")?.open??false;
 summary.querySelector(".stats-length").textContent=formatRange(lengths);
 summary.querySelector(".stats-known").textContent=formatRange(entropy,1)+" bits";
 container.replaceChildren(...results.map(passwordRow),summary);
}
function customPanel(){
 const panel=document.createElement("article");panel.id="custom-random";panel.className="wide-panel";
 panel.innerHTML='<div class="random-controls"><label for="random-length">Password length: <output id="random-length-value" for="random-length"></output> characters</label><input id="random-length" type="range" min="8" max="128" step="1"><label><input id="random-numbers" type="checkbox"> Include numbers</label><label><input id="random-symbols" type="checkbox"> Include symbols</label></div><div class="password-list random-results" role="group" aria-label="Custom random passwords"></div>';
 const length=panel.querySelector("#random-length"),value=panel.querySelector("#random-length-value"),numbers=panel.querySelector("#random-numbers"),symbols=panel.querySelector("#random-symbols"),results=panel.querySelector(".random-results");
 length.value=settings.length;value.textContent=length.value;numbers.checked=settings.numbers;symbols.checked=settings.symbols;
 function refresh(){settings={length:Number(length.value),numbers:numbers.checked,symbols:symbols.checked};value.textContent=length.value;showResults(results,Array.from({length:5},()=>generateCustom(settings.length,settings.numbers,settings.symbols)));}
 length.addEventListener("input",()=>{value.textContent=length.value;});length.addEventListener("change",refresh);numbers.addEventListener("change",refresh);symbols.addEventListener("change",refresh);panel.prepend(panelHeading("Custom Random Password Generator",refresh));refresh();return panel;
}
function render(){
 const words=active();
 const sourceLabel=$("source").selectedOptions[0].textContent;
 $("status").textContent=sourceLabel+" · "+words.length+" unique active words.";
 $("imported-files").textContent=custom.length+" personal words"+(importedFiles.length?" from "+importedFiles.join(", "):"")+".";
 $("imported-files").hidden=custom.length===0;
 $("personal-source-hint").hidden=custom.length===0||!Object.hasOwn(base,$("source").value);
 $("panels").replaceChildren();
 for(const format of ["STD","ALT","WSE","STR","ALNUM64","ASCII64","ASCII128"]){
  if(format==="ALNUM64")$("panels").append(customPanel());
  const panel=document.createElement("article");
  const list=document.createElement("div");
  list.className="password-list";
  function refresh(){
   try {
    showResults(list,Array.from({length:templates[format]?10:5},()=>generate(format,words)));
   } catch(e) {
    list.textContent=e.message;
   }
  }
  panel.append(panelHeading(format,refresh));
  if(format==="ASCII128")panel.className="wide-panel";
  if(templates[format]){const count=eligibleWords(words,templates[format]).length;const info=document.createElement("p");info.textContent=count+" eligible words"+(count<1000?" — small pool; reduced security":"");panel.append(info);}
  refresh();
  panel.append(list);
  $("panels").append(panel);
 }
}
$("generate").onclick=render;$("source").onchange=render;
$("import").onchange=async event=>{
 const input=event.currentTarget;
 const files=[...input.files];
 if(!files.length)return;
 input.disabled=true;
 $("clear").disabled=true;
 $("import-status").textContent="";
 try {
  let incoming=[];
  for(const file of files){
   if(file.size>10000000)throw new Error(file.name+" exceeds 10 MB.");
   const words=parseWords(await file.text());
   if(!words.length)throw new Error(file.name+" has no usable words.");
   incoming=combineWords(incoming,words);
  }
  custom=combineWords(custom,incoming);
  importedFiles=[...new Set([...importedFiles,...files.map(file=>file.name)])];
  render();
  persist();
 } catch(error){
  $("import-status").textContent=error.message;
 } finally {
  input.value="";
  input.disabled=false;
  $("clear").disabled=false;
 }
};
$("remember").onchange=persist;
$("clear").onclick=()=>{
 custom=[];
 importedFiles=[];
 $("import-status").textContent="";
 render();
 persist();
};
$("export").onclick=()=>{const url=URL.createObjectURL(new Blob([active().join("\n")+"\n"],{type:"text/plain"}));const a=document.createElement("a");a.href=url;a.download="xkcdpass-active.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$("theme").onclick=()=>{document.body.className=document.body.className==="dark"?"light":"dark";};
try{for(const [name,path] of [["original","../xkcdpass.txt"],["expanded","../xkcdpass-expanded.txt"]]){const r=await fetch(path);if(!r.ok)throw new Error("Dictionary download failed");base[name]=parseWords(await r.text());}render();}catch(e){render();$("status").textContent+=" "+e.message+"; import a local list to continue.";}
