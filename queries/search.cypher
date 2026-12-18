WITH trim($text) AS t
WHERE t =~ '[A-Za-z0-9 ]+'
CALL db.index.fulltext.queryNodes('search', CASE WHEN size(t) >= 4 THEN t + '* OR name:' + t + '~' ELSE t + '*' END) YIELD node
WITH t, node, CASE WHEN node:Station THEN 'station' ELSE 'country' END AS kind
RETURN kind, node.code AS code, CASE WHEN kind = 'station' THEN node.country ELSE node.code END AS country
ORDER BY node.code = toUpper(t) DESC, kind, code
