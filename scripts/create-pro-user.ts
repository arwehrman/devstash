import "dotenv/config";
import { hashPassword } from "../src/lib/password";
import { prisma } from "../src/lib/prisma";

// Creates a Pro test user without going through Stripe, for trying Pro features locally.
// Safe to re-run: an existing user gets the password and Pro status back and keeps
// their items and collections.
//
//   npm run db:pro-user

const PRO_USER = {
  email: "pro@devstash.io",
  name: "Pro User",
  password: "12345678",
};

function databaseHost(): string {
  try {
    return new URL(process.env.DATABASE_URL ?? "").host;
  } catch {
    return "unknown";
  }
}

async function main() {
  console.log(`Database: ${databaseHost()}`);

  const access = {
    password: await hashPassword(PRO_USER.password),
    emailVerified: new Date(),
    isPro: true,
  };

  const user = await prisma.user.upsert({
    where: { email: PRO_USER.email },
    update: access,
    create: { email: PRO_USER.email, name: PRO_USER.name, ...access },
    select: { email: true, _count: { select: { items: true, collections: true } } },
  });

  console.log(
    `✅ Pro user ready: ${user.email} / ${PRO_USER.password} ` +
      `(${user._count.items} items, ${user._count.collections} collections)`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("❌ Creating the Pro user failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
