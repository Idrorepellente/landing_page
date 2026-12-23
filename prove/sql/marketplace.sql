-- ===========================================================================
--  prove/sql/marketplace.sql — FIXTURE DI PROVA, non va eseguito sul sito.
--
--  Le tabelle del marketplace e dei messaggi come le lasciano sul database del
--  sito gli schemi dell'app (marketplace_schema.sql, marketplace_garanzia.sql,
--  marketplace_sicurezza.sql): prodotti, acquisti, licenze, pacchetti cifrati,
--  conti dei venditori, conversazioni, codici di sicurezza. Va caricato dopo
--  utenti.sql: lo usa prove/prova-client-modificato.mjs.
-- ===========================================================================

ALTER TABLE "User" ADD COLUMN bio TEXT, ADD COLUMN name TEXT;

CREATE TYPE "ArtifactKind"    AS ENUM ('STRATEGY', 'INDICATOR', 'OVERLAY', 'WEIGHT_MODE',
                                       'METRIC', 'REGIME', 'PROJECT', 'DATA_CATEGORY');
CREATE TYPE artifact_delivery AS ENUM ('local', 'streamed');
CREATE TYPE license_status    AS ENUM ('active', 'past_due', 'canceled', 'refunded', 'revoked');
CREATE TYPE payout_status     AS ENUM ('none', 'onboarding', 'verified', 'restricted', 'disabled');

CREATE TABLE "Artifact" (
  id                 TEXT PRIMARY KEY,
  "ownerId"          TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  kind               "ArtifactKind" NOT NULL,
  name               TEXT NOT NULL,
  slug               TEXT,
  description        TEXT,
  summary            TEXT,
  subtitle           TEXT,
  code               TEXT,
  files              JSONB,
  language           TEXT,
  tags               TEXT[] NOT NULL DEFAULT '{}',
  likes              INTEGER NOT NULL DEFAULT 0,
  downloads          INTEGER NOT NULL DEFAULT 0,
  rating             NUMERIC,
  "isPublic"         BOOLEAN NOT NULL DEFAULT TRUE,
  "hiddenAt"         TIMESTAMPTZ,
  "isForSale"        BOOLEAN NOT NULL DEFAULT FALSE,
  "priceCents"       INTEGER NOT NULL DEFAULT 0,
  currency           TEXT NOT NULL DEFAULT 'EUR',
  "pricePeriod"      TEXT NOT NULL DEFAULT 'once',
  delivery           artifact_delivery NOT NULL DEFAULT 'local',
  version            TEXT,
  "coverEmoji"       TEXT,
  metrics            JSONB,
  "declaredMetrics"  JSONB,
  bundle             JSONB,
  details            JSONB,
  "filesDigest"      JSONB,
  "testedCategories" JSONB,
  "coverageProof"    JSONB,
  "coverageOk"       BOOLEAN NOT NULL DEFAULT FALSE,
  "publishedAt"      TIMESTAMPTZ,
  "createdAt"        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE "ArtifactComment" (
  id           TEXT PRIMARY KEY,
  "artifactId" TEXT NOT NULL,
  "userId"     TEXT NOT NULL,
  body         TEXT NOT NULL,
  rating       INTEGER,
  likes        INTEGER NOT NULL DEFAULT 0,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX "ArtifactComment_artifact_idx" ON "ArtifactComment" ("artifactId");

CREATE TABLE "Purchase" (
  id                TEXT PRIMARY KEY,
  "artifactId"      TEXT NOT NULL,
  "buyerId"         TEXT NOT NULL,
  "sellerId"        TEXT,
  "amountCents"     INTEGER NOT NULL DEFAULT 0,
  currency          TEXT NOT NULL DEFAULT 'EUR',
  status            TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'free', 'expired', 'failed', 'refunded', 'partial_refund')),
  provider          TEXT,
  "providerRef"     TEXT UNIQUE,
  "feeCents"        INTEGER NOT NULL DEFAULT 0,
  "netCents"        INTEGER NOT NULL DEFAULT 0,
  "periodType"      TEXT NOT NULL DEFAULT 'once',
  "subscriptionRef" TEXT,
  "licenseId"       TEXT,
  "createdAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "paidAt"          TIMESTAMPTZ,
  "refundedAt"      TIMESTAMPTZ
);
CREATE INDEX "Purchase_buyer_idx" ON "Purchase" ("buyerId");
CREATE UNIQUE INDEX "Purchase_unique_paid" ON "Purchase" ("artifactId", "buyerId")
  WHERE status IN ('paid', 'free');

CREATE TABLE "ArtifactBlob" (
  id           TEXT PRIMARY KEY,
  "artifactId" TEXT NOT NULL REFERENCES "Artifact"(id) ON DELETE CASCADE,
  version      TEXT NOT NULL DEFAULT '1',
  ciphertext   BYTEA NOT NULL,
  nonce        BYTEA NOT NULL,
  tag          BYTEA NOT NULL,
  sha256       TEXT NOT NULL,
  "sizeBytes"  INTEGER NOT NULL DEFAULT 0,
  "fileCount"  INTEGER NOT NULL DEFAULT 0,
  manifest     JSONB,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("artifactId", version)
);
CREATE TABLE "ArtifactKey" (
  "blobId"     TEXT PRIMARY KEY REFERENCES "ArtifactBlob"(id) ON DELETE CASCADE,
  "wrappedKey" BYTEA NOT NULL,
  "wrapNonce"  BYTEA NOT NULL,
  "wrapTag"    BYTEA NOT NULL
);
CREATE TABLE "ArtifactRelease" (
  id           TEXT PRIMARY KEY,
  "artifactId" TEXT NOT NULL REFERENCES "Artifact"(id) ON DELETE CASCADE,
  "blobId"     TEXT NOT NULL REFERENCES "ArtifactBlob"(id) ON DELETE CASCADE,
  version      TEXT NOT NULL,
  "isCurrent"  BOOLEAN NOT NULL DEFAULT TRUE,
  notes        TEXT,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("artifactId", version)
);

CREATE TABLE "License" (
  id           TEXT PRIMARY KEY,
  "artifactId" TEXT NOT NULL REFERENCES "Artifact"(id) ON DELETE CASCADE,
  "userId"     TEXT NOT NULL,
  status       license_status NOT NULL DEFAULT 'active',
  "expiresAt"  TIMESTAMPTZ,
  "maxDevices" INTEGER NOT NULL DEFAULT 3,
  "purchaseId" TEXT,
  "releaseId"  TEXT,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("artifactId", "userId")
);
CREATE TABLE "LicenseDevice" (
  id           TEXT PRIMARY KEY,
  "licenseId"  TEXT NOT NULL REFERENCES "License"(id) ON DELETE CASCADE,
  "deviceHash" TEXT NOT NULL,
  "firstSeen"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "lastSeen"   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("licenseId", "deviceHash")
);
CREATE TABLE "RunGrant" (
  id           BIGSERIAL PRIMARY KEY,
  "licenseId"  TEXT REFERENCES "License"(id) ON DELETE CASCADE,
  "artifactId" TEXT NOT NULL,
  "userId"     TEXT NOT NULL,
  "deviceHash" TEXT,
  "grantedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "expiresAt"  TIMESTAMPTZ NOT NULL,
  outcome      TEXT NOT NULL DEFAULT 'granted'
);

CREATE TABLE "SellerAccount" (
  "userId"         TEXT PRIMARY KEY,
  provider         TEXT NOT NULL DEFAULT 'stripe',
  "providerRef"    TEXT,
  status           payout_status NOT NULL DEFAULT 'none',
  country          TEXT,
  "payoutsEnabled" BOOLEAN NOT NULL DEFAULT FALSE,
  "chargesEnabled" BOOLEAN NOT NULL DEFAULT FALSE,
  requirements     JSONB,
  "updatedAt"      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE "LedgerEntry" (
  id            BIGSERIAL PRIMARY KEY,
  "purchaseId"  TEXT,
  "userId"      TEXT,
  kind          TEXT NOT NULL,
  "amountCents" INTEGER NOT NULL,
  currency      TEXT NOT NULL DEFAULT 'EUR',
  "providerRef" TEXT,
  note          TEXT,
  "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE "WebhookEvent" (
  id           TEXT PRIMARY KEY,
  provider     TEXT NOT NULL DEFAULT 'stripe',
  type         TEXT,
  payload      JSONB,
  "receivedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE "AuthCode" (
  id          TEXT PRIMARY KEY,
  "userId"    TEXT NOT NULL,
  scope       TEXT NOT NULL,
  "codeHash"  TEXT NOT NULL,
  payload     JSONB,
  attempts    INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "usedAt"    TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE "Conversation" (
  id          TEXT PRIMARY KEY,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE "ConversationParticipant" (
  "conversationId" TEXT NOT NULL,
  "userId"         TEXT NOT NULL,
  PRIMARY KEY ("conversationId", "userId")
);
CREATE TABLE "Message" (
  id               TEXT PRIMARY KEY,
  body             TEXT NOT NULL,
  "conversationId" TEXT NOT NULL,
  "senderId"       TEXT NOT NULL,
  "createdAt"      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
