// Writes the English UI strings to packages/core/src/ui-catalog.json for the server's background translator.
import { writeFileSync } from 'node:fs';
import { CATALOG_EN } from '../src/lib/strings';
const out = new URL('../../../packages/core/src/ui-catalog.json', import.meta.url);
writeFileSync(out, JSON.stringify(CATALOG_EN, null, 0));
console.log(`catalog: ${CATALOG_EN.length} strings → ${out.pathname}`);
