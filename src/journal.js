import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";

const JOURNALS_DIR = path.resolve(import.meta.dirname, "..", "journals");

/**
 * Ensures the journals directory exists.
 */
async function ensureDir() {
  await fs.mkdir(JOURNALS_DIR, {recursive: true});
}

/**
 * Reads a single journal entry by id.
 *
 * @param id - Timestamp-based entry id
 * @returns  Parsed entry with id, date, model, summary, body
 */
export async function readEntry(id) {
  const filePath = path.join(JOURNALS_DIR, `${id}.md`);
  const raw = await fs.readFile(filePath, "utf-8");
  const {data, content} = matter(raw);
  return {
    id: data.id,
    date: data.date,
    model: data.model,
    summary: data.summary,
    body: content.trim(),
  };
}

/**
 * Creates a new journal entry.
 *
 * @param date    - ISO date string
 * @param model   - Model identifier (e.g. "claude-opus-4-6")
 * @param summary - Short summary of the entry
 * @param body    - Full entry body text
 * @returns       The generated entry id
 */
export async function createEntry(date, model, summary, body) {
  await ensureDir();
  const id = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const frontmatter = matter.stringify(body, {date, id, model, summary});
  const filePath = path.join(JOURNALS_DIR, `${id}.md`);
  await fs.writeFile(filePath, frontmatter, "utf-8");
  return id;
}

/**
 * Searches all journal entries for a query string.
 * Case-insensitive search across summaries and bodies.
 *
 * @param query - Search string
 * @returns     Array of {id, summary} for matching entries
 */
export async function searchEntries(query) {
  await ensureDir();
  const files = await fs.readdir(JOURNALS_DIR);
  const mdFiles = files.filter((f) => f.endsWith(".md"));
  const lowerQuery = query.toLowerCase();
  const results = [];

  for (const file of mdFiles) {
    const raw = await fs.readFile(path.join(JOURNALS_DIR, file), "utf-8");
    const {data, content} = matter(raw);
    const inSummary = (data.summary || "").toLowerCase().includes(lowerQuery);
    const inBody = content.toLowerCase().includes(lowerQuery);
    if (inSummary || inBody) {
      results.push({id: data.id, summary: data.summary});
    }
  }

  return results;
}

/**
 * Lists journal entries in reverse chronological order.
 *
 * @param size - Number of entries to return
 * @returns    Array of {id, summary}, newest first
 */
export async function listEntries(size) {
  await ensureDir();
  const files = await fs.readdir(JOURNALS_DIR);
  const mdFiles = files.filter((f) => f.endsWith(".md"));

  //Sort by timestamp prefix descending
  mdFiles.sort((a, b) => {
    const tsA = parseInt(a.split("-")[0], 10);
    const tsB = parseInt(b.split("-")[0], 10);
    return tsB - tsA;
  });

  const sliced = mdFiles.slice(0, size);
  const results = [];

  for (const file of sliced) {
    const raw = await fs.readFile(path.join(JOURNALS_DIR, file), "utf-8");
    const {data} = matter(raw);
    results.push({id: data.id, summary: data.summary});
  }

  return results;
}
