CREATE TABLE mail_receipts (
  fingerprint TEXT PRIMARY KEY NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('pending','sent','unknown')),
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX mail_receipts_time ON mail_receipts (created_at);
