# Return feedback from a single HTML page

Choose the route based on where the agent and reader can access files. Preserve the same versioned feedback schema in both routes. Use stable IDs and accept only values tied to the delivered package.

## Download, then paste or upload

1. Package CSS, JavaScript and approved data inside the page. Insert imported text with text nodes or `textContent`. When generating an inline JSON data block, escape `<` as `\u003c` so source text cannot close the script element.
2. Download a UTF-8 JSON blob with a schema tag, dataset/package revision and only the authored feedback. Key it by the relevant unit and arm or version. Keep a visible Export action. Treat browser-local draft storage as optional convenience. File-based browser storage can vary and may be unavailable.
3. Ask the reader to paste small JSON exports, or attach the exported file for larger or sensitive collections, using a place permitted for that data. Save and validate the original return before applying changes. Read back one entry by ID to confirm the loop. Keep source records and original annotations available for comparison.

## Save to a fixed file through a local server

1. Bind a minimal server to `127.0.0.1` on an available port. Serve only the HTML and a dedicated same-origin POST save route. Have the browser open the served URL. Keep the server and output folder on the reader's machine or the explicitly authorised local workspace.
2. Check the expected Host and browser Origin. Accept bounded JSON only, validate the schema, revision and allowed unit and arm IDs, and write to a fixed project output file chosen at setup. Use a temporary file in the same directory followed by atomic replacement. For a single-reader snapshot, serialise saves and retain a previous return or use new snapshot filenames when losing an earlier return would matter.
3. Show “Saved” only after the server confirms the write. On failure keep the browser's edits and offer JSON download. Read back a saved entry from disk, confirm its ID and value, then stop the server. Simple static file serving by itself provides no write route.
