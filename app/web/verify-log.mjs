// 验证普通版日志策略：快请求不记、慢/失败才记
import puppeteer from "puppeteer-core";
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://127.0.0.1:5199";
const U = process.env.CQUPT_USER, P = process.env.CQUPT_PASS;
if (!U || !P) { console.error("需要 CQUPT_USER / CQUPT_PASS"); process.exit(1); }
const b = await puppeteer.launch({
  executablePath: CHROME, headless: "new",
  args: ["--disable-web-security", "--user-data-dir=" + process.cwd() + "\\.chrome-log-" + Date.now(), "--no-first-run"],
});
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
await p.goto(BASE + "/#/login", { waitUntil: "networkidle2", timeout: 30000 });
await new Promise(r => setTimeout(r, 800));
await p.evaluate((u, pw) => {
  const ins = [...document.querySelectorAll("input")];
  const set = (el, v) => { el.focus(); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
  set(ins[0], u); set(ins[1], pw);
}, U, P);
await new Promise(r => setTimeout(r, 300));
await p.evaluate(() => document.querySelector(".btn")?.click());
await new Promise(r => setTimeout(r, 6000));
const r = await p.evaluate(() => ({
  hash: location.hash,
  amt: document.querySelector(".bc-amount")?.textContent?.trim() ?? null,
  reqLogs: JSON.parse(localStorage.getItem("cqupt.reqLogs") || "[]").length,
  bad: JSON.parse(localStorage.getItem("cqupt.badResponses") || "[]").length,
  logBlock: !!document.querySelector(".maker.req"),
}));
console.log(JSON.stringify(r, null, 2));
await b.close();
