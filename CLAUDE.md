# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

tree-sitter-jai is a [tree-sitter](https://tree-sitter.github.io) grammar for the Jai programming language. It generates an incremental parser used for syntax highlighting, code navigation, and structured editing in editors and tools.

### Project Status

**Concluded.** The grammar reached 86% coverage of the compiler's `how_to/` tutorials (69/80, verified) and produces usable syntax highlighting, but hit a fundamental limit: Jai's braceless control-flow bodies require GLR ambiguity that inflates the parser to 18,448 states (≈1.6× C++, the largest mainstream tree-sitter grammar), and tree-sitter's static conflict resolution defeats the remaining workarounds. The full analysis lives in [README.md](./README.md) and [parser-status-report.md](./parser-status-report.md). The strategy and patterns documented below are retained as the methodology of record — treat them as historical unless development resumes. All development branches were consolidated onto `master` for publication; the `jim/*` branch names referenced throughout are historical-era labels, not published branches.

### Related Documents

- [README.md](./README.md) — Public-facing overview and conclusion
- [CLAUDE-OLD.md](./CLAUDE-OLD.md) — Prior version of this file (historical)
- [highlight-targets.md](./highlight-targets.md) — Editor highlight group research (Emacs, Neovim, Zed, Helix catalogs)
- [parser-status-report.md](./parser-status-report.md) — Snapshot of parser metrics and cross-grammar comparison
- [session-log.md](./session-log.md) — Historical record of grammar development passes 2-9
- [DEEP_THINK.md](./DEEP_THINK.md) — Historical conflict-taxonomy analysis (the-collapse era, 2026-02-14)

## Key Principles

1. **Editor-first design** — The highlights.scm is the spec; the grammar is its implementation. Every named grammar node must justify its existence by enabling a *visually distinct* highlight that couldn't be achieved with a simpler rule.
2. **Tests before grammar** — Highlight tests are written first based on the target highlights.scm. They encode "what the user sees in their editor." As grammar rules are added, assertions light up progressively. Corpus tests (S-expression) follow the grammar since they depend on tree shape.
3. **Cheapest grammar that serves highlighting** — If two constructs highlight identically, they should be one grammar rule. Sublime highlights ALL directives with `#\w*` → one color. We don't need 24 separate directive rules.
4. **~25 named nodes drive all visual distinction** — Comments, strings, literals, declaration (with fields), call_expression, field_expression, struct_field, parameter, note, scoped_identifier, and a handful more. Everything else is matched by literal token strings in highlights.scm.
5. **Accepting over precise** — When in doubt, parse it loosely. An "accepting" grammar that assigns approximate highlights is better than a "precise" grammar that produces ERROR nodes (losing ALL highlighting in that region).
6. **State budget is real** — Target ≤15,000 states. `_expression` alternative count is the primary driver (49 alts → 36K states, 27 alts → 14K). Every alternative must earn its place.

### Proven Dead Ends (do NOT re-attempt)

- Expression hierarchy (2-level or 3-level) — incompatible with braceless body GLR
- `token(choice(...))` on `repeat()`ed rules — counterproductive
- Private sub-rules for grouping — zero impact
- Consolidation without `token()` — counterproductive
- D-style restricted postfix — breaks `identifier = expr` conflict resolution
- Parse table limit: max 65,535 action entries (uint16_t, HARD ABI constraint)

### Standing Rules

- **Checkpoint discipline** — Commit but don't push. Wait for further instruction at the end of a cycle.
- **Access rules**: Full access to `~/jai/jai/` during research and testing. Limited during grammar development.
- **Skill documents are ground truth** — Jai skill and tree-sitter skill must be comprehensive enough for a fresh context window.

## Strategy: Editor-Targeted Rebuild

Work backwards from what editors display. The target highlights.scm (`reference/target-highlights.scm`) defines what capture groups the grammar must produce. The grammar is the minimum structure needed to deliver those captures.

### Phase 1: Write Highlight Tests (tests-first)

Write highlight test files (`test/highlight/*.jai`) based on `reference/target-highlights.scm`. Each file covers a category of highlighting:

| Test File | Captures Tested | Grammar Rules Implied |
|---|---|---|
| `literals.jai` | @number, @string, @string.escape, @constant.builtin | integer/float/string/bool/null/void literals |
| `declarations.jai` | @function, @constant, @type.definition, @variable | declaration + procedure/struct/enum/union values |
| `types.jai` | @type, @variable.parameter | field('type', ...) in decl/param/cast/array/return |
| `calls_and_fields.jai` | @function.call, @property, @module | call_expression, field_expression, scoped_identifier |
| `control_flow.jai` | @keyword | if/for/while/return/break/continue/case/etc. |
| `directives.jai` | @keyword.directive, @keyword.import | #word tokens as anonymous strings |
| `operators.jai` | @operator, @punctuation.bracket, @punctuation.delimiter | binary/unary expressions, literal tokens |
| `attributes.jai` | @attribute | note rule (@name, @"string") |
| `structs_enums.jai` | @property, @constant (enum values) | struct_field, enum_value, field_initializer |

These tests will initially fail (no grammar to parse them). As grammar rules are added in Phase 2, assertions progressively pass. Some assertions may need tweaking when the actual parse tree differs from expectations.

### Phase 2: Bottom-Up Grammar Rebuild

Back up the current grammar (`reference/grammar-target-editors.js`). Start from a minimal skeleton and build up, measuring states at each step. The existing `src/scanner.c` is preserved unchanged.

Build order — each step adds grammar rules that light up a set of highlight tests:

| Step | Rules Added | Highlight Tests Activated | Expected States |
|---|---|---|---|
| 1. Skeleton | literals, identifier, binary/unary expr, block, expression_statement | `literals.jai`, `operators.jai` (partial) | ~200 |
| 2. Declarations | declaration (all 3 forms), _declaration_value | `declarations.jai` (partial — no proc/struct yet) | ~500 |
| 3. Control flow | if, for, while, return, break/continue/remove, case, assignment | `control_flow.jai` | ~1,500 |
| 4. Procedures | procedure_definition, parameter_list, return_type | `declarations.jai` (full), `types.jai` (partial) | ~2,500 |
| 5. Struct/enum/union | struct_field, enum_value, struct/enum/union_definition | `structs_enums.jai` | ~3,500 |
| 6. Calls & fields | call_expression, field_expression, index_expression, scoped_identifier | `calls_and_fields.jai` | ~4,500 |
| 7. Directives | Generic directive consumption (anonymous #word tokens), import, static_if, asm_block | `directives.jai` | ~5,500 |
| 8. Advanced exprs | cast, autocast, deref, range, struct/array_literal, polymorphic, lambda, ifx | `types.jai` (full) | ~7,000 |
| 9. Attributes | note rule | `attributes.jai` | ~7,200 |
| 10. Braceless bodies | prec.dynamic + GLR conflicts for if/for/while | — | ~8,000 |
| 11. Coverage push | Fix failures against distribution files | — | ~9,000 |

State estimates are rough — actual numbers depend on conflict interactions. The key constraint: stay under 15,000 states and 65,535 actions.

At each step:
1. Add grammar rules
2. Regenerate (`tree-sitter generate`) — check states and gen time
3. Run highlight tests (`tree-sitter test`) — check which assertions now pass
4. Parse how_to files — check coverage improvement
5. Commit if states are acceptable. Revert and reconsider if budget is blown.

### Phase 3: Coverage Push & Polish

Once highlight tests pass and the grammar is structurally complete:
1. Run against `~/jai/jai/how_to/`, `modules/`, `examples/` — measure pass rates
2. Categorize failures. Fix in priority order (most files affected first).
3. For constructs that blow the action budget: use the "accepting grammar" principle — parse loosely rather than reject.
4. Write corpus tests (S-expression) for the final grammar shape.
5. Finalize highlights.scm (copy from `reference/target-highlights.scm`, adjust for actual node names).
6. Compare highlight output against Emacs jai-mode, Sublime JaiTools, Zed plugin.

### Success Criteria

1. **Highlight tests pass** — all assertions in `test/highlight/*.jai` green
2. **≥90% how_to coverage** — at least 72/80 files parse without ERROR
3. **≤15,000 parser states** — comparable to C++ (11,551), Swift (9,028)
4. **Generation time ≤60 seconds** — fast enough for iterative development
5. **Highlight quality parity** — visual output comparable to Emacs jai-mode / Sublime JaiTools

### Key Design Decisions

**Directives**: No separate named rules per directive. All `#word` tokens appear as anonymous strings in whatever structural rule consumes them. Highlights.scm matches them by literal string: `["#import" "#run" "#if" ...] @keyword.directive`.

**Intrinsics**: `type_of(x)`, `size_of(x)` etc. parsed as regular `call_expression`. Highlights.scm uses `#any-of?` predicate on the function name to highlight as `@keyword` instead of `@function.call`.

**Directive structure**: Some directives need structural parsing (static_if has if/else, #insert has block/expr, #asm has scanner body). These get structural rules but DON'T need unique node names for highlighting — the `#if`/`#insert`/`#asm` tokens are matched by literal string.

**Types**: Identified by field position, not by node type. `field('type', ...)` in declaration, parameter, cast_expression, array_type, return_type. No separate `_type` rule.

### Prior Work (reference only)

- **Branch `jim/the-collapse`**: Original 39K-state grammar (passes 2-9). See [session-log.md](./session-log.md).
- **Branch `jim/ground-up`**: Bottom-up rebuild reaching 7,205 states, 55/80 how_to. Checkpointed at `c1d0510`.
- **`reference/` directory**: Original grammar files, target-highlights.scm spec, editor plugin references.
- **[highlight-targets.md](./highlight-targets.md)**: Editor highlight group catalog (Emacs, Neovim, Zed, Helix).

## Build & Development Commands

```bash
# Generate parser from grammar.js (produces src/parser.c)
# Skeleton: ~0.2s. Full grammar may take minutes — monitor as build progresses.
~/.cargo/bin/tree-sitter generate

# Run all corpus tests + highlight tests
~/.cargo/bin/tree-sitter test

# Run a specific test by name (substring match)
~/.cargo/bin/tree-sitter test -f "test name"

# Parse a specific file to inspect the tree
~/.cargo/bin/tree-sitter parse path/to/file.jai

# Parse with --quiet to show only errors
~/.cargo/bin/tree-sitter parse path/to/file.jai --quiet

# Check all how_to files RECURSIVELY (primary integration test)
find ~/jai/jai/how_to -name "*.jai" -type f | sort | while read f; do
  result=$(~/.cargo/bin/tree-sitter parse "$f" --quiet 2>&1)
  if echo "$result" | grep -q "ERROR\|MISSING"; then
    echo "FAIL: $f"
  else
    echo "PASS: $(basename $f)"
  fi
done

# Check all module files recursively (secondary integration test)
for f in $(find ~/jai/jai/modules -name '*.jai' | sort); do
  result=$(~/.cargo/bin/tree-sitter parse "$f" --quiet 2>&1)
  if echo "$result" | grep -q "(ERROR"; then echo "FAIL: $f"
  else echo "PASS: $f"; fi
done

# Build WASM and launch interactive playground
~/.cargo/bin/tree-sitter build --wasm && ~/.cargo/bin/tree-sitter playground
```

tree-sitter CLI is installed via cargo (`~/.cargo/bin/tree-sitter`, v0.26.5). Do NOT use `npx tree-sitter`.

All generated files (`src/parser.c`, `src/grammar.json`, `src/node-types.json`) are produced by `tree-sitter generate` from `grammar.js`. Never edit generated files directly.

### Parser Generation Notes

- **ABI 15** (default with `tree-sitter.json` present) generates `src/parser.c`
- **Parse table limit**: Max 65,535 action entries (uint16_t index, HARD ABI constraint)
- **Key driver**: `_expression` alternative count is the primary state driver. 49 alts → 36K states. 27 alts → 14K states.
- **`token(choice(...))` is essential**: Wrapping keyword alternatives in `token()` reduces parser-level token count. Without `token()`, consolidation is counterproductive.

## Architecture

- **grammar.js** — The entire language grammar definition using tree-sitter's JavaScript DSL (ESM). This is the primary source file. All parser rules, precedence levels, conflicts, and token definitions live here.
- **src/scanner.c** — External scanner for context-sensitive tokens:
  1. **BLOCK_COMMENT**: Nested `/* */` with depth tracking
  2. **HERE_STRING_BODY**: `#string DELIM...DELIM` here-strings with delimiter matching; supports indented delimiters and `,modifier` flags
  3. **ASM_BODY**: `#asm { ... }` inline assembly blocks consumed as opaque tokens (brace-matched, respects comments and strings)
  4. **BACKSLASH_IDENTIFIER**: `name\_part` identifiers with `\` joining segments; supports optional whitespace after `\` for visual alignment (e.g., `month\      _starting_at_0`). Returns false if no `\` found, letting internal `identifier` regex handle it.
- **queries/highlights.scm** — Syntax highlighting queries mapping AST node types to highlight groups. Priority ordering: `(identifier) @variable` must come FIRST (lowest priority), then specific patterns override it (last match wins in tree-sitter).
- **queries/tags.scm** — Symbol tagging queries for code navigation.
- **queries/injections.scm** — Language injection rules.
- **test/corpus/*.txt** — Test cases: source code paired with expected S-expression parse trees.
- **test/highlight/*.jai** — Highlight test files with inline assertions (`// <- group` and `// ^ group`).
- **bindings/** — Generated language bindings (C, Go, Java, Node, Python, Rust, Swift, Zig).
- **reference-grammars/** — 17 cloned tree-sitter grammars for study (Go, Rust, Odin, D, Zig, etc.)

## Skills & Knowledge Base

- **Jai language skill**: `~/.claude/skills/jai-language/` — Comprehensive cheatsheet and 14-file compilable compendium (every snippet verified against Jai beta 0.2.025)
- **Tree-sitter grammar skill**: `~/.claude/skills/tree-sitter-grammar/` — DSL reference, precedence patterns, conflict resolution, external scanner patterns, state explosion mitigation, reference grammar comparison
- **Emacs ts-mode skill**: `~/.claude/skills/emacs-ts-mode/` — treesit.el API for building editor modes

See "Proven Facts" in Key Principles above. Full experiment data in [session-log.md](./session-log.md).

## Test Corpus Format

Tests in `test/corpus/*.txt` follow this format:

```
================================================================================
Test name
================================================================================

source code here

--------------------------------------------------------------------------------

(expected_parse_tree
  (in_s_expression_format))
```

Multiple tests are separated by the `===` header lines. The parse tree must exactly match `tree-sitter parse` output.

## Highlight Test Format

Tests in `test/highlight/*.jai` are valid Jai source files with assertion comments:
- `// <- group` — asserts column 0 of the previous source line has the given highlight
- `// ^ group` — the `^` column position on the previous source line has the given highlight
- Code must be valid (parseable) Jai — statements like `defer`, `#asm` must be inside function bodies

## Grammar Design Patterns

**Note:** These patterns document the grammar as concluded on `master` (developed on the historical `jim/target-editors` branch).

### Critical Patterns (affect correctness)

- **Single-token `.` compounds**: `.{`, `.[`, `.*`, `..` MUST be single tokens to avoid ambiguity with field access.
- **Unary `*` uses `prec.right(PREC.MULTIPLICATIVE)`** not `PREC.UNARY` — creates required GLR conflict for `if x * x == 25 break;`.
- **Braceless body** uses `prec.dynamic(1)` on the statement rule + GLR conflicts for each postfix operation. The `binary_expression` conflicts are "unnecessary" per tree-sitter but **required** for `!=` tokenization.
- **Spread `..` restricted to `argument_list`** only — prevents conflict with range operator.

### External Scanner (scanner.c)

Five token types: `BLOCK_COMMENT` (nested), `HERE_STRING_BODY` (delimiter-matched), `ASM_BODY` (brace-matched opaque), `BACKSLASH_IDENTIFIER` (`name\_part`), `TRAILING_DOT_FLOAT` (`0.` disambiguated from `..`/`.{`/`.[`/`.*`).

## Jai Language Reference

The Jai compiler distribution at `~/jai/jai/` contains the authoritative language reference:
- **how_to/** — 80 `.jai` files across subdirectories covering all language features. Primary test corpus. Must be tested **recursively** (`find ... -name "*.jai"`), not just top-level.
- **examples/** — 9 real-world example programs
- **modules/** — 551 standard library module files with production Jai code

## Historical Baselines

**Original grammar (Pass 9, branch `jim/the-collapse`)**: 39,362 states, 44 conflicts, ~4:47 gen, 78.2% modules. Full data in [session-log.md](./session-log.md).

**Ground-up rebuild (branch `jim/ground-up`)**: 7,205 states, 70 conflicts, ~25s gen, 55/80 how_to files.

## Session Log

Detailed session log entries have been moved to [session-log.md](./session-log.md) to keep this file lean.
See also [parser-status-report.md](./parser-status-report.md) for a comprehensive snapshot of parser metrics.
