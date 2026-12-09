// Learn more about Vitest configuration options at https://vitest.dev/config/
//
// Created with `ng generate config vitest`, which also set `"runnerConfig": true` on the test
// target in angular.json. The CLI still controls test discovery (test.include, test.projects).

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Each lab has a whole-page spec. Its first test renders the entire page in jsdom and takes
    // 2-4 s, close to Vitest's 5 s default, so it can time out on a busy or slower machine.
    testTimeout: 15_000,
  },
});
