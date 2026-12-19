MATCH (s:Station)-[t:STATS {month: $month}]->()
WHERE t.status = 'running_no_partner' AND ($country IS NULL OR s.country = $country)
OPTIONAL MATCH (s)-[h:STATS]->()
WITH s, t, count(h) AS seen, sum(CASE WHEN h.orbits > 0 OR h.detections = 0 THEN 1 ELSE 0 END) AS against
MATCH (m:Month)
WITH s, t, seen, against, count(m) AS months
RETURN s.code AS station, s.country AS country, t.status AS status, t.nights AS nights, t.detections AS detections,
       t.az AS az, t.alt AS alt, t.upload AS upload, t.last_upload AS last_upload,
       months > 1 AND seen = months AND against = 0 AS not_in_pipeline, t.cause AS cause, t.cause_night AS cause_night, t.cause_url AS cause_url, t.quiet_nights AS quiet_nights
ORDER BY detections DESC, station
