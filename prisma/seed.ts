/**
 * Seeds PostgreSQL by running the real sync code against the configured SDU
 * adapter (the mock backend by default), so seed data and production data
 * travel the same path.
 *
 *   npm run db:migrate && npm run db:seed
 */
import "dotenv/config";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { syncCatalog, syncDepartments, syncStudent } from "@/lib/sync/sdu-sync";
import { MOCK_STUDENTS } from "@/services/sdu/fixtures";
import { createSduApi } from "@/services/sduApi";

async function main() {
  const env = getEnv();
  const db = getDb();

  // On a deploy the seed runs during the build; only populate an empty database
  // so a redeploy never resets live demo state. FORCE_SEED=1 overrides.
  if (!process.env.FORCE_SEED && (await db.course.count()) > 0) {
    console.log("Database already seeded — skipping (set FORCE_SEED=1 to reseed).");
    await db.$disconnect();
    return;
  }

  const sdu = createSduApi({ ...env, SDU_MOCK_LATENCY_MS: 0, SDU_MOCK_SEAT_DRIFT: false });

  console.log(`Seeding from SDU (${sdu.mode} mode), term ${env.SDU_CURRENT_TERM}`);
  console.log(`  departments: ${await syncDepartments(db, sdu)}`);

  const catalog = await syncCatalog(db, sdu, env.SDU_CURRENT_TERM);
  console.log(`  courses: ${catalog.courses}, sections: ${catalog.sections}`);

  if (sdu.mode === "mock") {
    for (const student of MOCK_STUDENTS) {
      const result = await syncStudent(db, sdu, student.profile.student_id);
      console.log(`  student ${result.studentId}: ${result.transcriptEntries} transcript entries`);
    }
    // Advisors are seeded from student profiles; add a registrar for Sprint 7.
    const registrar = await db.staffMember.upsert({
      where: { sduStaffId: "STF-9001" },
      create: { sduStaffId: "STF-9001", email: "registrar@sdu.edu.kz", fullName: "Registrar Office", role: "REGISTRAR" },
      update: { role: "REGISTRAR" },
    });
    console.log(`  registrar: ${registrar.sduStaffId}`);
  }

  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
