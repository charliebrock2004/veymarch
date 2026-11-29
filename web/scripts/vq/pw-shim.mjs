// Playwright shim for vq.mjs, loaded by scripts/lib/harness.mjs through the PLAYWRIGHT environment variable.
//   VQ_CDP=http://127.0.0.1:9222  attach to a browser that is already running (a phone over `adb forward`, or a desktop Chrome
//                                 started with --remote-debugging-port) instead of launching one; its own viewport is used
//   VQ_CHROME=/path/to/chrome     launch this browser binary instead of Playwright's Chromium
//   VQ_HEADED=1                   launch with a window (some GPUs are only used by a headed browser)
import * as pw from "playwright";

const launch = pw.chromium.launch.bind(pw.chromium);
export const chromium = {
  launch: async (o = {}) => {
    const cdp = process.env.VQ_CDP;
    if (!cdp) return launch({ ...o, ...(process.env.VQ_CHROME ? { executablePath: process.env.VQ_CHROME } : {}), ...(process.env.VQ_HEADED ? { headless: false } : {}) });
    const browser = await pw.chromium.connectOverCDP(cdp);
    // an attached browser keeps its own profile and screen: hand back its default context
    return { newContext: async () => browser.contexts()[0] ?? browser.newContext(), close: () => browser.close() };
  },
};
export default { chromium };
