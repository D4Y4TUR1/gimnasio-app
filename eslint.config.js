// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // firestore-tests/ es un proyecto aparte (pruebas de reglas con sus propias dependencias)
    ignores: ['dist/*', 'firestore-tests/*'],
  },
]);
