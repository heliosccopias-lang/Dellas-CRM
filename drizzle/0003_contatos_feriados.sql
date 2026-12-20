ALTER TABLE "settings" ADD COLUMN "instagram" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "maps_url" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "opening_hours" text DEFAULT '' NOT NULL;--> statement-breakpoint
-- Natal e Ano-Novo já bloqueados para o salão todo (dá para remover em Configurações)
INSERT INTO "time_off" ("professional_id", "start_at", "end_at", "reason")
SELECT NULL, '2026-12-25 00:00:00-03', '2026-12-26 00:00:00-03', 'Natal'
WHERE NOT EXISTS (SELECT 1 FROM "time_off" WHERE "professional_id" IS NULL AND "start_at" = '2026-12-25 00:00:00-03');--> statement-breakpoint
INSERT INTO "time_off" ("professional_id", "start_at", "end_at", "reason")
SELECT NULL, '2027-01-01 00:00:00-03', '2027-01-02 00:00:00-03', 'Ano-Novo'
WHERE NOT EXISTS (SELECT 1 FROM "time_off" WHERE "professional_id" IS NULL AND "start_at" = '2027-01-01 00:00:00-03');
--> statement-breakpoint
-- Instagram informado pelo salão (editável em Configurações)
UPDATE "settings" SET "instagram" = '@podologia_dora_sales' WHERE "id" = 1 AND "instagram" = '';--> statement-breakpoint
UPDATE "settings" SET "phone" = '(11) 96557-0436' WHERE "id" = 1 AND "phone" = '';
