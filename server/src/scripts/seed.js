import 'dotenv/config';
import '../lib/dns.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'csv-parse/sync';
import mongoose from 'mongoose';
import Entry from '../models/Entry.js';
import { importEntries } from '../lib/importer.js';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../data/seed-dictionary.csv');
const rows = parse(fs.readFileSync(file, 'utf8'), { columns: true, skip_empty_lines: true }).map((r) => ({
  tiv: r.tiv, english: r.english, pos: r.pos, source: r.source, verified: r.verified === '1',
}));

await mongoose.connect(process.env.MONGODB_URI);
await Entry.syncIndexes();
console.log(await importEntries(rows));
await mongoose.disconnect();
