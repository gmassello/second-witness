MATCH (x:Station {code: $station})-[s:SHARED {month: $month}]-(p:Station)
WITH x, p, s, radians(x.lat) AS a1, radians(p.lat) AS a2, radians(p.lon - x.lon) AS dl
RETURN x.code AS station, x.lat AS station_lat, x.lon AS station_lon, x.site AS station_site,
       p.code AS partner, p.lat AS lat, p.lon AS lon, p.site AS site, s.meteors AS meteors, s.two_station AS two_station,
       CASE WHEN x.lat IS NULL OR p.lat IS NULL THEN NULL
            ELSE round(12742.0 * asin(sqrt(sin((a2 - a1) / 2) ^ 2 + cos(a1) * cos(a2) * sin(dl / 2) ^ 2)), 0) END AS km,
       CASE WHEN x.lat IS NULL OR p.lat IS NULL THEN NULL
            ELSE round((degrees(atan2(sin(dl) * cos(a2), cos(a1) * sin(a2) - sin(a1) * cos(a2) * cos(dl))) + 360) % 360, 0) END AS bearing,
       'Data: Global Meteor Network, CC BY 4.0' AS credit
ORDER BY meteors DESC, partner
