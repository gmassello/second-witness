MATCH (s:Station)-[t:STATS {month: $month}]->()
WHERE s.lat IS NOT NULL AND s.lon IS NOT NULL
RETURN s.code AS station, s.lat AS lat, s.lon AS lon, s.site AS site, t.status AS status,
       t.az AS az, t.alt AS alt, coalesce(t.nights, 0) AS nights, coalesce(t.orbits, 0) AS orbits
ORDER BY station
