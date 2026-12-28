CREATE TYPE "FraudAlertStatus" AS ENUM ('PENDING', 'APPROVED');

ALTER TABLE "fraud_alerts"
ADD COLUMN "status" "FraudAlertStatus" NOT NULL DEFAULT 'PENDING';
