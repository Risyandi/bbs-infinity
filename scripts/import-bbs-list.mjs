/**
 * Builds backend/src/data/bbs-directory.json from the read-only Telnet BBS Guide
 * files in bulletin-board-system/. Run with: npm run import:bbs
 *
 * It only reads from bulletin-board-system/. It exits with an error when the
 * parsed count does not match the list's own total, or when validation fails.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBbsDirectory } from '../backend/src/domain/bbs.js';
import { buildDirectory } from './bbs-list/build-directory.mjs';
import { parseFullList } from './bbs-list/parse-full-list.mjs';
import { parseSyncterm } from './bbs-list/parse-syncterm.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = join(root, 'bulletin-board-system');
const FULL_LIST = 'full_Nov_26.txt';
const SYNCTERM = 'syncterm.lst';
const OUTPUT = join(root, 'backend', 'src', 'data', 'bbs-directory.json');
const SHOWN_WARNINGS = 15;

const full = parseFullList(await readFile(join(SOURCE_DIR, FULL_LIST), 'utf8'));
const syncterm = parseSyncterm(await readFile(join(SOURCE_DIR, SYNCTERM), 'utf8'));

if (full.declaredTotal !== full.records.length) {
  console.error(`Parsed ${full.records.length} entries, but the list says ${full.declaredTotal}.`);
  process.exit(1);
}
if (!full.edition) {
  console.error('Could not read the list edition from the header.');
  process.exit(1);
}

const { directory, warnings } = buildDirectory({
  records: full.records,
  syncterm,
  source: {
    files: [FULL_LIST, SYNCTERM],
    edition: full.edition,
    publisher: 'The BBS Corner Telnet BBS Guide',
    url: 'https://www.telnetbbsguide.com/',
  },
});

// Same validation the backend runs at startup, so a bad file never ships.
parseBbsDirectory(directory);
await writeFile(OUTPUT, `${JSON.stringify(directory, null, 2)}\n`, 'utf8');

const allWarnings = [...full.warnings, ...warnings];
console.log(`Wrote ${directory.entries.length} entries (edition ${full.edition}) to ${OUTPUT}`);
console.log(`${allWarnings.length} warnings`);
for (const warning of allWarnings.slice(0, SHOWN_WARNINGS)) console.log(`  - ${warning}`);
if (allWarnings.length > SHOWN_WARNINGS) console.log(`  ... and ${allWarnings.length - SHOWN_WARNINGS} more`);
