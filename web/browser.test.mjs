import {test,expect} from "@playwright/test";
test("browser generation and personal dictionary lifecycle",async({page,context})=>{
 await context.grantPermissions(["clipboard-read","clipboard-write"]);
 const external=[];page.on("request",r=>{if(!r.url().startsWith("http://127.0.0.1:8765/"))external.push(r.url());});
 await page.goto("http://127.0.0.1:8765/web/");
 await expect(page.locator("#status")).toContainText("58646 unique active words");
 await expect(page.locator("article")).toHaveCount(6);
 await expect(page.locator("article h2")).toHaveText([
  "Standard","Alternate","Windows Server Essentials","Strict 56bit",
  "Custom Random Password Generator","Customizable XKPasswd-style Passphrases",
 ]);
 await expect(page.locator(".section-description")).toHaveText([
  "Capitalized words, separators, digits, and symbol padding",
  "Alternate format (no delimiters)",
  "Compliant with Windows Server Essentials length and complexity rules",
  "Targets at least 56 bits of entropy",
  "Set the words, separators, digits, and padding",
 ]);
 await expect(page.locator("article").filter({hasText:"eligible words"})).toHaveCount(0);
 await expect(page.locator("article code")).toHaveCount(30);
 for(const panel of await page.locator("article").all())await expect(panel.locator("code")).toHaveCount(5);
 await expect(page.locator(".copy-icon")).toHaveCount(30);
 await expect(page.locator(".password-stats")).toHaveCount(6);
 await expect(page.locator(".stats-known").first()).toHaveText("Minimum 57 bits of entropy (if attacker knows the scheme).");
 await expect(page.locator(".stats-blind")).toHaveCount(0);
 await expect(page.locator("article").first().locator(".entropy-warning")).toHaveCount(0);
 await expect(page.locator("article").nth(3).locator(".entropy-warning")).toHaveCount(0);
 const wse=page.locator("article").filter({has:page.getByRole("heading",{name:/^Windows Server Essentials/})});
 await expect(wse.locator(".stats-known")).toHaveText("Minimum 36 bits of entropy (if attacker knows the scheme).");
 await expect(page.locator(".strength-badge")).toHaveCount(0);
 await expect(page.locator(".password-row").first().locator("button svg")).toHaveCount(1);
 const first=page.locator("article code").first(),password=await first.textContent();
 expect(password).toMatch(/[^A-Za-z0-9]\d{3}[^A-Za-z0-9]$/);
 await page.getByRole("button",{name:"Copy",exact:true}).first().click();
 await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(password);
 await expect(page.getByRole("button",{name:"Copied",exact:true})).toHaveCount(1);
 const dictionary=page.locator("#dictionary");
 const toggle=dictionary.locator("summary");
 await expect(page.locator("#source")).toBeHidden();
 await toggle.focus();
 await toggle.press("Enter");
 await expect(page.locator("#source")).toBeVisible();
 await toggle.click();
 await expect(page.locator("#source")).toBeHidden();
 await expect(page.locator("article code")).toHaveCount(30);
 await toggle.click();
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
 await expect(standard.locator(".stats-known")).toContainText("Minimum 19 bits");
 await expect(standard.locator(".entropy-warning")).toContainText("Below the 56-bit target");
 const strict=page.locator("article").filter({has:page.getByRole("heading",{name:/^Strict 56bit/})});
 await expect(strict.locator(".entropy-warning")).toContainText("Below the 56-bit target");
 expect((await standard.locator("code").allTextContents()).every(password=>/Zzqxx|Qqzzx/.test(password))).toBeTruthy();
 await page.locator("#source").selectOption("original");
 await expect(page.locator("#status")).toHaveText("Original · 7772 unique active words.");
 await expect(standard.locator(".stats-known")).toContainText("Minimum 50 bits");
 expect((await standard.locator("code").allTextContents()).every(password=>!/Zzqxx|Qqzzx/.test(password))).toBeTruthy();
 await expect(page.locator("#imported-files")).toHaveText("2 personal words from personal.txt.");
 await page.locator("#source").selectOption("original-personal");
 await expect(page.locator("#status")).toHaveText("Original + personal · 7774 unique active words.");
 await page.locator("#source").selectOption("custom");
 await expect(page.locator("#status")).toHaveText("Custom only · 2 unique active words.");
 await expect(page.locator("article code")).toHaveCount(30);
 for(const panel of await page.locator("article").all())await expect(panel.locator("code")).toHaveCount(5);
 await page.locator("#remember").check();
 await page.reload();
 await expect(page.locator("#source")).toBeHidden();
 await toggle.click();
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
 await expect(page.locator("article code")).toHaveCount(5);
 await page.reload();
 await expect(page.locator("#imported-files")).toBeHidden();
 expect(external).toEqual([]);
});

test("custom random controls and layout",async({page,context})=>{await context.grantPermissions(["clipboard-read","clipboard-write"]);await page.goto("http://127.0.0.1:8765/web/");const panel=page.locator("#custom-random"),rows=panel.locator("code"),slider=panel.locator("#random-length");await expect(rows).toHaveCount(5);await expect(slider).toHaveValue("32");await expect(page.locator("article h2").nth(4)).toHaveText("Custom Random Password Generator");expect(await panel.evaluate(e=>getComputedStyle(e).gridColumn)).toBe("1 / -1");const before=await rows.allTextContents();await slider.evaluate(e=>{e.value="8";e.dispatchEvent(new Event("input",{bubbles:true}));});await expect(panel.locator("output")).toHaveText("8");expect(await rows.allTextContents()).toEqual(before);await slider.dispatchEvent("change");expect((await rows.allTextContents()).every(p=>p.length===8)).toBeTruthy();await panel.locator("#random-numbers").uncheck();await panel.locator("#random-symbols").uncheck();expect((await rows.allTextContents()).every(p=>/^[A-Za-z]{8}$/.test(p))).toBeTruthy();await expect(panel.locator(".entropy-warning")).toHaveText("Below the 56-bit target. Increase the password length or allow more character types.");await expect(panel.locator(".stats-known")).toHaveText("Minimum 45 bits of entropy (if attacker knows the scheme).");await slider.fill("11");await slider.dispatchEvent("change");await expect(panel.locator(".stats-known")).toHaveText("Minimum 62 bits of entropy (if attacker knows the scheme).");await expect(panel.locator(".entropy-warning")).toHaveCount(0);await panel.locator("#random-numbers").check();await panel.locator("#random-symbols").check();await expect(panel.locator(".stats-known")).toHaveText("Minimum 72 bits of entropy (if attacker knows the scheme).");await panel.locator("#random-symbols").uncheck();await slider.fill("128");await slider.dispatchEvent("change");expect((await rows.allTextContents()).every(p=>p.length===128)).toBeTruthy();const old=await rows.allTextContents();await panel.getByRole("button",{name:"Refresh Custom Random Password Generator"}).click();expect(await rows.allTextContents()).not.toEqual(old);const pw=await rows.first().textContent();await panel.getByRole("button",{name:"Copy",exact:true}).first().click();await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(pw);await page.locator("#generate").click();await expect(slider).toHaveValue("128");await expect(panel.locator("#random-symbols")).not.toBeChecked();});

test("compact results fit desktop and mobile layouts", async ({page}) => {
 await page.setViewportSize({width:1440,height:900});
 await page.goto("http://127.0.0.1:8765/web/");
 const panels=page.locator("#panels article");
 await expect(panels).toHaveCount(6);
 const standard=await panels.nth(0).boundingBox();
 const alternate=await panels.nth(1).boundingBox();
 expect(standard.y).toBe(alternate.y);
 expect(alternate.x).toBeGreaterThan(standard.x);

 await expect(panels.nth(0).locator(".entropy-warning")).toHaveCount(0);
 await expect(panels.nth(1).locator(".entropy-warning")).toBeVisible();
 for(const width of [1440, 651]){
  await page.setViewportSize({width,height:900});
  for(const first of [0, 2]){
   const left=await panels.nth(first).locator(".password-list").boundingBox();
   const right=await panels.nth(first+1).locator(".password-list").boundingBox();
   expect(left.y).toBeCloseTo(right.y,1);
   expect(left.height).toBeCloseTo(right.height,1);
   expect(left.width).toBeCloseTo(right.width,1);
  }
 }

 await page.setViewportSize({width:375,height:800});
 const mobileStandard=await panels.nth(0).boundingBox();
 const mobileAlternate=await panels.nth(1).boundingBox();
 expect(mobileAlternate.x).toBe(mobileStandard.x);
 expect(mobileAlternate.y).toBeGreaterThan(mobileStandard.y);
 const custom=page.locator("#custom-random");
 await custom.locator("#random-length").fill("128");
 const longestPassword=custom.locator("code").first();
 await expect(longestPassword).toHaveText(/^.{128}$/);
 expect(await longestPassword.evaluate(element=>element.scrollWidth)).toBeLessThanOrEqual(
  await longestPassword.evaluate(element=>element.clientWidth),
 );
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375);
});

test("section refresh is isolated and header refresh regenerates every section", async ({page}) => {
 await page.goto("http://127.0.0.1:8765/web/");
 const panels=page.locator("#panels article");
 await expect(panels).toHaveCount(6);
 await expect(page.getByRole("button",{name:"Refresh Passwords",exact:true})).toHaveCount(0);
 const custom=page.locator("#custom-random");
 await custom.locator("#random-symbols").uncheck();

 const results=()=>panels.evaluateAll(sections=>sections.map(
  section=>Array.from(section.querySelectorAll("code"),code=>code.textContent),
 ));
 for(let i=0;i<6;i++){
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
 for(let i=0;i<6;i++) expect(after[i]).not.toEqual(before[i]);
 await expect(custom.locator("#random-symbols")).not.toBeChecked();

 const standard=panels.first();
 await expect(standard.locator(".stats-known")).toHaveText("Minimum 57 bits of entropy (if attacker knows the scheme).");
});

test("legacy remembered words still load and invalid uploads keep the saved list", async ({page}) => {
 await page.addInitScript(()=>localStorage.setItem("xkcdpass.custom.v1","apple\npears"));
 await page.goto("http://127.0.0.1:8765/web/");
 await page.locator("#dictionary summary").click();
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

test("last section starts with XKPasswd defaults and applies and resets its own settings", async ({page})=>{
 await page.goto("http://127.0.0.1:8765/web/");
 const panel=page.locator("#xkpasswd-panel");
 const words=panel.locator("code");
 await expect(words).toHaveCount(5);
 await panel.locator("summary").click();
 await expect(panel.getByLabel("Word count")).toHaveValue("3");
 await expect(panel.getByLabel("Shortest word")).toHaveValue("4");
 await expect(panel.getByLabel("Longest word")).toHaveValue("8");
 await expect(panel.getByLabel("Separator alphabet")).toHaveValue("!@$%^&*-_+=:|~?/.;");
 await expect(panel.getByLabel("Leading digits")).toHaveValue("2");
 await expect(panel.getByLabel("Minimum password length")).toBeHidden();
 await expect(panel.getByLabel("Trailing symbols")).toHaveValue("2");
 const other=await page.locator("article").first().locator("code").allTextContents();
 await panel.getByLabel("Word count").fill("2");
 await panel.getByLabel("Word case").selectOption("upper");
 await panel.getByLabel("Separator type").selectOption("fixed");
 await panel.getByLabel("Separator symbol").fill("~");
 await panel.getByLabel("Leading digits").fill("0");
 await panel.getByLabel("Trailing digits").fill("0");
 await panel.getByLabel("Padding type").selectOption("minimum");
 await panel.getByLabel("Minimum password length").fill("32");
 await panel.getByLabel("Padding symbol type").selectOption("separator");
 await panel.getByRole("button",{name:"Apply settings"}).click();
 const applied=await words.allTextContents();
 await panel.getByLabel("Shortest word").fill("10");
 await panel.getByRole("button",{name:"Apply settings"}).click();
 await expect(panel.getByRole("status")).toContainText("Shortest word must be at most the longest word.");
 await expect(words).toHaveCount(0);
 for(const password of applied){
  expect(password).toMatch(/^[A-Z]{4,8}~[A-Z]{4,8}~+$/);
  expect(password).toHaveLength(32);
 }
 expect(await page.locator("article").first().locator("code").allTextContents()).toEqual(other);
 await panel.getByRole("button",{name:"Refresh Customizable XKPasswd-style Passphrases"}).click();
 expect((await words.allTextContents()).every(password=>password.length===32)).toBe(true);
 await panel.getByRole("button",{name:"Reset to defaults"}).click();
 await expect(panel.getByLabel("Word count")).toHaveValue("3");
 await expect(panel.getByLabel("Padding type")).toHaveValue("fixed");
 expect((await words.allTextContents()).every(password=>password.length>=24&&password.length<=36)).toBe(true);
});

test("invalid digit and symbol counts show inline errors and block applying", async ({page})=>{
 await page.goto("http://127.0.0.1:8765/web/");
 const panel=page.locator("#xkpasswd-panel");
 const words=panel.locator("code");
 await expect(words).toHaveCount(5);
 await panel.locator("summary").click();
 const previous=await words.allTextContents();
 for(const label of ["Leading digits","Trailing digits","Leading symbols","Trailing symbols"]){
  const input=panel.getByLabel(label);
  const error=panel.locator("#"+await input.getAttribute("aria-describedby"));
  for(const invalid of ["6","-1","1.5"]){
   await input.fill(invalid);
   await expect(error).toHaveText("Enter a whole number between 0 and 5.");
   await expect(input).toHaveAttribute("aria-invalid","true");
  }
  await panel.getByRole("button",{name:"Apply settings"}).click();
  await expect(words).toHaveCount(0);
  await input.fill("5");
  await expect(error).toBeEmpty();
  await expect(input).not.toHaveAttribute("aria-invalid","true");
 }
 const leading=panel.getByLabel("Leading symbols");
 await leading.fill("6");
 await panel.getByLabel("Padding type").selectOption("none");
 await expect(leading).toBeHidden();
 await panel.getByRole("button",{name:"Apply settings"}).click();
 expect(await words.allTextContents()).not.toEqual(previous);
 await panel.getByRole("button",{name:"Reset to defaults"}).click();
 await expect(leading).toHaveValue("2");
 await expect(panel.locator(".passphrase-field-error").filter({hasText:"Enter"})).toHaveCount(0);
});

test("remembering passphrase settings saves applied values independently of personal words", async ({page})=>{
 await page.goto("http://127.0.0.1:8765/web/");
 const panel=page.locator("#xkpasswd-panel");
 const remember=panel.getByLabel("Remember these settings on this browser");
 const wordCount=panel.getByLabel("Word count");
 const apply=panel.getByRole("button",{name:"Apply settings"});
 await expect(remember).toBeVisible();
 await expect(remember).not.toBeChecked();
 await expect(wordCount).toBeHidden();
 await remember.check();
 await panel.locator("summary").click();
 await wordCount.fill("4");
 await apply.click();
 await wordCount.fill("5");
 await page.reload();
 await expect(remember).toBeVisible();
 await expect(remember).toBeChecked();
 await panel.locator("summary").click();
 await expect(wordCount).toHaveValue("4");
 await page.locator("#dictionary summary").click();
 await expect(page.getByLabel("Remember personal words on this browser")).not.toBeChecked();
 await panel.getByRole("button",{name:"Reset to defaults"}).click();
 await page.reload();
 await panel.locator("summary").click();
 await expect(remember).toBeChecked();
 await expect(wordCount).toHaveValue("3");
 await wordCount.fill("4");
 await apply.click();
 await remember.uncheck();
 await page.reload();
 await panel.locator("summary").click();
 await expect(remember).not.toBeChecked();
 await expect(wordCount).toHaveValue("3");
});

test("space padding is visible and copied exactly, and a failed Apply clears old results",async({page,context})=>{
 await context.grantPermissions(["clipboard-read","clipboard-write"]);
 await page.goto("http://127.0.0.1:8765/web/");
 const panel=page.locator("#xkpasswd-panel");
 await expect(panel.locator("code")).toHaveCount(5);
 await page.locator("#dictionary summary").click();
 await page.locator("#source").selectOption("custom");
 await page.locator("#import").setInputFiles({name:"short.txt",mimeType:"text/plain",buffer:Buffer.from("fern\npine")});
 await panel.locator("summary").click();
 await panel.getByLabel("Padding symbol type").selectOption("fixed");
 await panel.locator('[name="paddingSymbol"]').fill(" ");
 await panel.getByRole("button",{name:"Apply settings"}).click();
 const first=panel.locator(".password-row").first();
 await expect(first.locator("small")).toHaveText("2 leading spaces, 2 trailing spaces");
 const rendered=await first.locator("code").innerText();
 expect(rendered).toMatch(/^ {2}\S.*\S {2}$/);
 await first.getByRole("button").click();
 await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(rendered);
 await panel.getByLabel("Shortest word").fill("8");
 await panel.getByRole("button",{name:"Apply settings"}).click();
 await expect(panel.getByRole("status")).toContainText("Your word list has no 8-letter words");
 await expect(panel.locator(".password-list")).toBeEmpty();
 await panel.getByLabel("Shortest word").fill("4");
 await panel.getByRole("button",{name:"Apply settings"}).click();
 await expect(panel.locator("code")).toHaveCount(5);
});
