import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") errors.push(m.text());
  });
  const click = (text) =>
    p.getByText(text, { exact: true }).first().click({ timeout: 5000 });
  const snap = async (name) => {
    await p.waitForTimeout(850);
    await p.screenshot({ path: process.env.TEMP + "/" + name + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  };
  await p.goto(process.env.URL || "http://127.0.0.1:5173/", {
    waitUntil: "networkidle",
  });
  await snap("taka-home");
  for (const width of [320, 768, 1024]) {
    await p.setViewportSize({ width, height: 830 });
    await snap("taka-" + width);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("taka-mobile");
  await click("Try Live Demo");
  await click("Fake Currency");
  await click("Analyze Currency");
  await p
    .getByRole("heading", { name: "Fake Currency" })
    .waitFor({ timeout: 8000 });
  await snap("taka-output");
  await Promise.all([
    p.waitForEvent("download"),
    click("Download Demo Report"),
  ]);
  await click("Scan Again");
  await click("Open Camera");
  await click("Capture");
  await click("Retake");
  await click("Capture");
  await click("Use photo");
  await p.getByLabel("Rotate").click();
  await click("Back");
  await p
    .locator("input[type=file]")
    .setInputFiles(process.env.TEMP + "/taka-mobile.png");
  await p.getByText("Replace").waitFor();
  assert.equal(
    await p.getByRole("button", { name: "Real Currency" }).count(),
    0,
  );
  await click("Analyze Currency");
  await p.getByRole("heading", { name: "Manual review needed" }).waitFor();
  await click("Scan Again");
  for (const [path, title] of [
    ["fake_notes/note_008/note_008_1.jpg", "Fake Currency"],
    ["real_notes/note_006/note_006_1.jpg", "Real Currency"],
  ]) {
    await p.locator("input[type=file]").setInputFiles("../JaalTaka/" + path);
    await p.getByText("Replace").waitFor();
    await click("Analyze Currency");
    await p.getByRole("heading", { name: title }).waitFor();
    await snap(title.split(" ")[0]);
    await click("Scan Again");
  }
  await click("Try Sample Demo");
  await click("Real Currency");
  await click("Analyze Currency");
  await p
    .getByRole("heading", { name: "Real Currency" })
    .waitFor({ timeout: 8000 });
  await p.setViewportSize({ width: 1280, height: 800 });
  await click("Scan History");
  await click("Total demo scans");
  await snap("taka-history");
  await p.getByLabel("Details").first().click();
  await p.getByLabel("Close").click();
  await Promise.all([p.waitForEvent("download"), click("Export CSV")]);
  await click("Clear history");
  await click("Delete all");
  await click("No demo scans yet");
  await click("About");
  await p.getByLabel("Change theme").click();
  await p.getByLabel(/English/).click();
  await snap("taka-about");
  assert.deepEqual(errors, []);
  console.log("Smoke test passed");
} finally {
  await browser.close();
}
