import {parseWords,combineWords,generate,templates,generateCustom} from "./generator.mjs";
const $=id=>document.getElementById(id);
const key="xkcdpass.custom.v1";
const passwordsPerSection=5;
const sectionLabels={
 STD:{title:"Standard",description:"Standard recommended strength"},
 ALT:{title:"Alternate",description:"Alternate format (no delimiters)"},
 WSE:{title:"Windows Server Essentials",description:"Compliant with Windows Server Essentials length and complexity rules"},
 STR:{title:"Strict 56bit",description:"Minimum 56 bits of entropy, even if attacker knows the scheme"},
 ALNUM64:{title:"64 Alpha Numeric Chars",description:"64 random digits and uppercase and lowercase letters"},
 ASCII64:{title:"64 ASCII Chars",description:"64 random ASCII characters"},
 ASCII128:{title:"128 ASCII Chars",description:"128 random ASCII characters"},
};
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

function showResults(container,results){
 const blind=results.map(result=>result.blindEntropy);
 const min=Math.round(Math.min(...blind));
 const max=Math.round(Math.max(...blind));
 const avg=Math.round(blind.reduce((sum,bits)=>sum+bits,0)/blind.length);
 const known=Math.floor(Math.min(...results.map(result=>result.entropy)));

 const summary=document.createElement("div");
 summary.className="password-stats";
 const blindLine=document.createElement("p");
 blindLine.className="stats-blind";
 blindLine.textContent=`Entropy: min ${min} bits, max ${max} bits, avg ${avg} bits.`;
 const knownLine=document.createElement("p");
 knownLine.className="stats-known";
 knownLine.textContent=`Minimum ${known} bits of entropy (if attacker knows the scheme).`;
 summary.append(blindLine,knownLine);
 container.replaceChildren(...results.map(passwordRow),summary);
 return known;
}
function customPanel(){
 const panel=document.createElement("article");panel.id="custom-random";panel.className="wide-panel";
 panel.innerHTML='<div class="random-controls"><label for="random-length">Password length: <output id="random-length-value" for="random-length"></output> characters</label><input id="random-length" type="range" min="8" max="128" step="1"><label><input id="random-numbers" type="checkbox"> Include numbers</label><label><input id="random-symbols" type="checkbox"> Include symbols</label></div><div class="password-list random-results" role="group" aria-label="Custom random passwords"></div>';
 const length=panel.querySelector("#random-length"),value=panel.querySelector("#random-length-value"),numbers=panel.querySelector("#random-numbers"),symbols=panel.querySelector("#random-symbols"),results=panel.querySelector(".random-results");
 length.value=settings.length;value.textContent=length.value;numbers.checked=settings.numbers;symbols.checked=settings.symbols;
 function refresh(){settings={length:Number(length.value),numbers:numbers.checked,symbols:symbols.checked};value.textContent=length.value;showResults(results,Array.from({length:passwordsPerSection},()=>generateCustom(settings.length,settings.numbers,settings.symbols)));}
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
 for(const [format,{title,description}] of Object.entries(sectionLabels)){
  if(format==="ALNUM64")$("panels").append(customPanel());
  const panel=document.createElement("article");
  const subtitle=document.createElement("p");
  subtitle.className="section-description";
  subtitle.textContent=description;
  const list=document.createElement("div");
  list.className="password-list";
  function refresh(){
   try {
    const known=showResults(list,Array.from({length:passwordsPerSection},()=>generate(format,words)));
    if(format==="STR" && known<56){
     subtitle.textContent=`Minimum ${known} bits of entropy with the selected dictionary (below the 56-bit target)`;
    }
    if(!templates[format])subtitle.textContent=`${description} (${known} bits of entropy)`;
   } catch(e) {
    if(format==="STR")subtitle.textContent="56-bit target (requires eligible words)";
    list.textContent=e.message;
   }
  }
  panel.append(panelHeading(title,refresh),subtitle);
  if(format==="ASCII128")panel.className="wide-panel";
  refresh();
  panel.append(list);
  $("panels").append(panel);
 }
}
$("generate").onclick=render;$("source").onchange=render;
$("browse").onclick=()=>$("import").click();
$("import").onchange=async event=>{
 const input=event.currentTarget;
 const files=[...input.files];
 if(!files.length)return;
 $("browse").disabled=true;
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
  $("browse").disabled=false;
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
