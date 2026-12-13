
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",

  roots: ["<rootDir>/tests"],

  testMatch: ["**/*.test.ts"],

  clearMocks: true,

  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: "tsconfig.test.json"
      }
    ]
  },

  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/server.ts",
    "!src/scripts/**",
    "!src/types/**"
  ],

  coverageDirectory: "coverage",

  coverageReporters: [
    "text",
    "html",
    "json-summary",
    "lcov"
  ],

  testTimeout: 30000
};
