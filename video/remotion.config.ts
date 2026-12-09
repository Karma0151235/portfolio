import { Config } from '@remotion/cli/config'

Config.setEntryPoint('src/index.ts')
Config.setVideoImageFormat('jpeg')
Config.setCodec('h264')
// Remotion's downloaded headless shell crashes on this Mac (icudtl.dat not found in bundle); the installed Chrome works
Config.setBrowserExecutable('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
