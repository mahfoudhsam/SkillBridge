const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', 'coverage/*'],
    rules: {
      // Textes en français : les apostrophes dans le JSX sont voulues.
      'react/no-unescaped-entities': 'off',
      // axios s'utilise en import par défaut (axios.create, axios.isAxiosError).
      'import/no-named-as-default-member': 'off',
    },
  },
]);
