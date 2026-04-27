import * as fs from "fs";
import * as path from "path";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase environment variables");
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function ingestBahaiTexts() {
  const textsDir = path.join(process.cwd(), "data", "bahai-texts");

  if (!fs.existsSync(textsDir)) {
    console.error(`Texts directory not found: ${textsDir}`);
    process.exit(1);
  }

  const files = fs.readdirSync(textsDir).filter((f) => f.endsWith(".json"));

  console.log(`Found ${files.length} Bahai text files to ingest`);

  for (const file of files) {
    const filePath = path.join(textsDir, file);
    const content = fs.readFileSync(filePath, "utf-8");
    const textData = JSON.parse(content);

    console.log(`Ingesting: ${file}`);

    const { data, error } = await supabase
      .from("bahai_texts")
      .insert([
        {
          title: textData.title,
          content: textData.content,
          author: textData.author || null,
          source: textData.source || null,
          category: textData.category || "general",
          language: "bahai",
          created_at: new Date().toISOString(),
        },
      ])
      .select();

    if (error) {
      console.error(`Error ingesting ${file}:`, error);
    } else {
      console.log(`✓ Successfully ingested: ${file}`);
    }
  }

  console.log("Bahai texts ingestion complete");
}

ingestBahaiTexts().catch((err) => {
  console.error("Ingestion failed:", err);
  process.exit(1);
});