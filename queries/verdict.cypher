MATCH (x:Station {code: $station})
OPTIONAL MATCH (x)-[tx:STATS {month: $month}]->()
OPTIONAL MATCH (x)-[s:SHARED {month: $month}]-(p:Station)-[:STATS {month: $month}]->()
WITH x, tx, count(p) AS partners, collect(CASE WHEN s.two_station > 0 THEN {other: p.code, n: s.two_station} END) AS solo
OPTIONAL MATCH (x)-[c:COULD_PAIR {month: $month}]->(b:Station)
WITH x, tx, partners, solo, c, b ORDER BY c.km2 DESC, b.code
WITH x, tx, partners, solo, collect(CASE WHEN b IS NULL THEN NULL ELSE {other: b.code, km: c.km, km2: c.km2, turn_deg: c.turn_deg} END)[0] AS turn
OPTIONAL MATCH (cm:Month {id: $month})
OPTIONAL MATCH (x)-[h:STATS]->(hm:Month) WHERE hm.id < $month AND h.orbits > 0 AND tx.status = 'running_no_partner' AND NOT coalesce(cm.partial, false)
WITH x, tx, partners, solo, turn, h, hm ORDER BY hm.id DESC
WITH x, tx, partners, solo, turn, collect(CASE WHEN hm IS NULL THEN NULL ELSE {month: hm.id, partners: h.partners} END)[0] AS before
WITH x, coalesce(tx.status, 'no_upload') AS status, partners, coalesce(tx.solo_partners, 0) AS solo_partners, tx.cause AS cause, solo, turn, before
WITH x, status, partners, solo_partners, cause, solo, turn, before,
     CASE WHEN cause = 'no_detection' THEN 'detect'
          WHEN status IN ['no_upload', 'uploaded_zero'] THEN 'upload'
          WHEN solo_partners = 1 THEN 'talk'
          WHEN solo_partners = 0 AND turn IS NOT NULL THEN 'turn'
          ELSE 'none' END AS action
RETURN x.code AS station, status, partners, solo_partners, cause, action,
       CASE action WHEN 'talk' THEN solo[0].other WHEN 'turn' THEN turn.other END AS other,
       CASE action WHEN 'talk' THEN solo[0].n WHEN 'turn' THEN turn.km2 END AS n,
       CASE action WHEN 'turn' THEN turn.km END AS km,
       CASE action WHEN 'turn' THEN turn.turn_deg END AS turn_deg,
       action = 'turn' AS estimate,
       before.month AS paired_before, before.partners AS partners_before
