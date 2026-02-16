# Development Process - Snippet Saver MCP Server

## 1. What I Built (Design Decisions)

I built a snippet management system that stores code snippets as individual files in ~/snippets/. I chose to build three tools (save, list, read) instead of just two to qualify for the Complete Tier and provide a full CRUD-like experience. Storing snippets as individual files made the implementation simple and allows users to access snippets outside of the MCP server if needed. Each snippet file includes metadata as comments (name, language, description, timestamp) making them self-documenting.

---

## 2. How Claude Code Helped (Effective Prompts)

**Prompt 1:** "Create a simple MCP server for Claude Code with tools to save, list, and read code snippets. Store snippets in ~/snippets/ directory. Include package.json and index.js with clear comments."
- What Claude did: Generated the complete server structure including package.json with correct dependencies, the full index.js with all three tools, proper error handling, and extensive comments explaining each section.
- Why it was effective: Being specific about what I wanted (3 tools, file location, comments) gave Claude enough context to generate working code on the first try.

**Prompt 2:** "How should I configure Claude Code to use my MCP server? Show me both the command line and .mcp.json methods."
- What Claude did: Provided clear instructions for both configuration methods with the exact commands and JSON structure needed, including the importance of using absolute paths.
- Why it was effective: Asking for multiple methods helped me understand the options and choose the best approach for my setup.

**Prompt 3:** "My server isn't appearing in Claude Code's tools. How do I troubleshoot this?"
- What Claude did: Walked me through checking the config file, verifying paths, and reconnecting servers with /mcp command.
- Why it was effective: The systematic troubleshooting approach helped me identify that I needed to use the full absolute path in the configuration.

---

## 3. Debugging Journey (Errors and Solutions)

**Primary Issue: Server not appearing in Claude Code**
- What I tried: Initially configured .mcp.json with a relative path, restarted Claude Code multiple times, checked that npm install had run successfully.
- How I fixed it: Realized I needed to use the full absolute Windows path (C:\Users\Grays\mcp-projects\snippet-saver\index.js) instead of a relative path or ~/... path. Also learned I needed to type /mcp to reconnect servers, not just restart the window.
- What I learned: MCP configuration requires absolute paths because the server process needs to know exactly where to find the script. The /mcp command forces Claude Code to reload server configurations.

**Secondary Issue: Path formatting on Windows**
- What I tried: Used forward slashes in .mcp.json initially
- How I fixed it: Changed to backslashes or double-backslashes in the JSON file for Windows compatibility
- What I learned: Windows paths need proper escaping in JSON files (use \\ or single / works in some contexts)

---

## 4. How MCP Works (Architecture Explanation)

MCP servers communicate with AI tools like Claude Code using stdio (standard input/output) as the transport layer. When I ask Claude to save a snippet, Claude Code sends a JSON-formatted request over stdin to my server. My server's CallToolRequestSchema handler receives this request, extracts the tool name and arguments, executes the requested function (like writing a file), and sends a JSON response back over stdout. The @modelcontextprotocol/sdk handles all the protocol details - message formatting, request/response schema validation, and the stdio communication. This architecture is why MCP servers work across different AI tools - they all speak the same protocol over stdio.

---

## 5. What I'd Do Differently (Reflections)

If starting over, I would add more robust error handling for edge cases like invalid file names or disk space issues. I'd also consider adding a search/filter tool to find snippets by language or keyword, and maybe an update_snippet tool so users don't have to delete and recreate snippets. Using a JSON metadata file alongside the code files could enable better searching and categorization without parsing file headers.

---

## Time Spent

- Setup and planning: 30 minutes
- Building with Claude Code: 1.5 hours
- Debugging and testing: 1.5 hours
- Documentation: 45 minutes
- **Total time: 4 hours**

## Biggest Challenge

Getting the server to appear in Claude Code was my biggest challenge because the configuration required absolute paths and I initially didn't understand that relative paths and tilde paths wouldn't work in the .mcp.json file.

---

## Notes for Future Self

- Always use absolute paths in MCP configurations
- The /mcp command reconnects servers - don't just restart the window
- Test tools immediately after configuration to catch issues early
- Comments in code files make snippets more useful when viewed outside the MCP server
- The MCP architecture is elegant - stdio makes it simple and portable across different AI tools
