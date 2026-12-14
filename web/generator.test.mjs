import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseWords,combineWords,eligibleWords,generate,templates,alphabets,randomIndex,generateCustom,prepareXkpasswd,xkpasswdDefaults} from "./generator.mjs";
const original=parseWords(readFileSync(new URL("../xkcdpass.txt",import.meta.url),"utf8"));
const expanded=parseWords(readFileSync(new URL("../xkcdpass-expanded.txt",import.meta.url),"utf8"));
test("dictionary preservation and counts",()=>{
 // Four legacy hyphenated entries are intentionally excluded by both generators.
 assert.equal(original.length,7772);assert.equal(expanded.length,58646);
 const set=new Set(expanded);assert.ok(original.every(w=>set.has(w)));
 for(const [name,count] of Object.entries({STD:13893,ALT:13893,WSE:11583,STR:41054}))assert.equal(eligibleWords(expanded,templates[name]).length,count);
});
test("custom normalization",()=>{assert.deepEqual(parseWords("\uFEFFApple\r\napple\n PEAR \n123\n café\nfoo-bar"),["apple","pear"]);assert.deepEqual(combineWords(["apple"],["apple","pear"]),["apple","pear"]);});
test("direct generator calls count only unique eligible words",()=>{
 const words=["apple","Apple"," apple ","apple","12345","café","foo-bar",null];
 const standard=generate("STD",words);
 assert.equal(standard.eligible,1);
 assert.equal(standard.entropy,generate("STD",["apple"]).entropy);
 const settings={...xkpasswdDefaults,wordCase:"lower",separatorMode:"none",pre:0,post:0,paddingMode:"none"};
 const custom=prepareXkpasswd(settings,words)();
 assert.equal(custom.eligible,1);
 assert.equal(custom.entropy,0);
 assert.equal(custom.password,"appleappleapple");
});
test("random index bounds",()=>{for(const n of [1,3,62,94,25789,4294967296])for(let i=0;i<100;i++){const x=randomIndex(n);assert.ok(x>=0&&x<n);}for(const n of [0,-1,1.5,4294967297])assert.throws(()=>randomIndex(n));});
test("random character formats",()=>{for(const [name,a] of Object.entries(alphabets))for(let i=0;i<20;i++){const r=generate(name);assert.equal(r.password.length,name==="ASCII128"?128:64);assert.ok([...r.password].every(c=>a.includes(c)));assert.equal(r.entropy,r.password.length*Math.log2(a.length));}});
test("word templates",()=>{for(const [name,t] of Object.entries(templates)){const pool=["apple","pears"];for(let i=0;i<50;i++){const r=generate(name,pool);assert.equal(r.eligible,2);assert.equal((r.password.match(/Apple|Pears/g)||[]).length,t.n);assert.equal((r.password.match(/[0-9]/g)||[]).length,t.pre+t.post);assert.ok(Number.isFinite(r.entropy));if(t.target)assert.ok(r.password.length>=t.target);}assert.throws(()=>generate(name,["a"]));}});

test("custom random boundaries and alphabets",()=>{for(const length of [8,32,128])for(const numbers of [false,true])for(const symbols of [false,true]){const a=alphabets.ALNUM64.slice(0,52)+(numbers?"0123456789":"")+(symbols?[...alphabets.ASCII64].filter(c=>!alphabets.ALNUM64.includes(c)).join(""):"");for(let i=0;i<10;i++){const r=generateCustom(length,numbers,symbols);assert.equal(r.password.length,length);assert.ok([...r.password].every(c=>a.includes(c)));assert.equal(r.entropy,length*Math.log2(a.length));}}for(const n of [7,129,8.5,NaN,"32"])assert.throws(()=>generateCustom(n));});

test("linked XKPasswd recipe uses matching separators and padding",()=>{
 const symbols="!@$%^&*-_+=:|~?/.;";
 for(const word of ["atom","elephant"]){
  const {password,entropy,eligible}=generate("XKPASSWD",["ant",word,"pineapple"]);
  const pad=password[0];
  const separator=password[4];
  assert.ok(symbols.includes(pad));
  assert.ok(symbols.includes(separator));
  assert.equal(password.slice(0,2),pad.repeat(2));
  assert.equal(password.slice(-2),pad.repeat(2));
  const [before,...parts]=password.slice(2,-2).split(separator);
  assert.equal(parts.length,4);
  assert.match(before,/^\d{2}$/);
  assert.match(parts.pop(),/^\d{2}$/);
  assert.deepEqual(parts,Array(3).fill(word[0].toUpperCase()+word.slice(1)));
  assert.equal(eligible,1);
  assert.ok(Math.abs(entropy-Math.log2(10**4*symbols.length**2))<1e-12);
 }
});

test("editable passphrases keep whole words and account for ambiguous word boundaries",()=>{
 const base={...xkpasswdDefaults,n:2,pre:0,post:0,paddingMode:"none",separatorMode:"none",wordCase:"lower"};
 const result=prepareXkpasswd(base,["atom","pear","grape","mango"])();
 assert.match(result.password,/^(atom|pear|grape|mango){2}$/);
 assert.equal(result.entropy,3);
 const padded=prepareXkpasswd({
  ...base,paddingMode:"minimum",paddingSymbolMode:"fixed",paddingSymbol:"!",target:8,
 },["elephant"])();
 assert.equal(padded.password,"elephantelephant");
});

test("a one-word dictionary with fixed settings has zero entropy",()=>{
 const settings={...xkpasswdDefaults,wordCase:"lower",separatorMode:"none",pre:0,post:0,paddingMode:"none"};
 const lower=prepareXkpasswd(settings,["fern"])();
 assert.equal(lower.entropy,0);
 const padded=prepareXkpasswd({...settings,separatorMode:"fixed",separatorSymbol:" ",paddingMode:"fixed",paddingSymbolMode:"separator"},["fern"])();
 assert.equal(padded.entropy,0);
});

test("known-scheme minimum counts padding only when every output needs it",()=>{
 const settings={
  ...xkpasswdDefaults,n:2,pre:0,post:0,separatorMode:"fixed",separatorSymbol:"-",
  paddingMode:"minimum",target:10,paddingAlphabet:"!?",
 };
 const generatePassphrase=prepareXkpasswd(settings,["pine","pines"]);
 const generateAlwaysPadded=prepareXkpasswd({...settings,target:12},["pine","pines"]);
 for(let i=0;i<20;i++){
  assert.equal(generatePassphrase().entropy,2);
  assert.equal(generateAlwaysPadded().entropy,3);
 }
});
