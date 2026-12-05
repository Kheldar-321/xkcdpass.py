import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseWords,combineWords,eligibleWords,generate,templates,alphabets,randomIndex,generateCustom} from "./generator.mjs";
const original=parseWords(readFileSync(new URL("../xkcdpass.txt",import.meta.url),"utf8"));
const expanded=parseWords(readFileSync(new URL("../xkcdpass-expanded.txt",import.meta.url),"utf8"));
test("dictionary preservation and counts",()=>{
 // Four legacy hyphenated entries are intentionally excluded by both generators.
 assert.equal(original.length,7772);assert.equal(expanded.length,25785);
 const set=new Set(expanded);assert.ok(original.every(w=>set.has(w)));
 for(const [name,count] of Object.entries({STD:11090,ALT:11090,WSE:9159,STR:21931}))assert.equal(eligibleWords(expanded,templates[name]).length,count);
});
test("custom normalization",()=>{assert.deepEqual(parseWords("\uFEFFApple\r\napple\n PEAR \n123\n café\nfoo-bar"),["apple","pear"]);assert.deepEqual(combineWords(["apple"],["apple","pear"]),["apple","pear"]);});
test("random index bounds",()=>{for(const n of [1,3,62,94,25789,4294967296])for(let i=0;i<100;i++){const x=randomIndex(n);assert.ok(x>=0&&x<n);}for(const n of [0,-1,1.5,4294967297])assert.throws(()=>randomIndex(n));});
test("random character formats",()=>{for(const [name,a] of Object.entries(alphabets))for(let i=0;i<20;i++){const r=generate(name);assert.equal(r.password.length,name==="ASCII128"?128:64);assert.ok([...r.password].every(c=>a.includes(c)));assert.equal(r.entropy,r.password.length*Math.log2(a.length));assert.equal(r.blindEntropy,r.entropy);}});
test("word templates",()=>{for(const [name,t] of Object.entries(templates)){const pool=["apple","pears"];for(let i=0;i<50;i++){const r=generate(name,pool);assert.equal(r.eligible,2);assert.equal((r.password.match(/Apple|Pears/g)||[]).length,t.n);assert.equal((r.password.match(/[0-9]/g)||[]).length,t.pre+t.post);assert.ok(Number.isFinite(r.entropy));assert.equal(r.blindEntropy,r.password.length*Math.log2(94));if(t.target)assert.ok(r.password.length>=t.target);}assert.throws(()=>generate(name,["a"]));}});

test("custom random boundaries and alphabets",()=>{for(const length of [8,32,128])for(const numbers of [false,true])for(const symbols of [false,true]){const a=alphabets.ALNUM64.slice(0,52)+(numbers?"0123456789":"")+(symbols?[...alphabets.ASCII64].filter(c=>!alphabets.ALNUM64.includes(c)).join(""):"");for(let i=0;i<10;i++){const r=generateCustom(length,numbers,symbols);assert.equal(r.password.length,length);assert.ok([...r.password].every(c=>a.includes(c)));assert.equal(r.entropy,length*Math.log2(a.length));assert.equal(r.blindEntropy,r.entropy);}}for(const n of [7,129,8.5,NaN,"32"])assert.throws(()=>generateCustom(n));});
