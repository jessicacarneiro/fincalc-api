ALTER TABLE "credit_card_debts" ALTER COLUMN "credit_limit_cents" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_card_debts" ALTER COLUMN "apr_bps" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_card_debts" ALTER COLUMN "minimum_payment_cents" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_card_debts" ALTER COLUMN "due_date" DROP NOT NULL;