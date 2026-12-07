export async function locationCoordinates(location: string): Promise<[number, number] | null> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  if (!token || !location) return null;
  try {
    const params = new URLSearchParams({access_token:token, country:"mz", language:"pt", limit:"1"});
    const response = await fetch("https://api.mapbox.com/geocoding/v5/mapbox.places/" + encodeURIComponent(location) + ".json?" + params, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const center = (await response.json()).features?.[0]?.center;
    return Array.isArray(center) && center.length === 2 && center.every(Number.isFinite) ? [center[0],center[1]] : null;
  } catch { return null; }
}
