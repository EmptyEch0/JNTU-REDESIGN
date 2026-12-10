import "dotenv/config";
import { db } from "../src/db";
import { sql } from "drizzle-orm";

// Idempotent: safe to run on every deploy.
async function main() {
  try {
    await db.execute(sql`ALTER TABLE faculty ADD COLUMN IF NOT EXISTS journal_publications TEXT[] DEFAULT '{}';`);
    await db.execute(sql`ALTER TABLE faculty ADD COLUMN IF NOT EXISTS conference_publications TEXT[] DEFAULT '{}';`);

    // Move publications that were stored in the biography / "conferences attended"
    // into the new fields — only for rows not migrated yet.
    const res: any = await db.execute(sql`
      SELECT id, biography, conferences_attended FROM faculty
      WHERE coalesce(array_length(journal_publications, 1), 0) = 0
        AND coalesce(array_length(conference_publications, 1), 0) = 0
        AND biography ILIKE '%JOURNAL PUBLICATIONS%'
    `);
    for (const row of res.rows ?? res) {
      const bio: string = row.biography || "";
      // Section = heading line up to the next blank line.
      const m = bio.match(/(^|\n)JOURNAL PUBLICATIONS\s*\n([\s\S]*?)(\n\s*\n|$)/);
      if (!m) continue;
      const journals = m[2]
        .split("\n")
        .map((l) => l.replace(/^\s*(\d+[.)]|[•\-])\s*/, "").trim())
        .filter(Boolean);
      const newBio = bio.replace(m[0], m[1] ? "\n\n" : "").replace(/\n{3,}/g, "\n\n").trim();
      // Only Dr. Tirimula Rao's "conferences attended" held his conference papers.
      await db.execute(sql`
        UPDATE faculty SET
          journal_publications = ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(journals)}::jsonb)),
          biography = ${newBio},
          conference_publications = CASE WHEN name ILIKE '%tirimula%' THEN conferences_attended ELSE conference_publications END,
          conferences_attended = CASE WHEN name ILIKE '%tirimula%' THEN '{}'::text[] ELSE conferences_attended END
        WHERE id = ${row.id}
      `);
      console.log(`Moved ${journals.length} journal publications for faculty #${row.id}`);
    }

    // IT department: "Department Newsletter" nav tab.
    await db.execute(sql`
      INSERT INTO department_nav_items (dept_slug, title, slug, icon, position, show_in_sidebar, status, page_type)
      SELECT 'it', 'Department Newsletter', 'newsletter', 'BookOpen',
             coalesce((SELECT max(position) FROM department_nav_items WHERE dept_slug = 'it'), 0) + 1,
             true, 'published', 'standard'
      WHERE NOT EXISTS (SELECT 1 FROM department_nav_items WHERE dept_slug = 'it' AND slug = 'newsletter')
    `);
    console.log("Publications columns + IT newsletter nav item ensured.");
  } catch (err) {
    console.error("Migration error:", err);
  }
  process.exit(0);
}

main();
