# Consistent directory layout for backend modules and frontend features

Structural refactor requested after teacher feedback. It covers every module rather than one issue, so `issues` is empty.

```json
{
  "entry_id": "68cff59b-db41-499e-9b4a-3c5174550f4c",
  "timestamp": "2026-12-29T00:47:45+02:00",
  "timezone": "Europe/Bucharest",
  "human_developer": "DuarteLagoela",
  "ai_environment": "Claude Code (VS Code extension)",
  "model": "Claude Opus 5.6",
  "reasoning_effort": "Not confirmed for this task",
  "prompt_intent": "Refactor the directory structure so modules are better organized, following teacher feedback, and prepare a branch for a pull request.",
  "issues": [],
  "requirements": [
    "NFR-003",
    "NFR-004"
  ],
  "branch": "refactor/module-directory-structure",
  "pull_requests": [],
  "files": [
    "backend/src/main/java/com/ubb/genai/",
    "backend/src/test/java/com/ubb/genai/",
    "backend/src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports",
    "frontend/src/",
    "docs/architecture/overview.md",
    "docs/decisions/README.md",
    "docs/integration/event-lifecycle-contract.md",
    "docs/integration/event-authoring-contract.md",
    "AGENTS.md"
  ],
  "verification": [
    {
      "command": "mvnw test on a copy of main and on a copy of the refactored tree, each split into two parallel shards (eventlifecycle + auth; events + organizations + context test), Temurin 21, PostgreSQL through rootless Podman",
      "result": "331 tests run before and after (130 + 201); 0 failures, 0 errors, 0 skipped",
      "kind": "AI-assisted verification"
    },
    {
      "command": "mvnw verify -DskipTests",
      "result": "Exit 0; application packaged",
      "kind": "AI-assisted verification"
    },
    {
      "command": "npm run lint; npm run build; npm test (frontend)",
      "result": "Lint exit 0 with the same two warnings as main; build passed; 65 tests passed before and after",
      "kind": "AI-assisted verification"
    },
    {
      "command": "Diff review of changed lines other than import and package statements",
      "result": "Only qualified names in JPQL, strings and imports changed, plus EventSearchMatcher and its two methods becoming public",
      "kind": "AI-assisted verification"
    }
  ],
  "human_interventions": [
    "Relayed the teacher's feedback that modules should be better organized in directories and requested the refactor."
  ],
  "human_review": {
    "status": "Pending student review",
    "reviewer": null,
    "confirmation": null
  },
  "outcome": "Files moved into one layout for every module (decision D-013). No endpoint, schema, configuration key or behavior change is intended. The application was not started or tested in a browser. Branches created earlier need their imports updated when they merge."
}
```
