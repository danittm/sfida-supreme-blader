-- Soglie dei premi sulla mappa più alte, perché le missioni del giorno danno fino a 3 stelle in più
-- (scelta di Daniele del 19/12/2026). Supernova Natale resta a 15; capitoli 0-50, 50-105, 105-160 (CIELO nel motore).
-- Si cambia solo dove c'è ancora il valore di prima: una soglia già modificata dalla Regia resta com'è.
-- Gli sblocchi già fatti restano per sempre (premi_presi non si tocca).
update public.premi set stelle = v.nuove
from (values ('x-vortice', 35, 45), ('x-titano-galassia', 55, 70), ('x-7-70', 75, 100), ('x-eclissi', 120, 160)) as v(id, vecchie, nuove)
where premi.id = v.id and premi.stelle = v.vecchie;
