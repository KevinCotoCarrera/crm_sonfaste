import { config } from "dotenv";

config({ path: ".env.local" });
config({ path: ".env" });

import { getDb } from "../../lib/db";
import { runSeed } from "./seed";

async function main() {
  const result = await runSeed(getDb(), {
    email: process.env.SEED_ADMIN_EMAIL ?? "you@example.com",
    password: process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!",
    name: process.env.SEED_ADMIN_NAME ?? "You",
    demo: process.argv.includes("--demo"),
  });

  console.log(`Seeded admin user ${result.userId}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
