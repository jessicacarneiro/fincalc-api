CREATE TABLE "investments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"currency" char(3) DEFAULT 'BRL' NOT NULL,
	"amount_invested_cents" integer NOT NULL,
	"interest_rate_bps" integer NOT NULL,
	"interest_rate_period" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "investments_amount_invested_non_negative" CHECK ("investments"."amount_invested_cents" >= 0),
	CONSTRAINT "investments_interest_rate_bps_range" CHECK ("investments"."interest_rate_bps" >= 0 AND "investments"."interest_rate_bps" <= 100000),
	CONSTRAINT "investments_interest_rate_period_valid" CHECK ("investments"."interest_rate_period" IN ('monthly', 'yearly'))
);
