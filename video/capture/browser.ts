/**
 * How to start the browser that films the site: always muted. macOS draws the model on the graphics card with its
 * installed Chrome; elsewhere Playwright's own (`npx playwright install chromium`) draws it in software, which looks
 * the same and takes about half a second a frame.
 */
export function launchOptions() {
  // letters sit where the type wants them, not rounded to whole pixels
  const args = ['--mute-audio', '--ignore-gpu-blocklist', '--font-render-hinting=none']
  return process.platform === 'darwin'
    ? { channel: 'chrome', args: [...args, '--enable-gpu', '--use-angle=metal'] }
    : { args: [...args, '--disable-gpu-compositing', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
}
