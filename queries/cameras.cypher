MATCH (s:Station)-[t:STATS {month: $month}]->()
OPTIONAL MATCH (c:Country {code: s.country})-[ct:STATS {month: $month}]->()
RETURN s.code AS station, s.country AS country, c.name AS country_name, coalesce(ct.orbits, 0) AS country_orbits,
       coalesce(t.orbits, 0) AS orbits, coalesce(t.status, 'no_upload') AS status, coalesce(t.partners, 0) AS partners,
       coalesce(t.solo_partners, 0) AS solo_partners, t.change AS change
ORDER BY station
