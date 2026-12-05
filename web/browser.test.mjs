import {test,expect} from "@playwright/test";
test("browser generation and personal dictionary lifecycle",async({page,context})=>{
 await context.grantPermissions(["clipboard-read","clipboard-write"]);
 const external=[];page.on("request",r=>{if(!r.url().startsWith("http://127.0.0.1:8765/"))external.push(r.url());});
 await page.goto("http://127.0.0.1:8765/web/");
 await expect(page.locator("#status")).toContainText("25785 unique active words");
 await expect(page.locator("article")).toHaveCount(8);
 await expect(page.locator("article h2")).toHaveText([
  "Standard","Alternate","Windows Server Essentials","Strict 56bit",
  "Custom Random Password Generator","64 Alpha Numeric Chars","64 ASCII Chars","128 ASCII Chars",
 ]);
 await expect(page.locator(".section-description")).toHaveText([
  "Standard recommended strength",
  "Alternate format (no delimiters)",
  "Compliant with Windows Server Essentials length and complexity rules",
  "Minimum 56 bits of entropy, even if attacker knows the scheme",
  "64 random digits and uppercase and lowercase letters (381 bits of entropy)",
  "64 random ASCII characters (419 bits of entropy)",
  "128 random ASCII characters (838 bits of entropy)",
 ]);
 await expect(page.locator("article").filter({hasText:"eligible words"})).toHaveCount(0);
 await expect(page.locator("article code")).toHaveCount(40);
 for(const panel of await page.locator("article").all())await expect(panel.locator("code")).toHaveCount(5);
 await expect(page.locator(".copy-icon")).toHaveCount(40);
 await expect(page.locator(".password-stats")).toHaveCount(8);
 await expect(page.locator(".stats-known").first()).toHaveText("Minimum 53 bits of entropy (if attacker knows the scheme).");
 await expect(page.locator(".stats-blind").first()).toHaveText(/^Entropy: min \d+ bits, max \d+ bits, avg \d+ bits\.$/);
 await expect(page.locator(".strength-badge")).toHaveCount(0);
 await expect(page.locator(".password-row").first().locator("button svg")).toHaveCount(1);
 const first=page.locator("article code").first(),password=await first.textContent();
 await page.getByRole("button",{name:"Copy",exact:true}).first().click();
 await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(password);
 await expect(page.getByRole("button",{name:"Copied",exact:true})).toHaveCount(1);
 await page.locator("#source").selectOption("original");
 await expect(page.locator("#status")).toContainText("7772 unique active words");
 await page.locator("#source").selectOption("custom");
 await expect(page.locator("#import")).toBeHidden();
 const chooserPromise=page.waitForEvent("filechooser");
 await page.getByRole("button",{name:"Browse for personal word lists"}).click();
 const chooser=await chooserPromise;
 await chooser.setFiles({name:"personal.txt",mimeType:"text/plain",buffer:Buffer.from("zzqxx\nZZQXX\nqqzzx\n123\n")});
 await expect(page.locator("#imported-files")).toHaveText("2 personal words from personal.txt.");
 await expect(page.locator("#status")).toHaveText("Custom only · 2 unique active words.");
 const standard=page.locator("article").first();
 await expect(standard.locator(".stats-known")).toContainText("Minimum 16 bits");
 const strict=page.locator("article").filter({has:page.getByRole("heading",{name:/^Strict 56bit/})});
 await expect(strict.locator(".section-description")).toContainText("below the 56-bit target");
 expect((await standard.locator("code").allTextContents()).every(password=>/Zzqxx|Qqzzx/.test(password))).toBeTruthy();
 await page.locator("#source").selectOption("original");
 await expect(page.locator("#status")).toHaveText("Original · 7772 unique active words.");
 await expect(standard.locator(".stats-known")).toContainText("Minimum 47 bits");
 expect((await standard.locator("code").allTextContents()).every(password=>!/Zzqxx|Qqzzx/.test(password))).toBeTruthy();
 await expect(page.locator("#imported-files")).toHaveText("2 personal words from personal.txt.");
 await page.locator("#source").selectOption("original-personal");
 await expect(page.locator("#status")).toHaveText("Original + personal · 7774 unique active words.");
 await page.locator("#source").selectOption("custom");
 await expect(page.locator("#status")).toHaveText("Custom only · 2 unique active words.");
 await expect(page.locator("article code")).toHaveCount(40);
 for(const panel of await page.locator("article").all())await expect(panel.locator("code")).toHaveCount(5);
 await page.locator("#remember").check();
 await page.reload();
 await expect(page.locator("#imported-files")).toHaveText("2 personal words from personal.txt.");
 await page.locator("#source").selectOption("custom");
 const downloadPromise=page.waitForEvent("download");
 await page.locator("#export").click();
 const download=await downloadPromise;
 expect(download.suggestedFilename()).toBe("xkcdpass-active.txt");
 await page.locator("#theme").click();
 await expect(page.locator("body")).toHaveClass("dark");
 await page.locator("#clear").click();
 await expect(page.locator("#status")).toContainText("0 unique active words");
 await expect(page.locator("article code")).toHaveCount(20);
 await page.reload();
 await expect(page.locator("#imported-files")).toBeHidden();
 expect(external).toEqual([]);
});

test("custom random controls and layout",async({page,context})=>{await context.grantPermissions(["clipboard-read","clipboard-write"]);await page.goto("http://127.0.0.1:8765/web/");const panel=page.locator("#custom-random"),rows=panel.locator("code"),slider=panel.locator("#random-length");await expect(rows).toHaveCount(5);await expect(slider).toHaveValue("32");await expect(page.locator("article h2").nth(4)).toHaveText("Custom Random Password Generator");expect(await panel.evaluate(e=>getComputedStyle(e).gridColumn)).toBe("1 / -1");const before=await rows.allTextContents();await slider.evaluate(e=>{e.value="8";e.dispatchEvent(new Event("input",{bubbles:true}));});await expect(panel.locator("output")).toHaveText("8");expect(await rows.allTextContents()).toEqual(before);await slider.dispatchEvent("change");expect((await rows.allTextContents()).every(p=>p.length===8)).toBeTruthy();await panel.locator("#random-numbers").uncheck();await panel.locator("#random-symbols").uncheck();expect((await rows.allTextContents()).every(p=>/^[A-Za-z]{8}$/.test(p))).toBeTruthy();await expect(panel.locator(".stats-blind")).toHaveText("Entropy: min 46 bits, max 46 bits, avg 46 bits.");await expect(panel.locator(".stats-known")).toHaveText("Minimum 45 bits of entropy (if attacker knows the scheme).");await slider.fill("11");await slider.dispatchEvent("change");await expect(panel.locator(".stats-known")).toHaveText("Minimum 62 bits of entropy (if attacker knows the scheme).");await panel.locator("#random-numbers").check();await panel.locator("#random-symbols").check();await expect(panel.locator(".stats-known")).toHaveText("Minimum 72 bits of entropy (if attacker knows the scheme).");await panel.locator("#random-symbols").uncheck();await slider.fill("128");await slider.dispatchEvent("change");expect((await rows.allTextContents()).every(p=>p.length===128)).toBeTruthy();const old=await rows.allTextContents();await panel.getByRole("button",{name:"Refresh Custom Random Password Generator"}).click();expect(await rows.allTextContents()).not.toEqual(old);const pw=await rows.first().textContent();await panel.getByRole("button",{name:"Copy",exact:true}).first().click();await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(pw);await page.locator("#generate").click();await expect(slider).toHaveValue("128");await expect(panel.locator("#random-symbols")).not.toBeChecked();});

test("compact results fit desktop and mobile layouts", async ({page}) => {
 await page.setViewportSize({width:1440,height:900});
 await page.goto("http://127.0.0.1:8765/web/");
 const panels=page.locator("#panels article");
 await expect(panels).toHaveCount(8);
 const standard=await panels.nth(0).boundingBox();
 const alternate=await panels.nth(1).boundingBox();
 expect(standard.y).toBe(alternate.y);
 expect(alternate.x).toBeGreaterThan(standard.x);

 await page.setViewportSize({width:375,height:800});
 const mobileStandard=await panels.nth(0).boundingBox();
 const mobileAlternate=await panels.nth(1).boundingBox();
 expect(mobileAlternate.x).toBe(mobileStandard.x);
 expect(mobileAlternate.y).toBeGreaterThan(mobileStandard.y);
 const longestPassword=panels.last().locator("code").first();
 await expect(longestPassword).toHaveText(/^.{128}$/);
 expect(await longestPassword.evaluate(element=>element.scrollWidth)).toBeLessThanOrEqual(
  await longestPassword.evaluate(element=>element.clientWidth),
 );
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375);
});

test("section refresh is isolated and header refresh regenerates every section", async ({page}) => {
 await page.goto("http://127.0.0.1:8765/web/");
 const panels=page.locator("#panels article");
 await expect(panels).toHaveCount(8);
 await expect(page.getByRole("button",{name:"Refresh Passwords",exact:true})).toHaveCount(0);
 const custom=page.locator("#custom-random");
 await custom.locator("#random-symbols").uncheck();

 const results=()=>panels.evaluateAll(sections=>sections.map(
  section=>Array.from(section.querySelectorAll("code"),code=>code.textContent),
 ));
 for(let i=0;i<8;i++){
  const before=await results();
  const button=panels.nth(i).locator("h2").getByRole("button");
  await expect(button).toHaveAccessibleName(/^Refresh /);
  await button.click();
  const after=await results();
  expect(after[i]).not.toEqual(before[i]);
  expect(after.filter((_,index)=>index!==i)).toEqual(before.filter((_,index)=>index!==i));
 }
 const before=await results();
 await page.locator("header").getByRole("button",{name:"Refresh all"}).click();
 const after=await results();
 for(let i=0;i<8;i++) expect(after[i]).not.toEqual(before[i]);
 await expect(custom.locator("#random-symbols")).not.toBeChecked();

 const standard=panels.first();
 const lengths=(await standard.locator("code").allTextContents()).map(password=>password.length);
 const blindBits=lengths.map(length=>length*Math.log2(94));
 const min=Math.round(Math.min(...blindBits)),max=Math.round(Math.max(...blindBits));
 const avg=Math.round(blindBits.reduce((sum,bits)=>sum+bits,0)/blindBits.length);
 await expect(standard.locator(".stats-blind")).toHaveText(
  `Entropy: min ${min} bits, max ${max} bits, avg ${avg} bits.`,
 );
 await expect(standard.locator(".stats-known")).toHaveText("Minimum 53 bits of entropy (if attacker knows the scheme).");
});

test("legacy remembered words still load and invalid uploads keep the saved list", async ({page}) => {
 await page.addInitScript(()=>localStorage.setItem("xkcdpass.custom.v1","apple\npears"));
 await page.goto("http://127.0.0.1:8765/web/");
 await page.locator("#source").selectOption("custom");
 await expect(page.locator("#status")).toHaveText("Custom only · 2 unique active words.");
 await expect(page.locator("#imported-files")).toHaveText("2 personal words.");
 await page.locator("#import").setInputFiles({
  name:"empty.txt",mimeType:"text/plain",buffer:Buffer.from("123\n"),
 });
 await expect(page.locator("#import-status")).toHaveText("empty.txt has no usable words.");
 await expect(page.locator("#status")).toHaveText("Custom only · 2 unique active words.");
 await expect(page.locator("#imported-files")).toHaveText("2 personal words.");
});
