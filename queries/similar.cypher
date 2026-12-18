MATCH (s:Station {code: $station})-[t:STATS {month: $month}]->(m:Month)
WHERE t.sig IS NOT NULL
MATCH (o:Station)-[u:STATS]->(m)
WHERE o <> s AND u.sig IS NOT NULL
WITH o, u, round(vector.similarity.cosine(t.sig, u.sig), 4) AS score
RETURN o.code AS station, o.country AS country, score, u.orbits AS orbits, u.status AS status
ORDER BY score DESC, station
LIMIT 5
