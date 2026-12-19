module.exports = {
  roots: ["<rootDir>/src"],
  testEnvironment: "<rootDir>/test/jsdom-environment.cjs",
  setupFiles: ["react-app-polyfill/jsdom"],
  resetMocks: true,
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "\\.(css|png)$": "<rootDir>/test/static-asset.cjs",
  },
  transform: {
    "^.+\\.(mjs|jsx?)$": ["babel-jest", {
      presets: [
        ["@babel/preset-env", { targets: { node: "current" } }],
        ["@babel/preset-react", { runtime: "automatic" }],
      ],
    }],
  },
};
