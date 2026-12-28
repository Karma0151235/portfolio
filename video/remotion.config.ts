import { Config } from '@remotion/cli/config'

Config.setEntryPoint('src/index.ts')
Config.setVideoImageFormat('jpeg')
Config.setCodec('h264')
// macOS: Remotion's downloaded headless shell crashes (icudtl.dat not found in bundle); the installed Chrome works
if (process.platform === 'darwin') Config.setBrowserExecutable('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
