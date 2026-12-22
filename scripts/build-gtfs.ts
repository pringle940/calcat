/**
 * Downloads the Caltrain GTFS static feed and writes assets/gtfs/caltrain.json.
 *
 *   SF511_API_KEY=xxxx npm run gtfs            # from 511.org (operator CT)
 *   GTFS_URL=https://…/caltrain.zip npm run gtfs
 *   GTFS_ZIP=./caltrain.zip npm run gtfs        # from a local zip
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { strFromU8, unzipSync } from 'fflate';
import { buildBundle, parseCsv } from './gtfs-parse';

const OUT = resolve(__dirname, '../assets/gtfs/caltrain.json');

async function getZip(): Promise<Uint8Array> {
  if (process.env.GTFS_ZIP) return new Uint8Array(readFileSync(process.env.GTFS_ZIP));
  const key = process.env.SF511_API_KEY;
  const url =
    process.env.GTFS_URL ??
    (key ? `https://api.511.org/transit/datafeeds?api_key=${encodeURIComponent(key)}&operator_id=CT` : null);
  if (!url) {
    throw new Error('Set SF511_API_KEY (free at https://511.org/open-data/token), GTFS_URL, or GTFS_ZIP.');
  }
  console.log(`Downloading GTFS from ${url.replace(/api_key=[^&]+/, 'api_key=***')}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function main() {
  const zip = unzipSync(await getZip());
  const files: Record<string, string> = {};
  for (const [path, bytes] of Object.entries(zip)) {
    const name = path.split('/').pop()!;
    if (name.endsWith('.txt')) files[name] = strFromU8(bytes);
  }
  const feedInfo = files['feed_info.txt'] ? parseCsv(files['feed_info.txt'])[0] : undefined;
  const version = feedInfo?.feed_version || new Date().toISOString().slice(0, 10);
  const bundle = buildBundle(files, version);
  writeFileSync(OUT, JSON.stringify(bundle));
  console.log(
    `Wrote ${OUT}: ${bundle.stations.length} stations, ${bundle.trips.length} trips, ${bundle.services.length} services.`,
  );
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
