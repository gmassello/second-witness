MATCH (s:Station {code: $station})-[t:STATS]->(m:Month)
OPTIONAL MATCH (s)-[e:SHARED]-(p:Station)
WHERE e.month = m.id
WITH s, t, m, e, p
ORDER BY m.id, e.meteors DESC, p.code
WITH s, t, m, collect(CASE WHEN p IS NULL THEN NULL ELSE {partner: p.code, meteors: e.meteors} END) AS partners
OPTIONAL MATCH (pm:Month)
WHERE pm.id < m.id
WITH s, t, m, partners, max(pm.id) AS prev
OPTIONAL MATCH (s)-[g:SHARED]-(q:Station)-[u:STATS]->(m)
WHERE t.lost > 0 AND g.month = prev AND u.change IN ['stopped', 'possibly_moved']
WITH s, t, m, partners, prev, g, q
ORDER BY g.meteors DESC, q.code
WITH s, t, m, partners, prev, collect(CASE WHEN q IS NULL THEN NULL ELSE {partner: q.code, meteors: g.meteors} END) AS gone
RETURN m.id AS month, m.partial AS partial, t.status AS status, t.nights AS nights, t.detections AS detections,
       t.orbits AS orbits, t.partners AS partner_count, partners, t.lost AS lost, gone, prev AS gone_month, t.change AS change,
       CASE WHEN t.lost > 0 THEN 'lost_partner' WHEN t.partners = 0 AND t.nights > 0 THEN 'no_partner' END AS mark
ORDER BY month
