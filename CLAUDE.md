# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

tree-sitter-jai is a [tree-sitter](https://tree-sitter.github.io) grammar for the Jai programming language. It generates an incremental parser used for syntax highlighting, code navigation, and structured editing in editors and tools.

### Related Documents

- [CLAUDE-OLD.md](./CLAUDE-OLD.md) — Prior version of this file (historical)
- [highlight-targets.md](./highlight-targets.md) — Design spec for The Collapse: target highlight groups, collapse map, and estimated impact
- [parser-status-report.md](./parser-status-report.md) — Snapshot of parser metrics and cross-grammar comparison
- [session-log.md](./session-log.md) — Historical record of grammar development passes 2-9

## Key Principles

1. **Coverage over precision** — The primary metric is file parse success rate, not AST accuracy. Target: 95%+ of all Jai distribution files parse without ERROR. The current grammar (39,362 states, 111 MB) achieves only 80%.
2. **Highlight-driven design** — Every named grammar node must justify its existence by enabling a *visually distinct* highlight group that couldn't be achieved with a simpler rule. If two nodes highlight identically, they should be one node.
3. **Conceptual collapse** — Merge grammar nodes that serve the same highlighting purpose. `intrinsic_call`, `directive_call`, and `compile_time_constant` all highlight as `@keyword.directive` → collapse into one rule. See [highlight-targets.md](./highlight-targets.md) for the full collapse map.
4. **State budget** — Target ≤15,000 states (comparable to C++ at 11,551, Swift at 9,028). The current 39,362 states is 3.4x larger than C++ for a language that is NOT 3.4x more complex. Expression alternative count is the primary driver: 27 alternatives → 13,827 states (experiment #3).
5. **The accepting grammar** — When in doubt, parse it loosely rather than reject it precisely. An "accepting" grammar that assigns approximate highlights to unusual constructs is better than a "precise" grammar that produces ERROR nodes (losing ALL highlighting in that region).
6. **Measure by editor value** — Compare against reference implementations (jai-mode, JaiTools/Sublime, zed-jai) to calibrate what highlighting quality actually matters. Most of what editors display comes from ~15 rules; the other ~100 rules in our grammar add marginal visual value at enormous state cost.
7. **Test your assumptions** — Prior experiments proved many intuitions wrong. Build minimal reproduction grammars before committing to structural changes. See [session-log.md](./session-log.md) "Proven Dead Ends" section.
8. **Checkpoint discipline** — Commit but don't push. Wait for further instruction at the end of a cycle.
9. **Time tracking** — Record wall clock time at cycle start (`date +%s > /tmp/ts-jai-cycle-start`). Check at phase transitions. Hard stop at 2h30m — remaining 30m is buffer for checkpoint.
10. **Time allocation caps** — No single experiment should consume more than 40% of cycle time (~72 min). If not converging, document and move on.
11. **Cycle retrospective** — At each checkpoint, write a brief retrospective to [session-log.md](./session-log.md): what worked, what was inefficient, suggestions for process improvement.
12. **Skill documents are ground truth** — Jai skill (cheatsheet + compendium) and tree-sitter skill must be comprehensive enough for a fresh context window to reconstruct understanding.
13. **Access rules**:
    - Full access to `~/jai/jai/` during: Jai language research, testing against sample files
    - **Limited** access during grammar development: examine specific failing lines only, no discovery browsing

## Strategy: The Collapse

The grammar is being restructured from "precision parsing" to "highlight-driven design." The full design spec is in [highlight-targets.md](./highlight-targets.md).

### Success Criteria

1. **≥95% file coverage** across how_to/, modules/, and examples/ (currently 80.1%)
2. **≤15,000 parser states** (currently 39,362 — target is C++ ballpark of 11,551)
3. **All corpus tests pass** (updated for new node names)
4. **Highlight quality parity** — visual output within 90-95% of current grammar when compared side-by-side in an editor

### The Work: Three Phases

#### Phase 1: The Collapse (Structural Rewrite)

**Goal:** Dramatically reduce `_expression` alternatives and eliminate the `_type` vs `_expression` split. Follow the priority order in [highlight-targets.md § Collapse Priority Order](./highlight-targets.md#collapse-priority-order).

**Method:** Work through the collapse map one step at a time. After each step: regenerate, measure (states, actions, generation time), run tests. Tests WILL break — update expected parse trees to match new node names. Measure continuously.

The nine collapse steps, in order:
1. **Eliminate `_type` as separate rule** — fold all type alternatives into `_expression`. Remove `[$._expression, $._type]` conflict. Use `field('type', ...)` positions in declarations/parameters for highlight queries.
2. **Merge boolean/null/void into anonymous tokens** — remove `boolean_literal`, `null_literal`, `void_literal` from `_expression`. Use query `#any-of?` predicates.
3. **Merge directive expressions into `compiler_directive`** — replace `intrinsic_call`, `directive_call`, `compile_time_constant`, `run_expression`, `import_expression`, `insert_expression` with a single `compiler_directive` catch-all.
4. **Merge `struct_literal` + `array_literal` → `compound_literal`** — syntactically identical (`Type.{...}` / `Type.[...]`); distinguish by query if needed.
5. **Merge `dereference_expression` into `field_expression`** — `.*` is just a special field access.
6. **Merge `parameterized_type` into `call_expression`** — syntactically identical to function calls; distinguish by declaration context in queries.
7. **Add `compiler_directive` catch-all for struct members** — `#word` + loose args handles `#overlay`, `#align`, `#elsewhere` in struct bodies.
8. **Add anonymous struct/union as `_struct_member`** — unlocks ~65 currently-failing module files.
9. **Simplify procedure/parameter internals** — reduce sub-rule count within `procedure_definition` and `parameter_list`.

**Measurement targets per step:** Record states, actions, generation time, parser.c size, test pass/fail count. If a step increases states, investigate why before proceeding.

**Exit criteria:** All nine steps completed (or documented as blocked), all tests pass with updated expectations, state count and action budget measured.

#### Phase 2: Coverage Push

**Goal:** Maximize file parse success rate against the Jai distribution.

**Access:** Full access to `~/jai/jai/`.

1. Run ALL distribution source through the parser (how_to/, modules/, examples/, compendium files).
2. Categorize remaining failures by root cause.
3. Fix failures in descending order of file count — the collapse should have created enough action headroom for features that were previously blocked.
4. For each fix: add a test case, implement, regenerate, verify no regressions.
5. Record pass/fail matrix in [session-log.md](./session-log.md).

**Exit criteria:** ≥95% file coverage, or all remaining failures documented as genuine unsupported constructs.

#### Phase 3: Highlight Polish

**Goal:** Ensure the collapsed grammar produces good highlights in practice.

1. Rewrite `queries/highlights.scm` for new node names and collapsed structure.
2. Compare highlight output against reference implementations (JaiTools/Sublime, zed-jai, jai-mode) on representative files.
3. Add/update highlight test assertions.
4. Fine-tune query patterns — use `#any-of?`, `#match?`, field-based queries to recover any highlighting quality lost in the collapse.

**Exit criteria:** Highlight tests pass, visual comparison shows parity with pre-collapse grammar on representative files.

### Research (As Needed)

Deep Learning tracks from previous cycles remain available but are no longer a mandatory phase gate. Consult skill documents (Jai cheatsheet, tree-sitter grammar skill) as needed during collapse work. Update them if novel constructs or techniques are discovered.

**Proven dead ends** (do NOT re-attempt):
- Expression hierarchy (2-level or 3-level) — incompatible with braceless body GLR
- `token(choice(...))` on `repeat()`ed rules — counterproductive
- Private sub-rules for grouping — zero impact
- Consolidation without `token()` — counterproductive
- D-style restricted postfix — breaks `identifier = expr` conflict resolution

See [session-log.md](./session-log.md) for full experiment history.

## Build & Development Commands

```bash
# Generate parser from grammar.js (produces src/parser.c)
# WARNING: Takes ~6 minutes, uses 2-9GB RAM, produces ~108MB parser.c (3M lines)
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
- **ABI 14** (no `tree-sitter.json`) only generates `src/grammar.json` — fast but useless for testing
- **Parse table limit**: Max 65,535 action entries (uint16_t index, HARD ABI constraint). Pre-collapse grammar at 65,133/65,535 (99.4% full). The collapse should create substantial headroom.
- **Key optimization fact**: `_expression` alternative count is the primary state driver. 49 alts → 36K states. 27 alts → 14K states. The collapse targets ~20-25 alts → estimated 15-20K states.
- **`token(choice(...))` is essential**: Wrapping keyword alternatives in `token()` reduces parser-level token count. Without `token()`, consolidation is counterproductive.
- See [session-log.md](./session-log.md) for detailed experiment results from passes 2-9.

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

### Key Optimization Facts

- **`_expression` alternative count is the primary state driver**: 49 alts → 36K states, 27 alts → 14K states. Highly nonlinear.
- **`token(choice(...))` is essential for consolidation**: Without it, merging alternatives is counterproductive. With it, 49→39 alts cut gen time 25%.
- **Private sub-rules have zero impact**: Only genuine merging (fewer tokens/named rules) helps.
- **Expression hierarchy is incompatible with braceless bodies**: Proven dead end (passes 4, 7, 9).
- **GLR conflicts affect parser size, not generation time**: Removing 8 conflicts changed time by <10 sec.
- **Measure before adding any conflict**: Each costs ~1-3K states in combinatorial expansion.

See [session-log.md](./session-log.md) for full experiment results and data tables.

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

**Note:** Many of these patterns will change during The Collapse. They document the current (pre-collapse) grammar.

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

## Pre-Collapse Baseline (Pass 9)

| Source | Pass | Total | Rate |
|--------|------|-------|------|
| Test corpus | 325 | 334 | 97.3% (9 skipped) |
| Highlight tests | 383 | 383 | 100% |
| how_to/ | 78 | 80 | 97.5% |
| examples/ | 72 | 83 | 86.7% |
| modules/ | 431 | 551 | 78.2% |

**Parser stats**: 39,362 states, 44 GLR conflicts, ~4:47 gen time, 65,133/65,535 actions (99.4% full)

**Top failure categories** (many expected to be unblocked by collapse):

| Category | Files | Collapse Impact |
|----------|-------|-----------------|
| Anonymous struct/union inline | ~65 | Unblocked by step 8 (add as `_struct_member`) |
| Parenthesized expr/type ambiguity | ~13 | Unblocked by step 6 (merge `parameterized_type` into `call_expression`) |
| `#overlay` directive | ~12 | Unblocked by step 7 (catch-all `compiler_directive`) |
| `#align N` on fields | ~5 | Unblocked by step 7 |
| Other (backslash ids, `<<`, misc) | ~25 | Mixed |

Full failure breakdown and historical data in [session-log.md](./session-log.md).

## Session Log

Detailed session log entries have been moved to [session-log.md](./session-log.md) to keep this file lean.
See also [parser-status-report.md](./parser-status-report.md) for a comprehensive snapshot of parser metrics.
