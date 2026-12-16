const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

module.exports = (config) => {
  const host = process.env.TRIPSHARE_EMULATOR_BUILD === '1' ? '10.0.2.2' : process.env.TRIPSHARE_LAN_HOST;
  if (!host) return config;
  const octets = host.split('.').map(Number);
  const privateHost = octets.length === 4 && octets.every((n) => Number.isInteger(n) && n >= 0 && n <= 255) &&
    (octets[0] === 10 || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) || (octets[0] === 192 && octets[1] === 168));
  if (host !== '10.0.2.2' && (!/^[0-9.]+$/.test(host) || !privateHost)) throw new Error('LAN host must be a private IPv4 address');
  config = withAndroidManifest(config, (mod) => {
    mod.modResults.manifest.application[0].$['android:networkSecurityConfig'] = '@xml/tripshare_emulator_network';
    return mod;
  });
  return withDangerousMod(config, ['android', async (mod) => {
    const dir = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
    await fs.promises.mkdir(dir, { recursive: true });
    await fs.promises.writeFile(path.join(dir, 'tripshare_emulator_network.xml'),
      '<network-security-config><base-config cleartextTrafficPermitted="false"/>' +
      `<domain-config cleartextTrafficPermitted="true"><domain includeSubdomains="false">${host}</domain></domain-config></network-security-config>`);
    return mod;
  }]);
};
