#!/usr/bin/env node

import { validateLocalized } from './lib/validate-localized.mjs';

validateLocalized('metadata').catch((error) => {
  console.error(`Metadata validation failed: ${error.message}`);
  process.exitCode = 1;
});
