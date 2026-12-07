import {parseWords,combineWords,generate,generateCustom,prepareXkpasswd,xkpasswdDefaults} from "./generator.mjs";
const $=id=>document.getElementById(id);
const key="xkcdpass.custom.v1";
const passwordsPerSection=5;
const sectionLabels={
 STD:{title:"Standard",description:"Standard recommended strength"},
 ALT:{title:"Alternate",description:"Alternate format (no delimiters)"},
 WSE:{title:"Windows Server Essentials",description:"Compliant with Windows Server Essentials length and complexity rules"},
 STR:{title:"Strict 56bit",description:"Minimum 56 bits of entropy, even if attacker knows the scheme"},
 XKPASSWD:{title:"Customizable XKPasswd-style Passphrases",description:"Set the words, separators, digits, and padding"},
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
 row.append(copy,code);
 const leading=result.password.length-result.password.trimStart().length;
 const trailing=result.password.length-result.password.trimEnd().length;
 if(leading||trailing){
  const hint=document.createElement("small");
  hint.className="space-count";
  hint.textContent=[[leading,"leading"],[trailing,"trailing"]]
   .filter(([count])=>count>0)
   .map(([count,side])=>`${count} ${side} space${count===1?"":"s"}`).join(", ");
  row.append(hint);
 }
 return row;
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
 const min=Math.floor(Math.min(...blind));
 const max=Math.floor(Math.max(...blind));
 const avg=Math.floor(blind.reduce((sum,bits)=>sum+bits,0)/blind.length);
 const known=Math.floor(results[0].entropy);

 const summary=document.createElement("div");
 summary.className="password-stats";
 const blindLine=document.createElement("p");
 blindLine.className="stats-blind";
 blindLine.textContent=`Blind guessing estimate: min ${min} bits, max ${max} bits, avg ${avg} bits.`;
 const knownLine=document.createElement("p");
 knownLine.className="stats-known";
 knownLine.textContent=`Minimum ${known} bits of entropy (if attacker knows the scheme).`;
 summary.append(blindLine,knownLine);
 container.replaceChildren(...results.map(passwordRow),summary);
 return known;
}
function customPanel(){
 const panel=document.createElement("article");panel.id="custom-random";panel.className="wide-panel";
 panel.innerHTML='<div class="random-controls"><label for="random-length">Password length: <output id="random-length-value" for="random-length"></output> characters</label><input id="random-length" type="range" min="8" max="128" step="1"><label><input id="random-numbers" type="checkbox"> Allow numbers</label><label><input id="random-symbols" type="checkbox"> Allow symbols</label></div><div class="password-list random-results" role="group" aria-label="Custom random passwords"></div>';
 const length=panel.querySelector("#random-length"),value=panel.querySelector("#random-length-value"),numbers=panel.querySelector("#random-numbers"),symbols=panel.querySelector("#random-symbols"),results=panel.querySelector(".random-results");
 length.value=settings.length;value.textContent=length.value;numbers.checked=settings.numbers;symbols.checked=settings.symbols;
 function refresh(){settings={length:Number(length.value),numbers:numbers.checked,symbols:symbols.checked};value.textContent=length.value;showResults(results,Array.from({length:passwordsPerSection},()=>generateCustom(settings.length,settings.numbers,settings.symbols)));}
 length.addEventListener("input",()=>{value.textContent=length.value;});length.addEventListener("change",refresh);numbers.addEventListener("change",refresh);symbols.addEventListener("change",refresh);panel.prepend(panelHeading("Custom Random Password Generator",refresh));refresh();return panel;
}
const passphraseSettingsKey="xkcdpass.passphrase-settings.v1";
let passphraseSettings={...xkpasswdDefaults};
let rememberPassphraseSettings=false;
let passphraseSettingsOpen=false;

try {
 const saved=JSON.parse(localStorage.getItem(passphraseSettingsKey));
 if(saved&&typeof saved==="object"){
  const restored=Object.fromEntries(Object.entries(xkpasswdDefaults).map(([name,value])=>[
   name,typeof saved[name]===typeof value?saved[name]:value,
  ]));
  prepareXkpasswd(restored,[]);
  passphraseSettings=restored;
  rememberPassphraseSettings=true;
 }
} catch {
 // Use the preset defaults if browser storage is unavailable or its contents are invalid.
}

function passphraseCountField(name,label){
 const errorId=`passphrase-${name}-error`;
 return `<div class="passphrase-count">
  <label>${label} <input name="${name}" type="number" min="0" max="5" required aria-describedby="${errorId}"></label>
  <span id="${errorId}" class="passphrase-field-error" aria-live="polite"></span>
 </div>`;
}

function xkpasswdPanel(words,title,description){
 const panel=document.createElement("article");
 panel.className="wide-panel";
 panel.id="xkpasswd-panel";
 panel.innerHTML=`
  <p class="section-description"></p>
  <details class="passphrase-settings">
   <summary>Settings</summary>
   <form>
    <div class="passphrase-fields">
     <fieldset><legend>Words</legend>
      <label>Word count <input name="n" type="number" min="2" max="10" required></label>
      <label>Shortest word <input name="min" type="number" min="4" max="12" required></label>
      <label>Longest word <input name="max" type="number" min="4" max="12" required></label>
      <label>Word case <select name="wordCase">
       <option value="capitalize">Capitalize first letter</option><option value="lower">Lowercase</option>
       <option value="upper">Uppercase</option><option value="invert">Invert capitalization</option>
       <option value="alternate">Alternate word case</option><option value="random">Random word case</option>
      </select></label>
     </fieldset>
     <fieldset><legend>Separator</legend>
      <label>Separator type <select name="separatorMode">
       <option value="none">None</option><option value="fixed">Fixed symbol</option><option value="random">Random symbol</option>
      </select></label>
      <label>Separator symbol <input name="separatorSymbol" type="text" maxlength="1" required></label>
      <label>Separator alphabet <input name="separatorAlphabet" type="text" minlength="2" maxlength="20" required></label>
     </fieldset>
     <fieldset><legend>Digits</legend>
      ${passphraseCountField("pre","Leading digits")}
      ${passphraseCountField("post","Trailing digits")}
     </fieldset>
     <fieldset><legend>Symbol padding</legend>
      <label>Padding type <select name="paddingMode">
       <option value="none">None</option><option value="fixed">Fixed count</option><option value="minimum">Minimum length</option>
      </select></label>
      ${passphraseCountField("left","Leading symbols")}
      ${passphraseCountField("right","Trailing symbols")}
      <label>Minimum password length <input name="target" type="number" min="8" max="999" required></label>
      <label>Padding symbol type <select name="paddingSymbolMode">
       <option value="random">Random symbol</option><option value="fixed">Fixed symbol</option><option value="separator">Reuse separator</option>
      </select></label>
      <label>Padding symbol <input name="paddingSymbol" type="text" maxlength="1" required></label>
      <label>Padding alphabet <input name="paddingAlphabet" type="text" minlength="2" maxlength="20" required></label>
     </fieldset>
    </div>
    <div class="passphrase-actions">
     <button type="submit">Apply settings</button>
     <button type="button" class="reset-passphrase">Reset to defaults</button>
    </div>
   </form>
  </details>
  <label><input name="rememberSettings" type="checkbox" aria-describedby="settings-storage-note"> Remember these settings on this browser</label>
  <p id="settings-storage-note">Other pages on this same hostname can read saved settings.</p>
  <p class="passphrase-error" role="status"></p>
  <div class="password-list"></div>`;
 const details=panel.querySelector("details");
 const form=panel.querySelector("form");
 const fields=form.elements;
 const rangeFields=new Map(Array.from(form.querySelectorAll(".passphrase-count input"),input=>[
  input,panel.querySelector("#"+input.getAttribute("aria-describedby")),
 ]));
 const list=panel.querySelector(".password-list");
 const error=panel.querySelector(".passphrase-error");
 const rememberSettings=panel.querySelector('input[name="rememberSettings"]');
 rememberSettings.checked=rememberPassphraseSettings;
 panel.querySelector(".section-description").textContent=description;
 details.open=passphraseSettingsOpen;
 details.addEventListener("toggle",()=>{passphraseSettingsOpen=details.open;});

 function updateRangeError(input){
  const message=rangeFields.get(input);
  if(!message)return;
  const invalid=!input.disabled&&!input.validity.valid;
  const text=invalid?"Enter a whole number between 0 and 5.":"";
  if(message.textContent!==text)message.textContent=text;
  if(invalid)input.setAttribute("aria-invalid","true");
  else input.removeAttribute("aria-invalid");
 }

 function updateFields(){
  const separator=fields.separatorMode.value;
  const padding=fields.paddingMode.value;
  const symbol=fields.paddingSymbolMode.value;
  const visible={
   separatorSymbol:separator==="fixed",separatorAlphabet:separator==="random",
   left:padding==="fixed",right:padding==="fixed",target:padding==="minimum",
   paddingSymbolMode:padding!=="none",paddingSymbol:padding!=="none"&&symbol==="fixed",
   paddingAlphabet:padding!=="none"&&symbol==="random",
  };
  for(const [name,show] of Object.entries(visible)){
   const wrapper=fields[name].closest(".passphrase-count")??fields[name].parentElement;
   wrapper.hidden=!show;
   fields[name].disabled=!show;
  }
  for(const input of rangeFields.keys())updateRangeError(input);
 }

 function fillSettings(){
  for(const [name,value] of Object.entries(passphraseSettings))fields[name].value=value;
  updateFields();
 }

 function saveSettings(){
  const remember=rememberSettings.checked;
  try {
   if(remember)localStorage.setItem(passphraseSettingsKey,JSON.stringify(passphraseSettings));
   else localStorage.removeItem(passphraseSettingsKey);
   rememberPassphraseSettings=remember;
  } catch {
   rememberSettings.checked=rememberPassphraseSettings;
   error.textContent="These settings could not be saved in this browser.";
  }
 }

 function resultsFor(settings){
  const generatePassphrase=prepareXkpasswd(settings,words);
  return Array.from({length:passwordsPerSection},generatePassphrase);
 }

 function refresh(){
  try {
   showResults(list,resultsFor(passphraseSettings));
   error.textContent="";
  } catch(e){
   list.textContent=e.message;
  }
 }

 form.addEventListener("input",event=>updateRangeError(event.target));
 form.addEventListener("invalid",event=>{
  updateRangeError(event.target);
  list.replaceChildren();
 },true);
 form.addEventListener("change",updateFields);
 rememberSettings.addEventListener("change",()=>{
  error.textContent="";
  saveSettings();
 });
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const next=Object.fromEntries(Object.keys(xkpasswdDefaults).map(name=>[
   name,fields[name].disabled?passphraseSettings[name]:
    typeof xkpasswdDefaults[name]==="number"?fields[name].valueAsNumber:fields[name].value,
  ]));
  try {
   const results=resultsFor(next);
   passphraseSettings=next;
   showResults(list,results);
   error.textContent="";
   if(rememberPassphraseSettings)saveSettings();
  } catch(e){
   list.replaceChildren();
   error.textContent=e.message;
  }
 });
 form.querySelector(".reset-passphrase").addEventListener("click",()=>{
  passphraseSettings={...xkpasswdDefaults};
  fillSettings();
  error.textContent="";
  refresh();
  if(rememberPassphraseSettings)saveSettings();
 });
 panel.prepend(panelHeading(title,()=>{fillSettings();refresh();}));
 fillSettings();
 refresh();
 return panel;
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
  if(format==="XKPASSWD"){
   $("panels").append(customPanel(),xkpasswdPanel(words,title,description));
   continue;
  }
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
   } catch(e) {
    if(format==="STR")subtitle.textContent="56-bit target (requires eligible words)";
    list.textContent=e.message;
   }
  }
  panel.append(panelHeading(title,refresh),subtitle);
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
