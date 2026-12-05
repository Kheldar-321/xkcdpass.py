import {test,expect} from "@playwright/test";
test("browser generation and personal dictionary lifecycle",async({page,context})=>{
 await context.grantPermissions(["clipboard-read","clipboard-write"]);
 const external=[];page.on("request",r=>{if(!r.url().startsWith("http://127.0.0.1:8765/"))external.push(r.url());});
 await page.goto("http://127.0.0.1:8765/web/");
 await expect(page.locator("#status")).toContainText("25785 unique active words");
 await expect(page.locator("article")).toHaveCount(8);
 await expect(page.locator("article code")).toHaveCount(60);
 for(const [i,count] of [10,10,10,10,5,5,5,5].entries())await expect(page.locator("article").nth(i).locator("code")).toHaveCount(count);
 await expect(page.locator(".copy-icon")).toHaveCount(60);
 await expect(page.locator(".entropy-summary")).toHaveCount(8);
 await expect(page.locator(".entropy-summary").first()).toHaveText("Estimated entropy: 53.6 bits");
 await expect(page.locator("footer")).toContainText("knows the generator’s settings");
 await expect(page.locator(".password-row").first().locator("button svg")).toHaveCount(1);
 const first=page.locator("article code").first(),password=await first.textContent();
 await page.getByRole("button",{name:"Copy",exact:true}).first().click();
 await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(password);
 await expect(page.getByRole("button",{name:"Copied",exact:true})).toHaveCount(1);
 await page.locator("#source").selectOption("original");
 await expect(page.locator("#status")).toContainText("7772 unique active words");
 await page.locator("#import").setInputFiles({name:"personal.txt",mimeType:"text/plain",buffer:Buffer.from("apple\nAPPLE\npears\n123\n")});
 await expect(page.locator("#status")).toContainText("2 personal words");
 await page.locator("#source").selectOption("custom");
 await expect(page.locator("#status")).toContainText("2 unique active words");
 await expect(page.locator("article code")).toHaveCount(60);
 for(const [i,count] of [10,10,10,10,5,5,5,5].entries())await expect(page.locator("article").nth(i).locator("code")).toHaveCount(count);
 await page.locator("#remember").check();
 await page.reload();
 await expect(page.locator("#status")).toContainText("2 personal words");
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
 await expect(page.locator("#status")).toContainText("0 personal words");
 expect(external).toEqual([]);
});

test("custom random controls and layout",async({page,context})=>{await context.grantPermissions(["clipboard-read","clipboard-write"]);await page.goto("http://127.0.0.1:8765/web/");const panel=page.locator("#custom-random"),rows=panel.locator("code"),slider=panel.locator("#random-length");await expect(rows).toHaveCount(5);await expect(slider).toHaveValue("32");await expect(page.locator("article h2").nth(4)).toHaveText("Custom Random Password Generator");expect(await panel.evaluate(e=>getComputedStyle(e).gridColumn)).toBe("1 / -1");const before=await rows.allTextContents();await slider.evaluate(e=>{e.value="8";e.dispatchEvent(new Event("input",{bubbles:true}));});await expect(panel.locator("output")).toHaveText("8");expect(await rows.allTextContents()).toEqual(before);await slider.dispatchEvent("change");expect((await rows.allTextContents()).every(p=>p.length===8)).toBeTruthy();await panel.locator("#random-numbers").uncheck();await panel.locator("#random-symbols").uncheck();expect((await rows.allTextContents()).every(p=>/^[A-Za-z]{8}$/.test(p))).toBeTruthy();await expect(panel.locator(".entropy-summary")).toHaveText("Estimated entropy: "+(8*Math.log2(52)).toFixed(1)+" bits");await slider.fill("128");await slider.dispatchEvent("change");expect((await rows.allTextContents()).every(p=>p.length===128)).toBeTruthy();const old=await rows.allTextContents();await panel.locator("#random-refresh").click();expect(await rows.allTextContents()).not.toEqual(old);const pw=await rows.first().textContent();await panel.getByRole("button",{name:"Copy",exact:true}).first().click();await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(pw);await page.locator("#generate").click();await expect(slider).toHaveValue("128");await expect(panel.locator("#random-symbols")).not.toBeChecked();});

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
