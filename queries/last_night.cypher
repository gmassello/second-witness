MATCH (a:Station)-[n:SHARED_NIGHT]->(b:Station)
MATCH (m:Month {id: n.month})
RETURN a.code AS a, b.code AS b, n.meteors AS meteors, n.two_station AS two_station, n.new AS new,
       m.night_from AS night_from, m.night_to AS night_to, m.night_base AS night_base, 'Data: Global Meteor Network, CC BY 4.0' AS credit
ORDER BY new DESC, meteors DESC, a, b
