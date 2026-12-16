// React Native 0.83 ships a Foojay version that references an API removed in Gradle 9.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'node_modules', '@react-native', 'gradle-plugin', 'settings.gradle.kts');
if (fs.existsSync(file)) {
  const source = fs.readFileSync(file, 'utf8');
  const updated = source.replace(
    'id("org.gradle.toolchains.foojay-resolver-convention").version("0.5.0")',
    'id("org.gradle.toolchains.foojay-resolver-convention").version("1.0.0")'
  );
  if (source !== updated) fs.writeFileSync(file, updated);
}
