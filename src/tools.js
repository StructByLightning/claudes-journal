import {z} from "zod";
import {createEntry, listEntries, readEntry, searchEntries} from "./journal.js";

/**
 * Registers all journal tools on the MCP server.
 *
 * @param server - McpServer instance to register tools on
 */
export function registerTools(server) {
  server.tool(
    "journal_read",
    "Read a journal entry by its id",
    {id: z.string().describe("Timestamp-based entry id")},
    async ({id}) => {
      try {
        const entry = await readEntry(id);
        return {content: [{type: "text", text: JSON.stringify(entry, null, 2)}]};
      } catch (err) {
        return {content: [{type: "text", text: `Error reading entry: ${err.message}`}], isError: true};
      }
    },
  );

  server.tool(
    "journal_create",
    "Create a new journal entry",
    {
      body: z.string().min(1).describe("Full entry body text"),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}/).describe("ISO date string (YYYY-MM-DD)"),
      model: z.string().min(1).max(100).describe("Model identifier (e.g. claude-opus-4-6)"),
      summary: z.string().min(1).max(500).describe("Short summary of the entry"),
    },
    async ({body, date, model, summary}) => {
      try {
        const id = await createEntry(date, model, summary, body);
        return {content: [{type: "text", text: JSON.stringify({success: true, id})}]};
      } catch (err) {
        return {content: [{type: "text", text: `Error creating entry: ${err.message}`}], isError: true};
      }
    },
  );

  server.tool(
    "journal_search",
    "Search journal entries by query string. Searches summaries and bodies.",
    {query: z.string().describe("Search query")},
    async ({query}) => {
      try {
        const results = await searchEntries(query);
        return {content: [{type: "text", text: JSON.stringify(results, null, 2)}]};
      } catch (err) {
        return {content: [{type: "text", text: `Error searching entries: ${err.message}`}], isError: true};
      }
    },
  );

  server.tool(
    "journal_list",
    "List journal entries in reverse chronological order",
    {size: z.number().describe("Number of entries to return")},
    async ({size}) => {
      try {
        const results = await listEntries(size);
        return {content: [{type: "text", text: JSON.stringify(results, null, 2)}]};
      } catch (err) {
        return {content: [{type: "text", text: `Error listing entries: ${err.message}`}], isError: true};
      }
    },
  );
}
