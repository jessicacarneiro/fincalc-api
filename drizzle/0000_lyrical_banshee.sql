CREATE TABLE "credit_card_debts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"issuer" text NOT NULL,
	"currency" char(3) DEFAULT 'BRL' NOT NULL,
	"current_balance_cents" integer NOT NULL,
	"credit_limit_cents" integer NOT NULL,
	"apr_bps" integer NOT NULL,
	"minimum_payment_cents" integer NOT NULL,
	"due_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_card_debts_current_balance_non_negative" CHECK ("credit_card_debts"."current_balance_cents" >= 0),
	CONSTRAINT "credit_card_debts_credit_limit_non_negative" CHECK ("credit_card_debts"."credit_limit_cents" >= 0),
	CONSTRAINT "credit_card_debts_apr_bps_range" CHECK ("credit_card_debts"."apr_bps" >= 0 AND "credit_card_debts"."apr_bps" <= 100000),
	CONSTRAINT "credit_card_debts_minimum_payment_non_negative" CHECK ("credit_card_debts"."minimum_payment_cents" >= 0)
);
