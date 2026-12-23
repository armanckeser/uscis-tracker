// Seeds a self-hosted tracker with the sample household (src/lib/sample.ts), for
// screenshots and demos. Every name, receipt number and date is made up.
//
//   npx tsx scripts/seed-demo.ts http://localhost:4000
import * as http from "../src/lib/backend/http";
import { seedSample } from "../src/lib/sample";

const base = process.argv[2] ?? "http://localhost:4000";
const fetchFrom = globalThis.fetch;
globalThis.fetch = (path, init) => fetchFrom(new URL(String(path), base), init);

await seedSample(http);
console.log("seeded");
