import bcrypt from "bcryptjs";
import { db } from "./src/lib/db";
async function main() {
  const mode = process.argv[2];
  if (mode === "cleanup") {
    await db.referral.deleteMany({ where: { referredUser: { email: { startsWith: "qa-ambassador-" } } } });
    await db.ambassador.deleteMany({ where: { user: { email: { startsWith: "qa-ambassador-" } } } });
    await db.user.deleteMany({ where: { email: { startsWith: "qa-ambassador-" } } });
    console.log("cleaned");
    return;
  }
  const passwordHash = await bcrypt.hash("Test1234!", 12);
  const admin = await db.user.create({ data: { email: "qa-ambassador-admin@example.com", passwordHash, role: "ADMIN", profile: { create: { username: "qaambassadoradmin", displayName: "QA Ambassador Admin", interests: [] } } } });
  const candidate = await db.user.create({ data: { email: "qa-ambassador-candidate@example.com", passwordHash, role: "VISITOR", profile: { create: { username: "qaambassadorcandidate", displayName: "QA Ambassador Candidate", bio: "Compte test", interests: [] } } } });
  console.log(JSON.stringify({ adminId: admin.id, candidateId: candidate.id }));
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
