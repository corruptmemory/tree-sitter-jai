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

## Strategy: Ground-Up Rebuild

The grammar is being rebuilt from scratch using a bottom-up approach. Rather than trying to collapse a 39K-state grammar down to 15K, we start from a ~220-state skeleton and build up to the target deliberately, measuring the cost of every addition.

The design spec in [highlight-targets.md](./highlight-targets.md) defines what the final grammar should look like (target highlight groups, collapse map). The `reference/` directory contains the original grammar for cribbing specific patterns.

### Success Criteria

1. **≥95% file coverage** across how_to/, modules/, and examples/
2. **≤15,000 parser states** (C++ is 11,551, Swift is 9,028)
3. **All corpus tests pass** (new tests written for rebuilt grammar)
4. **Highlight quality parity** — visual output within 90-95% of pre-rebuild grammar

### Why Ground-Up Instead of Top-Down

The previous grammar took ~5 minutes per generation cycle. Every conflict fix, every experiment, every test required a 5-minute wait. The ground-up approach starts at 0.15 seconds and stays fast for most of the build, enabling 10-100x faster iteration.

The `reference/` directory preserves the original grammar (`grammar-original.js`, `highlights-original.scm`) and the partially-collapsed version (`grammar-collapse.js`) for cribbing patterns.

### Build-Up Order

Each step: add rules, regenerate, measure (states, gen time, parser.c size), test. Track cumulative cost.

1. **Skeleton** (DONE) — literals, identifiers, basic expressions (binary, unary, call, field, index, parenthesized), declarations (all 3 forms), basic statements (if, for, while, return, assignment, break/continue/remove), block. **220 states, 0.15s gen.**
2. **Procedures** — procedure_definition, parameter_list, parameter, return_type. Enables function declaration highlighting.
3. **Struct/enum/union** — struct_definition, enum_definition, union_definition, struct_field, enum_value. In `_declaration_value` only.
4. **Type-construction rules** — pointer_type, array_type, polymorphic_type in `_expression` (no separate `_type` rule). procedure_type.
5. **Directives** — import_directive, compiler_directive catch-all, #run, static_if, #code, #insert, scope directives. Use `token(choice())` for consolidation. Notes (@attr).
6. **Remaining expressions** — cast/autocast, struct_literal, array_literal, dereference, range, ifx, lambda, spread, here_string, assignment_expression.
7. **Braceless bodies** — Add `prec.dynamic` and GLR conflicts for if/for/while braceless body support.
8. **Coverage push** — Run against distribution, fix failures in priority order.
9. **Highlight polish** — Rewrite highlights.scm, add highlight tests, compare against references.

### Proven Dead Ends (do NOT re-attempt)

- Expression hierarchy (2-level or 3-level) — incompatible with braceless body GLR
- `token(choice(...))` on `repeat()`ed rules — counterproductive
- Private sub-rules for grouping — zero impact
- Consolidation without `token()` — counterproductive
- D-style restricted postfix — breaks `identifier = expr` conflict resolution
- Top-down collapse of the full grammar — 5-minute generation cycles make iteration impractical

See [session-log.md](./session-log.md) for full experiment history.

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
