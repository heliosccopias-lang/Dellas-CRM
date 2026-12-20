ALTER TABLE "services" ADD COLUMN "category" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "instagram" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "maps_url" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "opening_hours" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "tagline" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "highlights" text DEFAULT '' NOT NULL;--> statement-breakpoint
-- Natal e Ano-Novo já bloqueados para o salão todo (dá para remover em Configurações)
INSERT INTO "time_off" ("professional_id", "start_at", "end_at", "reason")
SELECT NULL, '2026-12-25 00:00:00-03', '2026-12-26 00:00:00-03', 'Natal'
WHERE NOT EXISTS (SELECT 1 FROM "time_off" WHERE "professional_id" IS NULL AND "start_at" = '2026-12-25 00:00:00-03');--> statement-breakpoint
INSERT INTO "time_off" ("professional_id", "start_at", "end_at", "reason")
SELECT NULL, '2027-01-01 00:00:00-03', '2027-01-02 00:00:00-03', 'Ano-Novo'
WHERE NOT EXISTS (SELECT 1 FROM "time_off" WHERE "professional_id" IS NULL AND "start_at" = '2027-01-01 00:00:00-03');--> statement-breakpoint
-- Dados do perfil do salão no Instagram (@dellassbeauty); tudo editável em Configurações
UPDATE "settings" SET
  "instagram" = '@dellassbeauty',
  "phone" = CASE WHEN "phone" = '' THEN '(11) 96557-0436' ELSE "phone" END,
  "opening_hours" = 'Ter a Sex, 9h às 19h · Sáb, 9h às 13h',
  "business_name" = 'Dellas Beauty',
  "tagline" = 'As melhores profissionais de beleza de SCS em um só lugar!',
  "highlights" = E'Manicure\nCabeleireira\nPodologia\nCílios e sobrancelhas\nEstética'
WHERE "id" = 1 AND "instagram" = '';--> statement-breakpoint
-- Categorias dos serviços que já existem (preços e durações não mudam)
UPDATE "services" SET "category" = 'Cabeleireira' WHERE "category" = '' AND lower("name") ~ '(corte|escova|cabel|penteado|colora|hidrata|progressiva|mecha)';--> statement-breakpoint
UPDATE "services" SET "category" = 'Manicure' WHERE "category" = '' AND lower("name") ~ '(manicure|pedicure|unha)';--> statement-breakpoint
UPDATE "services" SET "category" = 'Podologia' WHERE "category" = '' AND lower("name") ~ 'pod[oó]log';--> statement-breakpoint
UPDATE "services" SET "category" = 'Cílios e sobrancelhas' WHERE "category" = '' AND lower("name") ~ '(cílio|cilio|sobrancelha)';--> statement-breakpoint
UPDATE "services" SET "category" = 'Estética' WHERE "category" = '' AND lower("name") ~ '(estétic|estetic|limpeza de pele|massag|depila)';
