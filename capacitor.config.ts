import type { CapacitorConfig } from '@capacitor/cli'
const config: CapacitorConfig = {
 appId: 'io.github.zaidansr.repart',
 appName: 'FindHardware',
 webDir: 'dist-native',
 backgroundColor: '#ffffff',
 server: { hostname: 'localhost', androidScheme: 'https', iosScheme: 'capacitor' },
}
export default config
