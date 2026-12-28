import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

// Electron's utility process owns both sockets. This is the exact name macOS shows in
// the firewall prompt. Direct UDP announcements do not register a Bonjour service.
export function signMac(app) {
  const helper = join(app, 'Contents/Frameworks/King of Marcos Helper.app');
  const plist = join(helper, 'Contents/Info.plist');
  const run = (name, ...args) => execFileSync(name, args, { stdio: 'pipe' });
  const name = 'King of Marcos Helper';
  for (const key of ['CFBundleName', 'CFBundleDisplayName']) run('/usr/bin/plutil', '-replace', key, '-string', name, plist);
  run('/usr/bin/plutil', '-replace', 'NSLocalNetworkUsageDescription', '-string',
    'King of Marcos Helper finds games and accepts connections from friends on your local network.', plist);
  run('/usr/bin/codesign', '--force', '--sign', '-', helper);
  run('/usr/bin/codesign', '--force', '--deep', '--sign', '-', app);
  run('/usr/bin/codesign', '--verify', '--strict', helper);
  run('/usr/bin/codesign', '--verify', '--deep', '--strict', app);
}
