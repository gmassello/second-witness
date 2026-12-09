MATCH (a:Station {code: $station})-[c:COULD_PAIR {month: $month}]->(b:Station)
MATCH (a)-[ta:STATS {month: $month}]->(), (b)-[tb:STATS {month: $month}]->()
OPTIONAL MATCH (a)-[e:SHARED]-(b) WHERE e.month < $month
WITH a, ta, b, tb, c, e ORDER BY e.month DESC
WITH a, ta, b, tb, c, collect(e)[0] AS last
RETURN a.code AS station, ta.az AS az, ta.alt AS alt, b.code AS other, tb.az AS other_az, tb.alt AS other_alt,
       c.turn_deg AS turn_deg, c.to_az AS to_az, c.km AS km, c.km2 AS km2, c.estimate AS estimate,
       c.aim_changed AS aim_changed, c.fov_date AS fov_date, c.km2_45 AS km2_45, c.km2_90 AS km2_90, last.month AS paired_month, last.meteors AS paired_meteors
ORDER BY km2 DESC, other
