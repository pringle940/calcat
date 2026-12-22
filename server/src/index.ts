/**
 * CalCAT realtime proxy — a Cloudflare Worker.
 *
 * GET /realtime → Caltrain TripUpdates + VehiclePositions from 511.org, decoded from
 * GTFS-Realtime protobuf into the small JSON shape in src/data/realtime/types.ts.
 * Keeps the 511 API key off the phone and caches responses so every rider shares
 * one upstream fetch. 511's default limit is 60 requests/hour per key and each
 * refresh makes 2 requests, so the default cache is 120 s. Ask 511 for a higher
 * limit, then lower CACHE_SECONDS (e.g. 20) in wrangler.toml.
 */
import GtfsRealtimeBindings from 'gtfs-realtime-bindings';

interface Env {
  SF511_API_KEY: string;
  CACHE_SECONDS?: string;
}

const { FeedMessage } = GtfsRealtimeBindings.transit_realtime;
const BASE = 'https://api.511.org/transit';

async function fetchFeed(kind: 'tripupdates' | 'vehiclepositions', key: string) {
  const res = await fetch(`${BASE}/${kind}?api_key=${encodeURIComponent(key)}&agency=CT`);
  if (!res.ok) throw new Error(`511 ${kind}: HTTP ${res.status}`);
  const msg = FeedMessage.decode(new Uint8Array(await res.arrayBuffer()));
  // longs → numbers, enums → strings ("CANCELED", "SKIPPED", …)
  return FeedMessage.toObject(msg, { longs: Number, enums: String, defaults: false }) as any;
}

function trim(trips: any, vehicles: any) {
  const tripUpdates = (trips.entity ?? [])
    .filter((e: any) => e.tripUpdate?.trip?.tripId)
    .map((e: any) => {
      const tu = e.tripUpdate;
      return {
        tripId: tu.trip.tripId,
        canceled: tu.trip.scheduleRelationship === 'CANCELED' || undefined,
        delay: tu.delay,
        stops: (tu.stopTimeUpdate ?? []).map((s: any) => ({
          stopId: s.stopId,
          stopSequence: s.stopSequence,
          arrivalDelay: s.arrival?.delay,
          arrivalTime: s.arrival?.time,
          departureDelay: s.departure?.delay,
          departureTime: s.departure?.time,
          skipped: s.scheduleRelationship === 'SKIPPED' || undefined,
        })),
      };
    });

  const vehicleList = (vehicles.entity ?? [])
    .filter((e: any) => e.vehicle?.position)
    .map((e: any) => ({
      tripId: e.vehicle.trip?.tripId,
      lat: e.vehicle.position.latitude,
      lon: e.vehicle.position.longitude,
      bearing: e.vehicle.position.bearing,
      stopId: e.vehicle.stopId,
      timestamp: e.vehicle.timestamp,
    }));

  return { fetchedAt: Math.floor(Date.now() / 1000), tripUpdates, vehicles: vehicleList };
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (url.pathname === '/health') return new Response('ok', { headers: cors });
    if (url.pathname !== '/realtime') return new Response('Not found', { status: 404, headers: cors });
    if (!env.SF511_API_KEY) return Response.json({ error: 'SF511_API_KEY not set' }, { status: 500, headers: cors });

    const cacheSeconds = Number(env.CACHE_SECONDS) || 120;
    const cache = caches.default;
    const cacheKey = new Request(`${url.origin}/realtime`);
    const hit = await cache.match(cacheKey);
    if (hit) return hit;

    try {
      const [trips, vehicles] = await Promise.all([
        fetchFeed('tripupdates', env.SF511_API_KEY),
        fetchFeed('vehiclepositions', env.SF511_API_KEY),
      ]);
      const res = Response.json(trim(trips, vehicles), {
        headers: { ...cors, 'Cache-Control': `public, max-age=${cacheSeconds}` },
      });
      ctx.waitUntil(cache.put(cacheKey, res.clone()));
      return res;
    } catch (e) {
      return Response.json({ error: (e as Error).message }, { status: 502, headers: cors });
    }
  },
};
