import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth";

const prisma = new PrismaClient();

// Two players for the soul-link run. Change usernames/passwords as you like;
// the pushToken is what each player pastes into their in-game mod config.
const PLAYERS = [
  {
    username: "sean",
    displayName: "Sean",
    password: "sableye",
    pushToken: "UvX19cxMxZjTt8c5NZUtsb1M8DdaLm",
  },
  {
    username: "corron",
    displayName: "corron",
    password: "cinderace",
    pushToken: "4Zn4gyZn3ts657f5ffzBeoktNMwFe2",
  },
];

async function main() {
  for (const p of PLAYERS) {
    await prisma.user.upsert({
      where: { username: p.username },
      update: {
        displayName: p.displayName,
        pushToken: p.pushToken,
        passwordHash: hashPassword(p.password),
      },
      create: {
        username: p.username,
        displayName: p.displayName,
        passwordHash: hashPassword(p.password),
        pushToken: p.pushToken,
      },
    });
    console.log(`Seeded ${p.username} (token: ${p.pushToken})`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
