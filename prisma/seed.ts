import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { SKILL_TAXONOMY } from "../src/lib/skills-taxonomy";
import { DEFAULT_SCORING_WEIGHTS } from "../src/lib/constants";
import "dotenv/config";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding skill synonyms...");
  for (const entry of SKILL_TAXONOMY) {
    await db.skillSynonym.upsert({
      where: { variant: entry.canonical.toLowerCase() },
      update: { canonical: entry.canonical, category: entry.category },
      create: {
        canonical: entry.canonical,
        variant: entry.canonical.toLowerCase(),
        category: entry.category,
      },
    });
    for (const variant of entry.variants) {
      await db.skillSynonym.upsert({
        where: { variant: variant.toLowerCase() },
        update: { canonical: entry.canonical, category: entry.category },
        create: {
          canonical: entry.canonical,
          variant: variant.toLowerCase(),
          category: entry.category,
        },
      });
    }
  }

  console.log("Seeding default app settings...");
  await db.appSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      scoringWeights: DEFAULT_SCORING_WEIGHTS,
      aiBaseUrl: process.env.AI_BASE_URL ?? null,
      aiApiKey: process.env.AI_API_KEY || null,
      aiModel: process.env.AI_MODEL ?? null,
    },
  });

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
