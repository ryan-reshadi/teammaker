# Repository guidance

## Commits

Commit every feature you add while working. Keep each feature in its own
commit, and include the related implementation and documentation changes.

## Project knowledge graph

Before exploring source files for architecture, code ownership, or cross-module
behavior, read `graphify-out/GRAPH_REPORT.md` when it exists. Use
`graphify-out/graph.json` to answer focused relationship questions and identify
the relevant source locations. Then open only those source files to verify
details or make changes. Do not use the graph as a substitute for checking the
current source when correctness depends on implementation details.

If the report or graph is missing, tell the user the project graph has not been
built yet and use normal repository exploration for the current task.

Refresh the graph after significant code or documentation changes when the
Graphify CLI is available. Keep `graphify-out/` committed so other agents and
contributors can start from the same project map.
