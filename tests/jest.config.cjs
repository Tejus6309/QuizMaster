module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['**/*.test.jsx'],
  setupFiles: ['<rootDir>/setup.cjs'],
  setupFilesAfterEnv: ['@testing-library/jest-dom'],
  transform: {
    '^.+\\.[jt]sx?$': ['babel-jest', {
      presets: [
        [require.resolve('@babel/preset-env'), { targets: { node: 'current' } }],
        [require.resolve('@babel/preset-react'), { runtime: 'automatic' }],
      ],
    }],
  },
  // Tests and app must use the same React instance.
  moduleNameMapper: {
    '^react$': '<rootDir>/../node_modules/react',
    '^react/(.*)$': '<rootDir>/../node_modules/react/$1',
    '^react-dom$': '<rootDir>/../node_modules/react-dom',
    '^react-dom/(.*)$': '<rootDir>/../node_modules/react-dom/$1',
  },
}
