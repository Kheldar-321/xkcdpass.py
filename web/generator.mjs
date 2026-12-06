const xkpasswdSymbols="!@$%^&*-_+=:|~?/.;";

const xkpasswdTemplate={n:3,min:4,max:8,sep:xkpasswdSymbols,pre:2,post:2,pad:xkpasswdSymbols,left:2,right:2};

export const xkpasswdDefaults={
 n:xkpasswdTemplate.n,min:xkpasswdTemplate.min,max:xkpasswdTemplate.max,wordCase:"capitalize",
 separatorMode:"random",separatorSymbol:"-",separatorAlphabet:xkpasswdTemplate.sep,
 pre:xkpasswdTemplate.pre,post:xkpasswdTemplate.post,paddingMode:"fixed",
 left:xkpasswdTemplate.left,right:xkpasswdTemplate.right,target:32,
 paddingSymbolMode:"random",paddingSymbol:"!",paddingAlphabet:xkpasswdTemplate.pad,
};

export const templates = {
 STD:{n:3,min:4,max:6,sep:"@%^&*_+~?'/",pre:0,post:2,pad:"!@$%^&=~?",left:1,right:1},
 ALT:{n:3,min:4,max:6,sep:"",pre:2,post:0,pad:"!@$%^&*+=~?",left:0,right:2},
 WSE:{n:2,min:5,max:6,sep:"!#$^*-_=+",pre:0,post:2,pad:"!#$^*=+",left:0,right:0,target:16},
 STR:{n:3,min:5,max:9,sep:"!@$%^&*-_+=|~?",pre:3,post:3,pad:"!@$%^&*_+=~?",left:2,right:2},
 XKPASSWD:xkpasswdTemplate
};
export function randomIndex(n) {
 if (!Number.isSafeInteger(n)||n<1||n>4294967296) throw new RangeError("Invalid pool size");
 const limit=4294967296-4294967296%n, a=new Uint32Array(1);
 do { globalThis.crypto.getRandomValues(a); } while(a[0]>=limit);
 return a[0]%n;
}
const pick=a=>a[randomIndex(a.length)];
export function parseWords(text) {
 return [...new Set(text.replace(/^\uFEFF/,"").split(/\r?\n/).map(w=>w.trim()).filter(w=>/^[a-zA-Z]+$/.test(w)).map(w=>w.toLowerCase()))];
}
export function combineWords(...lists) {return [...new Set(lists.flat())];}
export function eligibleWords(words,t) {return words.filter(w=>w.length>=t.min&&w.length<=t.max);}
const digits="0123456789";
const randomString=(alphabet,n)=>Array.from({length:n},()=>pick(alphabet)).join("");
export const alphabets={ALNUM64:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",ASCII64:Array.from({length:94},(_,i)=>String.fromCharCode(33+i)).join(""),ASCII128:Array.from({length:94},(_,i)=>String.fromCharCode(33+i)).join("")};
export function generate(format,words=[]) {
 if(Object.hasOwn(alphabets,format)){
  const n=format==="ASCII128"?128:64,a=alphabets[format];
  return randomPassword(a,n);
 }
 const t=templates[format]; if(!t)throw new Error("Unknown format");
 return generateWords(t,words);
}

const caseTransforms={
 capitalize:word=>word[0].toUpperCase()+word.slice(1).toLowerCase(),
 lower:word=>word.toLowerCase(),
 upper:word=>word.toUpperCase(),
 invert:word=>word[0].toLowerCase()+word.slice(1).toUpperCase(),
 alternate:(word,index)=>index%2?word.toUpperCase():word.toLowerCase(),
 random:word=>randomIndex(2)?word.toUpperCase():word.toLowerCase(),
};

function generateWords(t,words){
 const pool=eligibleWords(words,t);
 if(!pool.length){
  const range=t.min===t.max?String(t.min):t.min+"–"+t.max;
  throw new Error(`Your word list has no ${range}-letter words. Choose a different word length or switch dictionaries.`);
 }
 const wordCase=t.wordCase??"capitalize";
 const transform=caseTransforms[wordCase];
 const sep=t.sep?pick(t.sep):"";
 const pad=t.pad===null?sep:t.pad?pick(t.pad):"";
 const chosen=Array.from({length:t.n},(_,index)=>transform(pick(pool),index));
 if(t.pre)chosen.unshift(randomString(digits,t.pre));
 if(t.post)chosen.push(randomString(digits,t.post));
 const body=chosen.join(sep);
 const extra=Math.max(0,(t.target??0)-body.length-t.left-t.right);
 const password=pad.repeat(t.left)+body+pad.repeat(t.right+extra);
 let entropy=t.n*Math.log2(pool.length)+(t.pre+t.post)*Math.log2(10);
 if(t.sep)entropy+=Math.log2(t.sep.length);
 const lengths=new Set(pool.map(word=>word.length));
 const longestBody=t.n*Math.max(...lengths)+t.pre+t.post+(t.sep?t.n-1+Number(t.pre>0)+Number(t.post>0):0);
 if(t.pad&&(t.left+t.right||longestBody<(t.target??0)))entropy+=Math.log2(t.pad.length);
 if(wordCase==="random")entropy+=t.n;
 // Uniform draws can overlap when words have variable lengths and no visible boundaries.
 if(!sep&&!["capitalize","invert","alternate"].includes(wordCase)){
  entropy=Math.max(0,entropy-(t.n-1)*Math.log2(lengths.size));
 }
 const letterCount=wordCase==="upper"||wordCase==="lower"?26:52;
 const digitCount=t.pre||t.post?10:0;
 const paddingAlphabet=t.left+t.right+extra?t.pad??t.sep:"";
 const symbolCount=new Set(t.sep+paddingAlphabet).size;
 const blindEntropy=password.length*Math.log2(letterCount+digitCount+symbolCount);
 return {password,entropy,blindEntropy,eligible:pool.length};
}

function checkedNumber(value,min,max,label){
 if(!Number.isInteger(value)||value<min||value>max)throw new RangeError(`${label} must be ${min}–${max}.`);
 return value;
}

function symbolPool(value,min,max,label){
 if(typeof value!=="string"||value.length>max||!/^[ -~]+$/.test(value)||/[a-z0-9]/i.test(value)){
  throw new Error(`${label} must contain ${min===max?min:`${min}–${max}`} ASCII symbols or spaces.`);
 }
 const unique=[...new Set(value)].join("");
 if(unique.length<min)throw new Error(`${label} needs at least ${min} distinct ${min===1?"symbol":"symbols"}.`);
 return unique;
}

export function prepareXkpasswd(settings,words){
 const t={
  n:checkedNumber(settings.n,2,10,"Word count"),
  min:checkedNumber(settings.min,4,12,"Shortest word"),
  max:checkedNumber(settings.max,4,12,"Longest word"),
  pre:checkedNumber(settings.pre,0,5,"Leading digits"),
  post:checkedNumber(settings.post,0,5,"Trailing digits"),
  wordCase:settings.wordCase,sep:"",pad:"",left:0,right:0,
 };
 if(t.min>t.max)throw new Error("Shortest word must be at most the longest word.");
 if(!Object.hasOwn(caseTransforms,t.wordCase))throw new Error("Choose a word case.");
 if(!["none","fixed","random"].includes(settings.separatorMode))throw new Error("Choose a separator type.");
 if(!["none","fixed","minimum"].includes(settings.paddingMode))throw new Error("Choose a padding type.");
 if(!["random","fixed","separator"].includes(settings.paddingSymbolMode))throw new Error("Choose a padding symbol type.");
 if(settings.separatorMode==="fixed")t.sep=symbolPool(settings.separatorSymbol,1,1,"Separator");
 if(settings.separatorMode==="random")t.sep=symbolPool(settings.separatorAlphabet,2,20,"Separator alphabet");
 if(settings.paddingMode!=="none"){
  if(settings.paddingSymbolMode==="separator"){
   if(!t.sep)throw new Error("Choose a separator to reuse it as padding.");
   t.pad=null;
  } else if(settings.paddingSymbolMode==="fixed"){
   t.pad=symbolPool(settings.paddingSymbol,1,1,"Padding symbol");
  } else {
   t.pad=symbolPool(settings.paddingAlphabet,2,20,"Padding alphabet");
  }
  if(settings.paddingMode==="minimum"){
   t.target=checkedNumber(settings.target,8,999,"Minimum password length");
  } else {
   t.left=checkedNumber(settings.left,0,5,"Leading symbols");
   t.right=checkedNumber(settings.right,0,5,"Trailing symbols");
  }
 }
 return ()=>generateWords(t,words);
}

export function generateCustom(length, numbers=true, symbols=true) {
 if(!Number.isInteger(length)||length<8||length>128)throw new RangeError("Length must be 8–128");
 const letters=alphabets.ALNUM64.slice(0,52);
 const alphabet=letters+(numbers?digits:"")+(symbols?[...alphabets.ASCII64].filter(c=>!alphabets.ALNUM64.includes(c)).join(""):"");
 return randomPassword(alphabet,length);
}

function randomPassword(alphabet,length) {
 const entropy=length*Math.log2(alphabet.length);
 return {password:randomString(alphabet,length),entropy,blindEntropy:entropy};
}
