#!/usr/bin/env node

import { validateLocalized } from './lib/validate-localized.mjs';

validateLocalized('messages').catch((error) => {
  console.error(`Messages validation failed: ${error.message}`);
  process.exitCode = 1;
});
