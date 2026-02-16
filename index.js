#!/usr/bin/env node

/**
 * Snippet Saver MCP Server
 *
 * This MCP server provides three tools for managing code snippets:
 * 1. save_snippet - Save a new code snippet
 * 2. list_snippets - List all saved snippets
 * 3. read_snippet - Read a specific snippet
 *
 * Snippets are stored in ~/snippets/ directory as individual files
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { homedir } from "os";

// Get the snippets directory path (in user's home directory)
const SNIPPETS_DIR = path.join(homedir(), "snippets");

// Ensure the snippets directory exists
if (!fs.existsSync(SNIPPETS_DIR)) {
  fs.mkdirSync(SNIPPETS_DIR, { recursive: true });
}

/**
 * Create the MCP server instance
 */
const server = new Server(
  {
    name: "snippet-saver",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * Handler for listing available tools
 * This tells Claude Code what tools this server provides
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "save_snippet",
        description: "Save a code snippet to your snippets library. The snippet will be saved as a file in ~/snippets/",
        inputSchema: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Name for the snippet (will be used as filename)",
            },
            language: {
              type: "string",
              description: "Programming language (e.g., javascript, python, java)",
            },
            code: {
              type: "string",
              description: "The code snippet to save",
            },
            description: {
              type: "string",
              description: "Optional description of what this snippet does",
            },
          },
          required: ["name", "language", "code"],
        },
      },
      {
        name: "list_snippets",
        description: "List all saved code snippets in your library",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "read_snippet",
        description: "Read a specific code snippet from your library",
        inputSchema: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Name of the snippet to read (without file extension)",
            },
          },
          required: ["name"],
        },
      },
    ],
  };
});

/**
 * Handler for tool execution
 * This is called when Claude Code wants to use one of our tools
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    // Handle save_snippet tool
    if (name === "save_snippet") {
      const { name: snippetName, language, code, description } = args;

      // Create filename with language extension
      const filename = `${snippetName}.${language}`;
      const filepath = path.join(SNIPPETS_DIR, filename);

      // Create the snippet content with metadata
      let content = `// Snippet: ${snippetName}\n`;
      content += `// Language: ${language}\n`;
      if (description) {
        content += `// Description: ${description}\n`;
      }
      content += `// Saved: ${new Date().toISOString()}\n\n`;
      content += code;

      // Save the snippet to file
      fs.writeFileSync(filepath, content, "utf-8");

      return {
        content: [
          {
            type: "text",
            text: `✓ Snippet saved successfully!\n\nName: ${snippetName}\nLanguage: ${language}\nLocation: ${filepath}\n\nYou can read it back using the read_snippet tool.`,
          },
        ],
      };
    }

    // Handle list_snippets tool
    if (name === "list_snippets") {
      // Read all files from snippets directory
      const files = fs.readdirSync(SNIPPETS_DIR);

      if (files.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: "No snippets saved yet. Use save_snippet to create your first snippet!",
            },
          ],
        };
      }

      // Format the list of snippets
      let output = `Found ${files.length} snippet(s):\n\n`;
      files.forEach((file, index) => {
        const filepath = path.join(SNIPPETS_DIR, file);
        const stats = fs.statSync(filepath);
        const ext = path.extname(file);
        const name = path.basename(file, ext);

        output += `${index + 1}. ${name}\n`;
        output += `   Language: ${ext.slice(1)}\n`;
        output += `   Modified: ${stats.mtime.toLocaleDateString()}\n\n`;
      });

      return {
        content: [
          {
            type: "text",
            text: output,
          },
        ],
      };
    }

    // Handle read_snippet tool
    if (name === "read_snippet") {
      const { name: snippetName } = args;

      // Find the snippet file (it could have any extension)
      const files = fs.readdirSync(SNIPPETS_DIR);
      const matchingFile = files.find((file) => {
        const nameWithoutExt = path.basename(file, path.extname(file));
        return nameWithoutExt === snippetName;
      });

      if (!matchingFile) {
        return {
          content: [
            {
              type: "text",
              text: `❌ Snippet "${snippetName}" not found.\n\nUse list_snippets to see available snippets.`,
            },
          ],
        };
      }

      // Read and return the snippet
      const filepath = path.join(SNIPPETS_DIR, matchingFile);
      const content = fs.readFileSync(filepath, "utf-8");

      return {
        content: [
          {
            type: "text",
            text: `Snippet: ${snippetName}\n\n${content}`,
          },
        ],
      };
    }

    // If we get here, the tool name wasn't recognized
    throw new Error(`Unknown tool: ${name}`);
  } catch (error) {
    // Handle any errors that occur
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

/**
 * Start the server
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Snippet Saver MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
