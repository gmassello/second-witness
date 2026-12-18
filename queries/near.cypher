MATCH (s:Station)-[t:STATS {month: $month}]->()
WHERE s.lat IS NOT NULL AND s.lon IS NOT NULL AND (coalesce(t.nights, 0) > 0 OR coalesce(t.orbits, 0) > 0)
WITH s, t, point.distance(point({latitude: s.lat, longitude: s.lon}), point({latitude: $lat, longitude: $lon})) / 1000.0 AS km
WHERE km >= $min_km AND km <= $max_km
RETURN s.code AS station, s.lat AS lat, s.lon AS lon, s.site AS site, t.status AS status,
       t.az AS az, t.alt AS alt, coalesce(t.nights, 0) AS nights, coalesce(t.orbits, 0) AS orbits, round(km, 1) AS km
ORDER BY km, station
