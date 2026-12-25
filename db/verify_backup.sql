-- TEMA NEXUS: fingerprint of the database, to compare a restored copy with the original.
-- READ ONLY: one SELECT, changes nothing. Run it on both with the same tool and compare the results;
-- they must be identical line by line. How to use it: docs/DEPLOYMENT.md, section 8.
--
-- For a schema with another name, change 'tema_nexus' in the next line.
WITH s AS (SELECT 'tema_nexus'::text AS name),
t AS (
  SELECT c.relname::text AS name,
         query_to_xml(format(
           'SELECT count(*) AS n, md5(coalesce(string_agg(md5(r::text), '''' ORDER BY md5(r::text)), '''')) AS h FROM %I.%I r',
           s.name, c.relname), false, true, '') AS x
  FROM s JOIN pg_namespace n ON n.nspname = s.name JOIN pg_class c ON c.relnamespace = n.oid AND c.relkind IN ('r', 'p')
)
SELECT * FROM (
SELECT 'table' AS kind, name, (xpath('/row/n/text()', x))[1]::text AS rows_or_value, (xpath('/row/h/text()', x))[1]::text AS checksum FROM t
UNION ALL
SELECT 'sequence', q.sequencename::text, coalesce(q.last_value::text, 'unused'), '' FROM s JOIN pg_sequences q ON q.schemaname = s.name
UNION ALL
SELECT 'total', k.kind, k.n::text, '' FROM s JOIN pg_namespace n ON n.nspname = s.name CROSS JOIN LATERAL (
  SELECT 'tables' AS kind, count(*) AS n FROM pg_class WHERE relnamespace = n.oid AND relkind IN ('r', 'p')
  UNION ALL SELECT 'views', count(*) FROM pg_class WHERE relnamespace = n.oid AND relkind IN ('v', 'm')
  UNION ALL SELECT 'indexes', count(*) FROM pg_class WHERE relnamespace = n.oid AND relkind = 'i'
  UNION ALL SELECT 'constraints', count(*) FROM pg_constraint WHERE connamespace = n.oid AND contype IN ('p', 'f', 'u', 'c', 'x')
  UNION ALL SELECT 'triggers', count(*) FROM pg_trigger g JOIN pg_class c ON c.oid = g.tgrelid WHERE c.relnamespace = n.oid AND NOT g.tgisinternal
  UNION ALL SELECT 'functions', count(*) FROM pg_proc WHERE pronamespace = n.oid
) k
) f
ORDER BY kind, name COLLATE "C";
