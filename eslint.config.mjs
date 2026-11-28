import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [...nextVitals, { ignores: ['.next/**', 'data/**', 'coverage/**'] }];

export default config;
