const xkpasswdSymbols="!@$%^&*-_+=:|~?/.;";

export const templates = {
 STD:{n:3,min:4,max:6,sep:"@%^&*_+~?'/",pre:0,post:2,pad:"!@$%^&=~?",left:1,right:1},
 ALT:{n:3,min:4,max:6,sep:"",pre:2,post:0,pad:"!@$%^&*+=~?",left:0,right:2},
 WSE:{n:2,min:5,max:6,sep:"!#$^*-_=+",pre:0,post:2,pad:"!#$^*=+",left:0,right:0,target:16},
 STR:{n:3,min:5,max:9,sep:"!@$%^&*-_+=|~?",pre:3,post:3,pad:"!@$%^&*_+=~?",left:2,right:2},
 XKPASSWD:{n:3,min:4,max:8,sep:xkpasswdSymbols,pre:2,post:2,pad:xkpasswdSymbols,left:2,right:2}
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
 const pool=eligibleWords(words,t); if(!pool.length)throw new Error("No eligible words");
 const sep=t.sep?pick(t.sep):"",pad=pick(t.pad);
 const body=Array.from({length:t.n},()=>{const w=pick(pool);return w[0].toUpperCase()+w.slice(1)+sep;}).join("");
 let password=pad.repeat(t.left)+(t.pre?randomString(digits,t.pre)+sep:"")+body+randomString(digits,t.post)+pad.repeat(t.right);
 const extra=Math.max(0,(t.target||0)-password.length);
 password+=pad.repeat(extra);
 const entropy=t.n*Math.log2(pool.length)+(t.pre+t.post)*Math.log2(10)+(t.sep?Math.log2(t.sep.length):0)+((t.left+t.right+extra)?Math.log2(t.pad.length):0);
 const blindEntropy=password.length*Math.log2(alphabets.ASCII64.length);
 return {password,entropy,blindEntropy,eligible:pool.length};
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
