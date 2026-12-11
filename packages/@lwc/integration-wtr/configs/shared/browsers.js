import { createRequire } from 'node:module';
import { playwrightLauncher } from '@web/test-runner-playwright';

const require = createRequire(import.meta.url);

export const startTimeoutMS = 60 * 1000;
export const endTimeoutMS = 5 * 60 * 1000;

/** @type {(options: typeof import('../../helpers/options.js')) => import("@web/test-runner").BrowserLauncher[]} */
export function getBrowsers(options) {
    if (options.USE_SAUCE) {
        if (!options.SAUCE_USERNAME || !options.SAUCE_ACCESS_KEY || !options.SAUCE_TUNNEL_ID) {
            throw new Error(
                `SAUCE_USERNAME, SAUCE_ACCESS_KEY, and SAUCE_TUNNEL_ID must be configured in CI`
            );
        }
        // Loaded lazily: the module detects the local IP on import via `ip route`, which throws
        // in environments without iproute2 (e.g. the Playwright Docker image).
        const { createSauceLabsLauncher } = require('@web/test-runner-saucelabs');
        const sauceLabsLauncher = createSauceLabsLauncher(
            {
                user: options.SAUCE_USERNAME,
                key: options.SAUCE_ACCESS_KEY,
            },
            {
                tunnelName: options.SAUCE_TUNNEL_ID,
            }
        );
        return options.LEGACY_BROWSERS
            ? [
                  sauceLabsLauncher({
                      browserName: 'chrome',
                      browserVersion: 'latest-2',
                  }),
                  sauceLabsLauncher({
                      browserName: 'safari',
                      browserVersion: 'latest-2',
                      platformName: 'Mac 13', // update with new releases
                  }),
              ]
            : [
                  sauceLabsLauncher({
                      browserName: 'chrome',
                      browserVersion: 'latest',
                  }),
                  sauceLabsLauncher({
                      browserName: 'firefox',
                      browserVersion: 'latest',
                  }),
                  sauceLabsLauncher({
                      browserName: 'safari',
                      browserVersion: 'latest',
                  }),
              ];
    } else {
        const browsers = options.BROWSERS?.split(',') ?? ['chromium', 'firefox', 'webkit'];
        return browsers.map((product) => {
            // WebKit on Linux (e.g. GitHub Actions) can be slow to launch; give it more time in CI.
            const launchOptions =
                options.CI && product === 'webkit' ? { timeout: startTimeoutMS } : undefined;
            return playwrightLauncher({ product, ...(launchOptions && { launchOptions }) });
        });
    }
}
