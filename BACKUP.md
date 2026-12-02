# Sudoku Garden — GitHub backup

Snapshot of the Rork project (android/, web/, multiplayer/, rork.json), pushed from Rork.

Excluded: .rork/ (Rork project state and chat history), .env files (secrets live in Rork's env store, not in files).

## .b64 files

Binary files (web/public/icon.png, web/public/favicon.png, android/gradle/wrapper/gradle-wrapper.jar) are stored base64-encoded with a .b64 suffix. To restore:

    base64 -d web/public/icon.png.b64 > web/public/icon.png

## Restore

Copy the files back into the project root (or a new Rork project), then run bun install / let Rork sync. The gradle wrapper jar can also be regenerated with `gradle wrapper`.
