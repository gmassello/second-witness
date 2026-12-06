OPTIONAL MATCH (pm:Month) WHERE pm.id < $month
WITH max(pm.id) AS prev
MATCH (s:Station)-[t:STATS {month: $month}]->()
OPTIONAL MATCH (s)-[b:STATS {month: prev}]->()
WITH s, t, b, coalesce(b.detections, 0) > 0 AND coalesce(b.orbits, 0) = 0 AND coalesce(t.orbits, 0) > 0 AS back
WHERE t.change IS NOT NULL OR t.lost > 0 OR t.upload IN ['late', 'dark', 'silent'] OR back
RETURN s.code AS station, s.country AS country, CASE WHEN back THEN 'returned' ELSE t.change END AS change, t.lost AS lost, t.status AS status,
       t.upload AS upload, t.last_upload AS last_upload, t.orbits AS orbits, t.partners AS partners,
       CASE WHEN back THEN b.detections END AS detections_before
ORDER BY lost DESC, station
