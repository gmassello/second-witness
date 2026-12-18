CREATE FULLTEXT INDEX search IF NOT EXISTS FOR (n:Station|Country) ON EACH [n.code, n.name];
