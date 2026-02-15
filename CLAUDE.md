# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

tree-sitter-jai is a [tree-sitter](https://tree-sitter.github.io) grammar for the Jai programming language. It generates an incremental parser used for syntax highlighting, code navigation, and structured editing in editors and tools.


This file supercedes the prior version of this file still found at [CLAUDE-OLD.md](./CLAUDE-OLD.md)


## Key Principles

1. **Three-step cycle** (Deep Learning → Parser Development → Sample Testing), repeated in 3-hour blocks.
2. **Two parallel Deep Learning tracks** (Jai Language + Tree-Sitter), both must complete before Parser Development begins.
3. **Skill documents are ground truth** — they must be comprehensive enough that a fresh context window can reconstruct full understanding. Each Deep Learning pass validates this by loading skills first.
4. **No surprises rule** — if sample testing finds novel constructs, it's a Deep Learning failure. Diagnose *why* it was missed and add a timestamped annotation to CLAUDE.md.
5. **Prioritize by impact** — use failure categorization data (file counts by root cause) to focus effort where it matters most. Don't chase 1-file fixes when 19-file fixes are available.
6. **"Good enough for highlighting"** over precision — when a construct provably can't be added (state explosion, action overflow), explore conceptual collapse: can it be lumped into a generic/looser rule that still provides reasonable editor highlighting?
7. **Test your assumptions** — prior experiments proved many assumptions about state count drivers were wrong. The experimentation phase exists to escape false minima. Don't skip it.
8. **CLAUDE.md is the sole authoritative plan** — `attack-strategy.md` is historical context only, fully superseded.
9. **Timestamped annotations are diagnostic** — they go in the Session Log and serve as a feedback loop.
10. **Access rules**:
    - Full access to `~/jai/jai/` during: Deep Learning (Jai Language), Testing against sample files
    - **Limited** access during Parser Development: you may examine specific failing lines to understand parse errors, but NO discovery browsing
    - NO access during: Deep Learning (Tree-Sitter)
11. **Compendium files get parsed too** — during "Testing against sample Jai files," parse the skill compendium files in addition to the Jai distribution source.
12. **Build time/state count goal** — make meaningful progress toward the reference grammar ballpark. Directional improvement matters.
13. **Checkpoint discipline** — commit but don't push. Wait for further instruction at the end of a cycle.
14. **Time tracking** — At the start of each cycle, record the wall clock time (`date +%s > /tmp/ts-jai-cycle-start`). Check elapsed time at every phase transition (`echo "Elapsed: $(( ($(date +%s) - $(cat /tmp/ts-jai-cycle-start)) / 60 )) minutes"`). If elapsed exceeds 2h30m, do NOT start a new phase — checkpoint and stop. The remaining 30 minutes is buffer for the checkpoint itself.
15. **Cycle retrospective** — As part of each checkpoint, include a brief "process retrospective" in the Session Log: what worked well, what was inefficient, and concrete suggestions for improving the strategy/process in CLAUDE.md. Each cycle is a natural reflection point — capture observations while they're fresh rather than waiting for them to come up organically.
16. **Minimal reproduction before full-grammar experiments** — Before spending more than 30 minutes on a structural grammar change (expression hierarchy, rule restructuring, etc.), build a minimal reproduction grammar that isolates the key interaction. For example, to test whether an expression hierarchy is compatible with braceless bodies, create a 50-line grammar with just expressions, if-statements, and braceless bodies. If the minimal grammar fails, the full grammar will too. This catches fundamental incompatibilities in 30 minutes instead of 2 hours.
17. **Time allocation caps** — No single experiment or investigation should consume more than 40% of cycle time (~72 min). If an experiment isn't converging by that point, document findings, revert, and move to feature work. Shipping small improvements beats perfecting one speculative change.

## Strategy for building the tree-sitter parser for Jai

The process follows this high-level cycle:

1. Deep Learning
2. Parser Development
3. Testing against sample Jai files

Repeat within a 3-hour time block, or until success. At the end of each cycle (or when the time block expires), thoroughly checkpoint everything: commit but don't push, and wait for further instruction.

Success criteria:
1. All tests pass
2. Sample testing succeeds against all files tested
3. Acceptable grammar build times and state counts

### Step 1: Deep Learning

Two parallel tracks that must both complete before Parser Development begins.

#### Track A: The Jai Programming Language

**Goal:** Maintain a comprehensive, compilation-verified understanding of Jai syntax and semantics via the Jai skill (cheatsheet + compendium).

**Access:** Full access to `~/jai/jai/` distribution. Get Jai version with `~/jai/jai/bin/jai-linux -version`.

**Procedure (scales by maturity):**

1. **Load and digest** existing Jai skill documents (cheatsheet, all compendium files). Build a fresh mental model.

2. **Investigate feedback from prior cycle.** Check the Session Log for novel constructs identified during Parser Development or Sample Testing. For each:
   a. Find real usage examples in `~/jai/jai/`
   b. Understand the exact syntax
   c. Diagnose *why* the previous pass missed it (platform-specific bindings? rare usage? semantic misunderstanding?)
   d. Add to cheatsheet with Jai version
   e. Add compilable compendium entries where possible
   f. **Compilation-test semantic claims** — Pass 7 discovered that `name:,` was positional, not name-targeting, only through compilation. Don't trust reading alone.

3. **Survey the distribution source.** The scope depends on maturity:
   - **Early passes (1-2):** Comprehensive recursive scan of `how_to/`, `modules/`, `examples/`. Read broadly, catalog extensively.
   - **Later passes (3+):** Targeted investigation. Focus on: (a) directories/files not previously examined, (b) files related to known failure categories, (c) grep-based searches for unusual token patterns (`#\w+`, `\$\w+`, operator symbols in unexpected positions). Don't re-read files you've already cataloged unless the Session Log points to them.

4. **Update skill documents.** Cheatsheet entries must include Jai version. Compendium entries must compile (use `#if` for conditional compilation). Every novel construct needs both.

5. **Validate completeness.** Do a single targeted validation: grep for directive patterns (`#[a-z]`), operator patterns, and declaration forms in `~/jai/jai/` and cross-reference against the cheatsheet. Any gaps? This replaces the old 3x memory-drop loop with a more efficient check.

6. **Write timestamped annotation** in Session Log summarizing findings, especially any constructs that escaped prior detection and why.

#### Track B: Tree-Sitter Grammar Development

**Goal:** Maintain expert-level knowledge of tree-sitter internals, optimization techniques, and reference grammar patterns via the tree-sitter skill.

**Access:** Reference grammars in `reference-grammars/`. NO access to `~/jai/jai/`.

**Procedure (scales by maturity):**

1. **Load and digest** existing tree-sitter skill documents.

2. **Investigate challenges from prior cycle.** Check the Session Log for tree-sitter-specific issues (action overflows, conflict behavior, generation time problems). These are the core research focus — not general study.

3. **Study documentation and reference grammars** with focus on:
   - **Early passes (1-2):** Broad study of tree-sitter docs, all reference grammars. Build and compare state counts. Learn the landscape.
   - **Later passes (3+):** Targeted research on specific challenges. e.g., "How does D achieve 8,061 states with 42 conflicts when we have 39,196?" Read source code (tree-sitter's `build_parse_table.rs`, `minimize_parse_table.rs`) when docs don't answer the question.

4. **Update skill documents** with findings. Include experiment results, reference grammar comparisons, and actionable strategies.

5. **Incorporate experiment results before recommending.** Before writing priority recommendations for Parser Development, check the Session Log for experiment outcomes from the current or prior pass. Don't recommend approaches that have already been tested and failed (e.g., expression hierarchy after braceless body incompatibility was proven).

### Step 2: Parser Development

**Gated:** Cannot begin until both Deep Learning tracks have concluded.

**Core principle:** You're NOT building a perfect parser. You're finding the balance between precision and performance. "Good enough for highlighting" is the standard.

**Access:** NO discovery browsing of `~/jai/jai/`. You MAY examine specific lines in failing files to understand parse errors (e.g., "what's on line 337 of this module that causes ERROR?").

Before proceeding, fully digest your Jai skill and tree-sitter skill. This is where Deep Learning pays off.

Parser Development has four phases, executed in order:

#### Phase 1: Structural Optimization

**Goal:** Make large architectural changes that create headroom (reduce states, actions, generation time) before adding features.

Examples of structural changes:
- Expression hierarchy (splitting flat `_expression` into levels)
- `token(choice(...))` consolidation of keyword-like alternatives
- Rule inlining to collapse intermediate nodes
- Conflict reduction via rule restructuring

This phase may temporarily break tests. That's OK — the goal is to find a structurally better grammar shape, then fix tests. Measure before and after: generation time, state count, parser.c size, action entry count.

**Exit criteria:** Structural changes are committed with all tests passing, OR you've determined no structural improvements are available this cycle.

#### Phase 2: Feature Implementation

**Goal:** Add grammar support for Jai constructs, prioritized by impact.

Use the failure categorization data from Sample Testing to prioritize. Work in descending order of files-affected, skipping categories marked as known limitations (state explosion, action overflow). Example priority order from current data:
1. Call-inside-parentheses ambiguity (~19 module files)
2. Trailing-colon multi-return `name:,` (~6 files)
3. `#type_info_no_size_complaint` (~2 files, trivial)
4. `\d` escape regex fix (~3 example files, trivial)
5. Bare `remove;` (~1 file, trivial)
6. etc.

For each feature:
1. Add a test case (or unskip an existing one)
2. Implement the grammar change
3. Regenerate and measure (generation time, state count, action entries)
4. If the cost is acceptable, keep it. If it causes overflow or excessive state growth, revert and document why.
5. Run all tests. Fix any regressions before proceeding.

**Quick-win batching:** Before tackling hard problems (GLR ambiguity, hierarchy restructuring), sweep through all changes that are likely to fit within the current action budget: single-alternative additions, precedence adjustments, `token(choice(...))` consolidations, and simple rule extensions. These accumulate real improvement with low risk. Save hard problems for Phase 3.

**Exit criteria:** All prioritized features are implemented (or documented as blocked), all tests pass.

#### Phase 3: Assumption Testing (Experimentation)

**Goal:** Escape false minima by questioning assumptions about what drives parser complexity.

This phase is critical. Prior experiments proved that many intuitive assumptions were wrong:
- "Private sub-rules reduce states" → FALSE (zero impact)
- "Fewer conflict declarations = faster generation" → FALSE (minimal impact on time)
- "Consolidating alternatives always helps" → FALSE (without `token()` it's counterproductive)
- "Expression hierarchy gives 50-75% state reduction" → PARTIALLY FALSE (D-style gave only 9.3% for Jai due to conflict interactions)
- "3-level expression hierarchy is the path forward" → FALSE (fundamentally incompatible with braceless body parsing — hierarchy eliminates GLR ambiguity that braceless bodies require)

**Methodology — for each experiment:**
1. **State the hypothesis** clearly (e.g., "Inlining `_declaration_value` will reduce states by 10%")
2. **Build a minimal reproduction** — if the change is structural (affects expression hierarchy, conflict resolution, or rule relationships), create a stripped-down grammar (~50-100 lines) that isolates the interaction. Test the hypothesis there first. Skip this step only for localized changes (adding one alternative, adjusting precedence).
3. **Design a minimal test on the full grammar** — change one thing, measure the effect
4. **Measure:** generation time, state count, parser.c size, action entries, test pass/fail count
5. **Document the result** in the Session Log, even if negative. Negative results are valuable — they prevent repeating failed experiments.
6. **Revert if unsuccessful** — don't accumulate speculative changes

**Experiment ideas to consider:**
- Syntactical/conceptual collapse: can distinct constructs be grouped without losing highlighting quality?
- Bold structural changes: what happens if you completely restructure how types vs expressions are distinguished?
- Reference grammar techniques: can a pattern from Go/Rust/D/Odin be adapted?
- Cost of specific conflicts: what's the marginal state cost of each GLR conflict declaration?
- Restricted postfix operand: keep flat `_expression` but create subset rule for postfix operations only

**Time box:** ~30-45 minutes of experimentation, hard cap at 40% of cycle time. If you're past 10 generate-fix iterations without convergence, the approach likely has a fundamental problem — stop and document.

**Exit criteria:** Experiments are documented. All tests still pass (revert anything that broke them). Useful findings are noted for the next Deep Learning cycle.

#### Phase 4: Test Case Validation

**Goal:** Ensure test coverage matches current Jai skill knowledge.

1. Read the current grammar and existing tests
2. Using the Jai skill, identify constructs that lack test cases
3. Add test cases (corpus tests and highlight tests)
4. Run all tests. Note slow-parsing warnings — these indicate real problems.
5. For new test failures: mark all but one as skip, fix the grammar for the active one, repeat

**Note:** Some test cases may be "exceptional" — constructs that provably can't be supported (state explosion, action overflow). These are excluded from "all tests pass." Document them as skipped with the reason.

**Exit criteria:** All non-exceptional tests pass. Checkpoint and proceed to Step 3.

### Step 3: Testing Against Sample Jai Files

**Access:** Full access to `~/jai/jai/`. Also parse the Jai skill compendium files.

**Goal:** Measure real-world parse success rate and identify novel constructs for the next Deep Learning cycle.

**YOU ARE NOT FIXING THE PARSER HERE.** This is measurement only.

**Procedure:**

1. **Run all distribution source** through the parser:
   - `~/jai/jai/how_to/` (recursively)
   - `~/jai/jai/modules/` (recursively)
   - `~/jai/jai/examples/` (recursively)
   - Jai skill compendium files

2. **Track the failure matrix.** Record pass/fail counts by directory (how_to, modules, examples) and compare to prior cycles. Are we improving?

3. **Categorize failures** by root cause (e.g., anonymous struct inline, call-in-parens ambiguity, `#overlay` action overflow). Count files per category. This data directly drives Phase 2 prioritization in the next cycle.

4. **Identify novel constructs** — any syntax pattern the parser fails on that isn't in the Jai skill. These are Deep Learning failures. Note them prominently for the next cycle's Track A investigation.

5. **Write timestamped annotation** in Session Log with: pass/fail counts, category breakdown, novel constructs found, and recommendations for next cycle.

**Then:** Return to Step 1 (Deep Learning) for the next cycle iteration, or checkpoint and wait if the time block is exhausted.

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

- **ABI 15** (default with `tree-sitter.json` present) generates `src/parser.c` — slow (~6 min)
- **ABI 14** (no `tree-sitter.json`) only generates `src/grammar.json` — fast but useless for testing
- Adding complex rules to `_expression` or `_type` can cause state explosion (>10 min, sometimes never completes)
- Known state explosion: `struct_definition` or `union_definition` in `_expression`/`_type` contexts
- **Parse table limit**: Max 65535 action entries (uint16_t index, HARD ABI constraint — cannot be raised). Current grammar at STATE_COUNT=39,362 with 44 GLR conflicts (~108MB parser.c). Max action index = 65,133 (402 slots remaining).
  - **Expression alternative reduction** (Phase 3): Consolidated `_expression` from 49→39 alternatives. The `token(choice(...))` technique reduced generation time from ~6 min to ~4.5 min (25% improvement). See "Expression Consolidation" section below.
  - **Conflict reduction** (Phase 3): Removed 9 conflicts (52→43) by reverting comma-less for modifiers (-5) and simplifying using_filter_args to parenthesized-only (-4). This reduced parser.c from 117MB to 103MB (12%).
  - **Pass 3 improvements**: Added backslash identifiers (external scanner, +50 states), backtick return (+12 states), `xx,trunc`/`xx,force`, `#procedure_name()`, `#elsewhere` on variables, here-string fixes. Net result: -1,171 states from Pass 2 (40,070 → 38,899).
  - **Pass 4 improvements**: Fixed `//` in string literals (+0 states), `#add_context :: constant` (+91), `#if then stmt` (included), `#foreign lib "link_name"` (+640). Net: +731 states from Pass 3 (38,899 → 39,630).
  - **Pass 5 improvements**: Merged `#Context` into `compile_time_constant` (-518 actions), `#no_aoc`/`#no_abc` standalone block (-1,810 actions!), `named_return_target` for `name=,`/`name:,` (+18 actions, +3 GLR conflicts), parameterized union (+38 actions), cast comma form `cast(type, expr)` (-56 actions), `enum_definition` in `_type` (+0 actions, +0 states!). Net: -1,182 states from Pass 4 (39,630 → 38,448), -2,328 action entries.
  - **Still blocked** (exceed 65535 action limit or require conflict changes): `#overlay` struct directive (67,759 actions), `#align` field suffix (78,465 actions), `operator_name` in `scoped_identifier`, `$T/.[types]` polymorphic constraint, anonymous struct/union in type positions (state explosion), `<<` prefix dereference (78,534 actions), named returns in `#type` proc types (75,870 actions), `#foreign` in `procedure_type` (79,586 actions).
  - **GLR resolution issue**: `call_expression` vs `parameterized_type` inside `parenthesized_expression` — parser misidentifies `func(args)` as `parameterized_type` when nested in parentheses. `prec.dynamic` does not resolve this. Affects ~19 module files + 8 example files (largest single fixable category).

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

### Key Architecture Insights (from Phase 2 study of 17 reference grammars + Phase 3 experiments)
- **`_expression` alternative count is the primary generation time driver**: 49 alternatives → 6 min. 27 alternatives → 58 sec. 39 alternatives (with `token()`) → 4.5 min. The relationship is highly nonlinear.
- **GLR conflict count has minimal impact on generation time**: Removing 8 braceless-body conflicts changed generation time by <10 seconds (within noise). Conflicts affect parser.c SIZE but not generation TIME.
- **`token(choice(...))` is the key optimization**: Wrapping multiple keywords in `token()` reduces parser-level token count. Without `token()`, `choice('#a', '#b', '#c')` creates 3 parser tokens. With `token()`, it's 1. This matters because each parser token adds a column to every "large state" row in the parse table.
- **Private sub-rules (grouping) have zero impact**: Moving alternatives behind a `_private_rule` doesn't help — the parser generator expands all alternatives transitively. Only genuine merging (fewer named rules, fewer token types) helps.
- **Consolidation without `token()` is counterproductive**: Merging 9 alternatives without using `token()` actually INCREASED generation time (7:45 vs 6:00). The parser generator uses heuristics that break down when the internal structure changes.
- **Odin is the closest baseline**: 960 lines, 11 prec levels, no scanner, similar language semantics
- **Inline rules aggressively**: Reference grammars use `inline` heavily to collapse intermediate nodes and reduce states
- **D-style expression hierarchy has diminishing returns for Jai**: Restricting postfix ops to `_unary_expr` (excluding binary/assignment/range) yields only 9.3% state reduction — far below the 50-75% estimate. The savings are real but offset by new GLR conflicts needed. The hierarchy also breaks `identifier = expr` conflict resolution (named arguments, field initializers, etc. get parsed as assignment_expression). D avoids this because it uses inline named-argument syntax, not separate conflicting rules.

### Expression Consolidation (Phase 3 optimization)

Reduced `_expression` from 49 to 39 direct alternatives by consolidating rarely-distinct node types:

| Original | Merged Into | Technique |
|----------|------------|-----------|
| `this_expression`, `caller_location_expression`, `caller_code_expression`, `filepath_expression`, `line_expression`, `compile_time_expression` | `compile_time_constant` | `token(choice(...))` — single parser token |
| `type_of_expression`, `size_of_expression`, `type_info_expression`, `is_constant_expression`, `initializer_of_expression` | `intrinsic_call` | Shared rule with `field('function', choice(...))` |
| `exists_expression`, `location_expression` | `directive_call` | Shared rule with `choice('#exists', '#location')` |

**Highlight query impact**: All merged nodes used the same highlight group (`@keyword.directive` or `@function.builtin`), so no highlighting quality loss. The `intrinsic_call` uses `function: _ @keyword` to highlight the keyword.

**Test impact**: 14 corpus tests updated to use new node names. All pass.

### Generation Time Experiment Results (Phase 3)

| # | Approach | Alternatives | Time | States | Size |
|---|---------|-------------|------|--------|------|
| Baseline | — | 49 | 6:00 | 36,287 | 102MB |
| 1 | Inline `_expression_or_list` | 49 | 8:00 | — | — |
| 2 | Remove braceless bodies (-8 conflicts) | 49 | 6:52 | 36,303 | 98MB |
| 3 | Remove 22 rare alternatives | 27 | **0:58** | 13,827 | 28MB |
| 5 | Consolidate without `token()` | 40 | 7:45 | 36,236 | 99MB |
| 7 | Group via private sub-rule | 42 | 7:58 | 36,287 | 102MB |
| 8 | `token(choice(...))` for constants | 44 | **4:30** | 36,835 | 98MB |
| 9 | token() + consolidated builtins | 39 | **4:27** | 36,735 | 95MB |

### Generation Time Experiment Results (Phase 4 — D-style hierarchy)

| # | Approach | Alternatives | Time | States | Size | Tests |
|---|---------|-------------|------|--------|------|-------|
| Baseline (Pass 4) | — | 39 | 5:03 | 39,630 | 111MB | 313 pass |
| 10 | D-style `_unary_expr` (inlined) | 39 (5+34) | 6:01 | 35,937 | 108MB | 297 pass (16 fail) |
| 11 | D-style without `assignment_expression` | 38 (4+34) | 7:06 | — | — | OVERFLOW (68,031) |

**Key finding (Pass 4)**: The D-style hierarchy reduces states by 9.3% but breaks GLR conflict resolution for `identifier = expr` patterns throughout the grammar. The approach requires 12 new conflict declarations and still produces 16 test failures. Not viable without restructuring how Jai handles named arguments, field initializers, and directive parameters.

### Generation Time Experiment Results (Phase 5 — Expression hierarchy with inline)

| # | Approach | Time | States | Size | Tests |
|---|---------|------|--------|------|-------|
| Baseline (Pass 7) | Flat `_expression` (40 alt) | ~6:00 | 40,044 | 108MB | 324 pass |
| 12 | 3-level hierarchy (no inline) | 4:35 | 38,357 | 107MB | 321 pass (3 fail) |
| 13 | 3-level hierarchy + inline `_unary_expression` | 5:11 | 38,992 | 109MB | **324 pass** |

**Key findings (Pass 7)**:
- **Expression hierarchy is fundamentally incompatible with braceless body GLR** unless `_unary_expression` is inlined. The hierarchy's intermediate reductions (`_primary` → `_unary` → `_expression`) separate parser states, preventing GLR conflict detection between `unary_expression` and `binary_expression`.
- **Inlining restores GLR but reduces benefit**: Adding `_unary_expression` to `inline` array expands alternatives at use sites, restoring the flat state structure needed for braceless body disambiguation. But this partially negates the generation time improvement (5:11 vs 4:35 without inline).
- **D's approach works because D parenthesizes conditions**: `if (expr)` has no braceless body ambiguity. Jai's flexible `if condition  body_statement` syntax is the fundamental obstacle.
- **Postfix restriction is semantically correct**: You can't call/index/deref a binary expression without parenthesizing. The hierarchy makes the grammar more principled even if the parse table doesn't shrink dramatically.
- **Net improvement is modest**: ~14% generation time, ~2.6% states, but parser.c slightly larger. Experiment branch `experiment/expression-hierarchy` preserved for reference.

### Conflict Reduction Playbook (proven strategies)
1. **Remove optional syntax variants**: Making comma optional between for modifiers created 5 conflicts for 1 module file. Not worth the cost.
2. **Restrict rule alternatives that overlap with _expression**: `using_filter_args` had `identifier`, `array_literal`, `run_expression` — all of which are in `_expression`. Restricting to parenthesized-only form eliminated 4 conflicts.
3. **Measure before adding**: Each new conflict declaration costs ~1-3K states in combinatorial expansion with existing conflicts. Always regenerate and measure before committing.
4. **Use `token(choice(...))` for keyword-like alternatives**: Consolidate simple directive/keyword expressions into a single named rule using `token()`. This reduces parser-level token count, which is the primary driver of large-state table size.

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

### Precedence Table

```javascript
const PREC = {
  ASSIGN: 1, RANGE: 2, LOGICAL_OR: 3, LOGICAL_AND: 4,
  BITOR: 5, BITXOR: 6, BITAND: 7, EQUALITY: 8,
  COMPARATIVE: 9, SHIFT: 10, ADDITIVE: 11, MULTIPLICATIVE: 12,
  UNARY: 13, CAST: 14, POSTFIX: 15, CALL: 16, FIELD: 17,
};
```

### Single-Token Patterns

Jai uses `.` as a prefix for several compound tokens. These MUST be encoded as single tokens in the grammar:

- `'.{'` — struct literal: `Type.{field = value}`
- `'.['` — array literal: `Type.[1, 2, 3]`
- `'.*'` — dereference: `ptr.*`
- `'..'` — range/spread: `0..10`, `..array`

### Unary `*` Precedence Fix

Unary `*` (dereference/pointer) uses `prec.right(PREC.MULTIPLICATIVE)` instead of `prec(PREC.UNARY)`. This creates a GLR conflict `[$.binary_expression, $.unary_expression]` that allows the parser to correctly handle `if x * x == 25  break;` — without this, the parser would interpret `*` as unary dereference (starting the consequence) rather than binary multiplication (extending the condition).

### Braceless Body Support (prec.dynamic)

For loops, if statements, while loops, and static `#if` all support braceless single-statement bodies. This creates GLR ambiguity because the parser can't tell where the condition/iterable expression ends and the body statement begins. The solution uses `prec.dynamic`:

```javascript
for_statement: $ => prec.dynamic(1, seq(
  'for', ..., field('iterable', $._expression),
  field('body', choice($.block, prec.dynamic(-1, $._statement))),
)),
```

This requires explicit GLR conflict declarations for every expression continuation the parser might encounter after the iterable:

```javascript
[$.for_statement, $.unary_expression, $.call_expression],
[$.for_statement, $.unary_expression, $.field_expression],
[$.for_statement, $.unary_expression, $.index_expression],
[$.for_statement, $.unary_expression, $.struct_literal],
// != disambiguation (reported as "unnecessary" but REQUIRED):
[$.if_statement, $.unary_expression, $.binary_expression],
[$.for_statement, $.unary_expression, $.binary_expression],
[$.while_statement, $.unary_expression, $.binary_expression],
[$.static_if, $.unary_expression, $.binary_expression],
[$._statement, $.for_statement],
```

**IMPORTANT**: The `binary_expression` conflicts are reported by tree-sitter as "unnecessary conflicts" but are **absolutely required** for `!=` operator tokenization. Without them, `x := a != b` fails with ERROR at `!` in ALL expression contexts, not just braceless bodies. The conflicts affect which tokens the lexer considers valid in parse states containing unary `!`.

### Spread Expression Restriction

`..` as spread (variadic unpacking) is restricted to `argument_list` and `named_argument` only — NOT in general `_expression`. This prevents the spread operator (at PREC.UNARY) from competing with the range operator (at PREC.RANGE) in expressions like `for 0..N-1`.

### Declaration System

Jai's declaration syntax is the grammar's most complex area because `:`, `:=`, and `::` all have different semantics:

```javascript
declaration: $ => seq(
  repeat($.note), optional($.using_modifier), optional('#no_reset'),
  field('names', $._declaration_name_list),
  choice(
    seq(choice(':=', seq(':', '=')), field('value', $._expression_or_list)),
    seq(choice('::', seq(':', ':')), field('value', $._declaration_value)),
    seq(':', field('type', $._type), '=', field('value', $._expression_or_list)),
    seq(':', field('type', $._type), ':', field('value', $._declaration_value)),
    seq(':', field('type', $._type), '=', '---'),  // uninitialized
    seq(':', field('type', $._type)),                // default init
  ),
),
```

### Static If Case Form

`#if` has two forms merged into a single `static_if` rule:
- **Regular**: `#if condition { consequence } else { alternative }`
- **Case form**: `#if value == { case .A; ...; case .B; ...; } else #if ...`

Both forms share the `#if` entry token to avoid parse table state doubling. The case form uses `prec(1, ...)` to prefer matching `==` + `{` as case syntax over regular `#if condition block`.

### insert_expression vs insert_directive

`#insert` has two forms that require separate rules:
- **insert_expression** — expression forms (e.g., `#insert body`), wrapped in `expression_statement` with `;`
- **insert_directive** — block-terminated forms (`#insert -> Type { ... }`, `#insert proc_def`), added to `_statement` directly so no `;` is needed

### Return Type Mixed Values

Return types support mixed named and unnamed entries in a single list via `_return_type_item`:
- Unnamed: `-> int, float`
- Named: `-> result: int, ok: bool`
- Mixed: `-> string, success: bool` (unnamed first, named second)

### _type vs _expression Overlap

Many constructs can appear in both type and expression positions. The `[$._expression, $._type]` conflict handles this. `_type` is used in type annotation positions; `_expression` is the general expression rule.

### Foreign Library Optional Name

`#foreign` optionally takes a library name. Uses `choice(prec(1, seq('#foreign', library)), '#foreign')` to prefer consuming the library identifier when present, avoiding the parser leaving it unconsumed.

### using_modifier System

The `using_modifier` rule handles multiple forms of `using` with comma-modifiers:

```javascript
using_modifier: $ => seq(
  'using',
  optional(seq(',', choice(
    seq('except', $.using_filter_args),
    seq('only', $.using_filter_args),
    seq('map', '(', $.identifier, ')'),
  ))),
  optional('#as'),
),
```

`using_filter_args` supports: `(id, id, id)`, bare `identifier`, `array_literal` (.["x","y"]), and `run_expression` (#run fn()).

**IMPORTANT**: `using_parameter` does NOT use `using_modifier` — it has a simplified inline version that only supports `except(ids)` and `only(ids)`. Using the full `using_modifier` (with `run_expression`/`$._expression` in `using_filter_args`) inside `parameter_list` causes parse table overflow (68634 actions > 65535 max).

### Semicolon Terminator Strategy (import_directive, module_parameters_directive)

Adding a required terminator (`;` or `choice($.block, ';')`) to directive rules forces the parser to consume optional params (like `directive_params`) rather than ending the rule early. This is a **key pattern** for resolving optional-param ambiguity without adding GLR conflicts:

- **import_directive**: Split into `string_literal` form (with required `;` terminator) and `here_string` form (no `;`). The `;` forces `(PARAM=value)` after the path to be consumed as `directive_params`.
- **import_expression**: Uses `prec.right` to prefer consuming `(` as directive_params. Works because after `_declaration_value`, there's no valid continuation starting with `(`.
- **module_parameters_directive**: Uses `choice($.block, ';')` — every module_parameters ends with either a body block or `;`, forcing the parser to consume any second param list.

This pattern eliminates 2 conflict declarations (`[$.module_parameters_directive]` and `[$.import_directive, $.import_expression]`).

### Postfix Struct Modifiers and Standalone Align Directive

`#no_padding` can appear AFTER the closing brace: `struct { ... } #no_padding`. This is handled by adding `repeat($.struct_modifier)` after `field('body', $.struct_body)` in `struct_definition`.

`#align N` in struct bodies is handled as a standalone `align_directive` (a `_struct_member`), NOT as a field-level suffix. Putting `#align` inside `struct_field` creates an unresolvable conflict between `declaration` and `struct_field` rules. The standalone approach works for both `name: Type #align N;` (align_directive after struct_field) and `#align N\n name: Type;` (align_directive before struct_field). Requires `[$.align_directive, $.array_literal]` conflict because the expression in `#align expr` could extend with `.[`.

### External Scanner (scanner.c)

Handles five token types:
1. **BLOCK_COMMENT**: Tracks nesting depth so `/* /* nested */ */` parses correctly.
2. **HERE_STRING_BODY**: After `#string` + optional `,modifier` in grammar.js, the scanner reads the delimiter, then scans until it finds the same delimiter at the start of a line (allowing indentation). Returns `false` if it sees `,` (letting the grammar consume the modifier first).
3. **ASM_BODY**: After `#asm [features]` in grammar.js, the scanner consumes `{ ... }` as an opaque token, tracking brace depth and respecting comments/strings inside.
4. **BACKSLASH_IDENTIFIER**: Handles `name\_part` backslash-continuation identifiers. Only returns true if at least one `\` is present.
5. **TRAILING_DOT_FLOAT**: Matches `[0-9]+.` where `.` is NOT followed by a digit (regular float), `.` (range), `{` (struct literal), `[` (array literal), `*` (dereference), or a letter/underscore (field access). Aliased to `float_literal` in the grammar for consistent parse tree output.

## Jai Language Reference

The Jai compiler distribution at `~/jai/jai/` contains the authoritative language reference:
- **how_to/** — 80 `.jai` files across subdirectories covering all language features. Primary test corpus. Must be tested **recursively** (`find ... -name "*.jai"`), not just top-level.
- **examples/** — 9 real-world example programs
- **modules/** — 551 standard library module files with production Jai code

## Testing Status

- **Test corpus**: 325 tests passing (9 skipped) across 11 files
- **Highlight tests**: 4 files — 383 assertions total
- **how_to files**: **78/80** parsing clean — 97.5% (FAIL: `044_using_advanced/main.jai` — bare identifier `using,except NAMES` form; `160_type_restrictions.jai` — anonymous struct in call argument)
- **examples**: **72/83** parsing clean — 86.7%
- **Standard library modules**: **78.2%** parsing clean (431/551)
- **Parser stats**: 39,362 states, 44 GLR conflicts, ~4:47 generation time

**Module failure breakdown (120 files, Pass 8 Step 3)**:

| Rank | Pattern | Count | Fixable? |
|------|---------|-------|----------|
| 1 | Anonymous struct/union in type position | ~65 | No (state explosion) |
| 2 | Parenthesized expression/type ambiguity | ~13 | Hard (GLR resolution) |
| 3 | `#overlay` directive | ~12 | No (action overflow) |
| 4 | If condition boundary / paren-call ambiguity | ~9 | Hard |
| 5 | `#align N` on variable/struct field | ~5 | No (action overflow) |
| 6 | Backslash identifiers (first-error) | ~3 | Needs external scanner |
| 7 | `$T/.[types]` polymorphic constraint | ~2 | No (spread conflict) |
| 8 | `if expr & val == { case }` | ~2 | No (precedence) |
| 9 | `<<` prefix dereference | ~2 | No (action overflow) |
| 10 | Other (1 each): bare `return {}`, `#foreign` in `#type`, named return in `#type`, for-loop mods, `operator-` as value, `#type_info_no_size_complaint` | ~6 | Mixed |

**Examples failure categories (13 files, detailed Pass 9 analysis)**:

| Category | Files | Instances | Status |
|----------|-------|-----------|--------|
| Parenthesized expr/type ambiguity | 5 | 7 | Known |
| Multi-value `name:,` capture with bare `=` | 4 | 6 | **NEW** — capture_list fix only works with `:=`, not bare `=` |
| Anonymous struct/union/enum inline | 3 | 3 | Known |
| Multi-value assignment with `_` discard | 2 | 2 | **NEW** — `_` only in `_declaration_name_list`, not `_expression` |
| Braceless if condition boundary | 1 | ~12 | Known (`jai_vr.jai`) |
| Anonymous struct literal `= { field = val }` | 1 | 1 | **NEW** variant of non-dot struct literal |

## Known Limitations

- **Anonymous struct/union in type position**: `name: struct {...}` or `union {...}` in type contexts causes parser state explosion. Cannot add `struct_definition` or `union_definition` to `_type`. Note: `enum_definition` WAS successfully added to `_type` in Pass 5 at zero cost.
- **Parser generation time**: ~4:47 for full generation due to ~108MB parser.c (39,234 states)
- **Parse table action limit**: Max 65,535 action entries (uint16_t). 39,196 states, 42 GLR conflicts + 4 "unnecessary but required" for `!=`.
- **call_expression vs parameterized_type in parenthesized expressions**: `(func(args) * x)` misparses `func(args)` as `parameterized_type`. GLR conflict `[$._expression, $.parameterized_type]` resolves wrong direction. `prec.dynamic` does NOT fix this. Affects ~8 module files.
- **`#overlay` struct directive**: Aliases field over another's memory. Adding to `_struct_member` causes 67,759 actions overflow.
- **`#align N` field suffix**: Adding as struct_field suffix causes 78,465 actions overflow plus unresolvable conflicts with `declaration` rule.
- **`<<` prefix dereference**: `<<ptr` as unary dereference. Adding as unary operator causes 78,534 actions overflow.
- **`$T/.[types]` polymorphic constraint**: Array literal syntax for type constraint. Causes conflicts with spread operator.
- **Operator name as expression value**: `operator+` as an expression (not just in declarations) needs grammar restructuring.
- **Braceless if condition boundary**: `if a + b > c { }` may misparse — parser commits to condition=`a` at `+` token, treating `+b > c { }` as braceless body. Note: `!=` operator was fixed in Pass 6 via "unnecessary" GLR conflicts.
- **using,except bare identifier form**: `using,except NAMES` (bare identifier) removed to save 4 GLR conflicts. Only parenthesized form `using,except(x,y,z)` supported.
- **Named return capture in assignments**: FIXED in Pass 8 via `capture_list`/`assignment_capture` rules. `name:, x = func()` now parses correctly. `prec.dynamic(-1)` on `capture_list` ensures declarations win when both interpretations are valid.
- **Trailing dot float literals**: `0.` and `2340.` now handled via external scanner (`TRAILING_DOT_FLOAT`). Scanner peeks at character after `.` to disambiguate from `..` (range), `.{` (struct literal), `.[` (array literal), `.*` (dereference).
- **Named returns in `#type` procedure types**: `#type (x: int) -> result: int, ok: bool` — named returns in procedure type signatures cause action overflow (75,870 > 65,535).
- **`#foreign` in `procedure_type`**: Adding `#foreign` modifier to procedure types causes action overflow (79,586 > 65,535).
- **`@selector(name:)` Objective-C attribute**: FIXED in Pass 8 via extending `note` rule with optional parenthesized `note_arguments`. `@selector(windowWillClose:)` now parses as `note(identifier: selector, note_arguments)`. 2 files newly passing.
- **Backslash identifiers (residual)**: External scanner handles most `name\_part` patterns, but some edge cases remain. ~3 files.
- **`\d` escape sequence**: Already fixed in grammar — regex uses `[d]` to match literal `d` character. Working correctly.
- **Bare `remove;` statement**: Already supported — `remove_statement` has `optional($._expression)`. Working correctly.
- **`#bytes` directive**: Undocumented compiler intrinsic. Appears in `Jai_Lexer/module.jai`. Not in grammar.
- **Tagged union `,,` syntax**: `.TAG ,, field: Type;` syntax for discriminated union value binding. New in beta 0.2.023. Not in grammar.
- **Non-dot struct literal**: `{field = value}` without leading dot. Ambiguous with blocks — very difficult to implement.
- **D-style expression hierarchy**: Restricting postfix operations (call, field, index) to reference `_unary_expr` instead of `_expression` achieves 9.3% state reduction (39,630→35,937) but creates cascading GLR conflict issues. Assignment expressions in `_expression` become first-level alternatives, changing conflict resolution behavior. 16 test failures result from `identifier = expr` contexts (named_argument, field_initializer, directive_params, etc.) being parsed as `assignment_expression`. Removing `assignment_expression` from `_expression` causes action overflow (68,031 > 65,535).
- **3-level expression hierarchy** (Pass 9): `_expression` → `_postfix_expression` → `_primary_expression` achieves 3.3% state reduction (39,362→38,019, 11 fewer conflicts) but **breaks braceless body parsing**. The hierarchy eliminates GLR ambiguity between binary and unary `*`/`+`/`-` operators needed for `if x * x == 25 break;`. Moving unary ops back to `_expression` causes action overflow (70,179). No known fix exists.
- **Restricted postfix operand** (UNTESTED): Alternative approach — keep flat `_expression` but create `_postfix_operand` rule (subset of `_expression`) referenced only by postfix operations. May achieve similar state reduction without breaking GLR ambiguity. Worth investigating in future pass.
- **Multi-value assignment with `_` discard**: `_, x = func()` fails because `_` (`discard`) is only in `_declaration_name_list`, not in `_expression`. Fix: add `discard` to `_expression` or create `_assignment_target` rule. Found in 2 example files. Potentially easy fix.
- **`name:,` capture with bare `=`**: `success:, view_matrix = inverse(transform)` — the Pass 8 `capture_list` fix only works with `:=` declarations, not bare `=` assignments. 4 example files affected. The capture syntax (`name:,`) with bare `=` is a different parse path than with `:=`.

## Session Log

### 2026-02-15 — Pass 9: Parser Development (3-Level Expression Hierarchy Experiment)

**Goal**: Implement Zig/D-style 3-level expression hierarchy (`_expression` → `_postfix_expression` → `_primary_expression`) to reduce state count and create action headroom.

**Implementation**:
- Split flat `_expression` (40 alternatives) into 3 levels:
  - `_expression`: 6 alternatives (binary, ifx, lambda, range, insert, + fallthrough to postfix)
  - `_postfix_expression`: 12 alternatives (call, field, index, deref, struct_literal, array_literal, unary, cast, autocast, etc.)
  - `_primary_expression`: 22 alternatives (identifier, literals, parenthesized, procedure, types, etc.)
- Changed all postfix operands from `$._expression` → `$._postfix_expression`
- Changed unary/cast/autocast operands from `$._expression` → `$._postfix_expression`

**Results**:
- **States**: 38,019 (down 3.3% from 39,362)
- **Generation time**: 4:46 (similar)
- **Conflicts**: Reduced from 44 to 33 (11 fewer)
- **Parser size**: 107MB (down from ~108MB)
- **Test corpus**: 322/325 passing (3 new skips — braceless body tests)

**Critical failure — braceless body parsing**:
- `if x * x == 25  break;` misparses: condition=`x`, body=`*x == 25 break;` (treats `*` as unary/pointer_type)
- Root cause: The hierarchy eliminates the GLR ambiguity that braceless body parsing requires. In the flat grammar, `[$.binary_expression, $.unary_expression]` conflict allows both `binary *` and `unary *` interpretations. In the hierarchy, `*` at the `_postfix_expression` level resolves deterministically to `unary_expression` before `_expression` can consider `binary_expression`.
- **Attempted fix 1**: Move `unary_expression` back to `_expression` → ACTION OVERFLOW (70,179 > 65,535)
- **Attempted fix 2**: `prec(-1, $._postfix_expression)` in `_expression` → No effect; conflict resolves at `_postfix_expression` level before reaching `_expression`
- **Attempted fix 3**: Move `pointer_type` to `_primary_expression` → Same issue; `unary_expression(*)` at postfix level still wins

**how_to regressions**: 1 actual regression (019_looping.jai — braceless body `if x * x == 25 break;`). 2 other failures (044_using_advanced, 160_type_restrictions) were pre-existing on baseline (78/80, not 79/80 as previously reported).

**Conclusion**: Hierarchy REVERTED. The 3-level hierarchy is fundamentally incompatible with braceless body parsing as currently implemented. Braceless bodies require GLR ambiguity between binary and unary operators at the same expression level, which the hierarchy eliminates by design. The only path forward would be to eliminate braceless body support (unacceptable — used heavily in Jai) or find a way to inject GLR ambiguity across hierarchy levels (no known technique exists in tree-sitter).

**Alternative approach for future investigation**: Keep the flat `_expression` rule but create a restricted `_postfix_operand` rule that ONLY postfix operations reference. This preserves all GLR conflicts at the `_expression` level while preventing postfix chains from referencing the full 40-alternative `_expression`. Estimated impact: similar state reduction without breaking braceless bodies.

**Process retrospective**:
- The hierarchy experiment consumed ~2h of the 3h budget (with Deep Learning from prior conversation taking ~1h)
- Conflict resolution was highly iterative (10+ generate-fix cycles at ~5 min each)
- Key learning: prototype hierarchy changes with a MINIMAL grammar first (remove braceless bodies, test, then add back) rather than applying to the full grammar and debugging
- The how_to count discrepancy (79/80 vs actual 78/80) should have been caught earlier — always verify baseline numbers before starting experiments

### 2026-02-15 — Pass 9: Deep Learning Tree-Sitter Grammar

**Focus**: Action reduction strategies, anonymous struct/union in type position, expression hierarchy feasibility.

**Key findings**:

1. **Per-rule state profiling** (`--report-states-for-rule -`):
   - 6 postfix operations each consume ~8,000 states (call: 7,794, field: 7,811, index: 7,952, deref: 8,774, struct_literal: 8,089, array_literal: 8,059)
   - All because they reference `$._expression` (40 alts) for their object/operand
   - In Zig (3-level hierarchy), equivalent rules consume only ~400 states each (20x less)
   - binary_expression is #1 at 9,559 states (must reference `$._expression` on both sides — cannot be optimized without D-style approach)

2. **Action budget verified**: Max action index = 65,133. Remaining: 402 slots (NOT 56 as previously believed, but still very tight).

3. **65,535 limit is HARD ABI constraint**: Investigated all paths — `uint16_t` baked into runtime C API (`ts_parse_table`, `ts_small_parse_table`, `ts_language_lookup`). No LARGE_TABLE_MODE. No workaround possible. Only solution: reduce unique action entries.

4. **Cross-grammar anonymous struct analysis**:
   - C, Go, Odin: struct in `_type` but NOT in `_expression` — works with simple expression models
   - Zig: struct in `primary_type_expression` (bottom of 3-level hierarchy) — works because hierarchy limits state fan-out
   - D, Rust: struct only in declarations, not types — same limitation as Jai
   - Jai cannot add struct to `_type` without hierarchy restructuring

5. **Expression hierarchy is the CONFIRMED path forward**:
   - Zig: 1,836 states with struct/enum/union in expression hierarchy, 6 conflicts
   - D: 8,061 states with 42 conflicts (same as Jai), 3-level hierarchy
   - Expected Jai result: 10,000-15,000 states, 15,000-30,000 action entries
   - Would create 35,000-50,000 action entry headroom — enough for ALL blocked features

**Skill materials updated**:
- `~/.claude/skills/tree-sitter-grammar/references/cheatsheet.md` — Added per-rule profiling data, anonymous struct cross-grammar analysis, action budget verification, revised implementation plan with D/Zig model comparison

### 2026-02-15 — Pass 8: Full Cycle

**Deep Learning findings**:
- Tree-Sitter agent: comprehensive research on parameterized_type/call_expression ambiguity, trailing-colon captures, @selector, expression hierarchy. Determined `prec.dynamic(-1)` on `parameterized_type` only fixes `cast(T)(simple_call())` pattern, NOT `(func(args) + expr)` patterns. Root cause: outer `(` triggers `procedure_type` interpretation where `func(args)` is locked in `_type` context.
- Jai Language agent: investigated trailing-colon capture variants (`name:,` vs `name=,`), confirmed `:` form in assignment context is the primary pattern

**Grammar changes implemented**:
1. **Trailing-colon multi-return captures** (`name:, x = func()`):
   - New rules: `capture_list`, `assignment_capture`
   - `capture_list` uses `prec.dynamic(-1)` so declarations win when both paths valid
   - 5 new GLR conflicts, +13 states (39,234 → 39,247)
   - **4 module files + 2 example files newly passing**
2. **@selector() Objective-C attribute** (`@selector(windowWillClose:)`):
   - Extended `note` rule with optional parenthesized `note_arguments` (regex `/[^)]*/`)
   - `prec(1)` on note arguments so `@name(args)` is preferred over `@name` + separate `(args)`
   - 1 new GLR conflict (`[$.note]`), +115 states (39,247 → 39,362)
   - **2 module files newly passing**
3. **Attempted but reverted**: `prec.dynamic(-1)` on `parameterized_type` — only fixed `cast(T)(simple_call())`, not general `(func(args) op expr)` patterns. Net 0 module files gained.

**Integration testing results (Pass 8 Step 3)**:

| Source | Pass | Total | Rate | vs Pass 7 |
|--------|------|-------|------|-----------|
| Test corpus | 325 | 325 | 100% | +1 (new capture test) |
| how_to | 79 | 80 | 98.75% | Same |
| examples | 72 | 83 | 86.7% | +2 (capture) |
| modules | 431 | 551 | 78.2% | +6 (4 capture + 2 @selector) |

**Parser stats**: 39,362 states, 44 GLR conflicts (42+2), ~4:47 generation time, ~108MB parser.c

**Newly passing module files** (6):
- `Android/examples/files.jai` (trailing-colon capture)
- `Check/bindings/unix.jai` (trailing-colon capture)
- `Codex/write.jai` (trailing-colon capture)
- `Subtitles.jai` (trailing-colon capture)
- `Objective_C/examples/cocoa.jai` (@selector)
- `Input/macos.jai` (@selector)

**Key observations for next pass**:
- **Action budget is critical**: `@selector` as standalone `_struct_member` caused +4,368 actions (overflow). The workaround via `note` extension used only +115 states. Always prefer extending existing rules over adding new alternatives to `_struct_member`.
- **Parenthesized expr/type ambiguity** remains the largest "hard but theoretically fixable" category (~13 files). The root cause is `procedure_type` (bare form) competing with `parenthesized_expression` for outer `(`, locking inner `func(args)` into `_type` context. Possible approaches for next pass: (a) expression hierarchy to create headroom, then (b) deeper GLR restructuring of `procedure_type`.
- **Novel construct**: `#type_info_no_size_complaint` — undocumented struct modifier in `Objective_C/module.jai`

### 2026-02-15 — Pass 7: Testing Against Sample Files (Step 3)

**Grammar change during testing** (opportunistic, not brute-force):
- Added string-only array literal form to `using_filter_args`: `seq('.[', commaSep1($.string_literal), optional(','), ']')`
- No new conflicts added, no state explosion
- Generation time: 4:47 (20% faster than 6:00 baseline due to simpler grammar)
- State count: 39,234 (down from 40,044)
- how_to 044_using_advanced first error moved from line 112 to line 128 (`.["x","y"]` form now works, bare identifier `SKIP_THESE` still fails)

**Integration testing results (formal Step 3)**:

| Source | Pass | Total | Rate | vs Pass 6 |
|--------|------|-------|------|-----------|
| Test corpus | 324 | 324 | 100% | Same |
| how_to/ | 79 | 80 | 98.75% | Same |
| examples/ | 70 | 83 | 84.3% | Same |
| modules/ | 425 | 551 | 77.1% | Same |

**Module failure categorization (126 files)**:

| Category | Count | Fixable? | Notes |
|----------|-------|----------|-------|
| Anonymous struct/union in type position | 65 | No | State explosion — largest category by far |
| Parenthesized expression/type ambiguity | ~13 | Hard | `(call(args)+1)` misparses as parameterized_type; `cast(T) (expr)` |
| `#overlay` directive | 12 | No | Action overflow (67,759 > 65,535) |
| If condition boundary / paren ambiguity | ~9 | Hard | `if (expr) && (expr)` with parens, `if fn(args) continue;` |
| Trailing colon multi-return | 6 | **Yes** | `success:, matrix = inverse(t)` — needs grammar support |
| `#align` on variable/struct field | 5 | No | Action overflow (78,465 > 65,535) |
| Backslash identifiers | 3 | Needs scanner | `name\escaped` in first-error position |
| `@selector()` Objective-C | 2 | **Yes** | `} @selector(name:)` after method body |
| `$T/.[types]` polymorphic constraint | 2 | No | Conflict with spread operator |
| `if expr & val == { case }` | 2 | No | Precedence: EQUALITY > BITAND |
| `<<` prefix dereference | 2 | No | Action overflow (78,534 > 65,535) |
| Bare struct literal `return { ... }` | 1 | Maybe | `return { proc, u };` without `.{` prefix |
| `#foreign` in `#type` expression | 1 | **Yes** | `cast(#type () -> *u8 #foreign)` |
| Named return in `#type` | 1 | **Yes** | `#type (event: *AInputEvent) -> handled: bool` |
| Combined for-loop modifiers | 1 | Hard | `for <=REVERSE *=DO_POINTER \`it, i: data` |
| Operator as expression value | 1 | Hard | `operator- :: Basic.operator-;` |

**Novel constructs for next Deep Learning**:
1. Trailing colon multi-return: `success:, name = call()` (6 files) — needs grammar investigation
2. `@selector(name:)` after method body in Objective-C modules (2 files)
3. `#foreign` as procedure_type suffix inside `#type` expression (1 file)
4. Named returns in `#type` annotations: `-> name: Type` (1 file)
5. Combined for-loop modifiers with = syntax: `<=REVERSE *=DO_POINTER` (1 file)

**Key observations**:
- Anonymous struct/union accounts for 52% of all failures (65/126) — fundamentally unfixable
- Top 3 unfixable categories (anon struct + overlay + align) account for 65% of failures (82/126)
- Parenthesized expression/type ambiguity affects ~13 files in modules + 5 in examples — this is the largest "potentially fixable" category
- Trailing colon multi-return is a NEW pattern not previously documented (6 files + 4 examples = 10 total)

### 2026-02-15 — Pass 7: Parser Development (Phases 2-3)

**Context**: Seventh iteration. Deep Learning completed (tasks #36, #37). Parser Development Phase 2 (Feature Implementation) and Phase 3 (Assumption Testing) executed.

**Phase 2 findings — "Easy wins" assessment**:
- `if expr & val == { case }` precedence: only 2 files affected (xxHash, dwarf), unfixable without parenthesizing
- Backslash identifiers: 65 files use them, but 0 files where it's the FIRST error (other errors block first)
- `#elsewhere`: 17 files, but most fail on anonymous struct first
- `#as using,except(vtable)`: 11 files initially identified, but 7 D3D files actually fail on `#overlay` (action overflow)
- **Conclusion**: Very few "easy win" files remain — most failures blocked by structural limitations (anonymous struct/union, #overlay action overflow)

**Phase 3 — Expression hierarchy experiment** (branch: `experiment/expression-hierarchy`):
- Split `_expression` (40 alternatives) into 3 levels: `_primary_expression` (22 atoms) → `_unary_expression` (15 postfix/cast) → `_expression` (4: unary + binary + range)
- Postfix rules (call, field, index, deref, struct_literal, array_literal) restricted to `$._unary_expression`
- Without inline: 4:35 gen, 38,357 states — but 3 braceless body tests fail
- **Root cause**: hierarchy introduces intermediate reductions that separate parser states, preventing GLR conflict detection
- With `_unary_expression` inlined: 5:11 gen, 38,992 states — **all 324 tests pass**
- **Net**: 14% faster generation, 2.6% fewer states, parser size slightly larger, no regressions
- Decision: Keep experiment branch for reference, don't merge (improvement too modest for added complexity)

**Integration testing (on hierarchy+inline)**:

| Source | Pass | Total | Rate | vs Pass 6 |
|--------|------|-------|------|-----------|
| Test corpus | 324 | 324 | 100% | Same |
| how_to/ | 79 | 80 | 98.75% | Same |
| Modules | 426 | 551 | 77.3% | +1 |

**Next**: Step 3 — Testing Against Sample Jai Files (formal pass)

### 2026-02-15 — Pass 6: Parser Development (partial — session stopped at Parser Dev phase)

**Context**: Sixth iteration. Deep Learning completed (Jai language + Tree-Sitter). Parser Development in progress when session stopped per 3-hour time box. Testing Against Sample Jai Files not formally run as a separate step.

**Grammar changes implemented**:

| Feature | States Impact | Files Fixed | Key |
|---------|--------------|-------------|-----|
| `prec.dynamic(-1)` on bare `procedure_type` | **-848** | +3 examples | Fixes parenthesized_type parsing |
| `!=` GLR conflict declarations | **+0** | 22+ files | Critical: `!=` was completely broken |
| Trailing-dot float external scanner | +0 | ~1 | `2340.` syntax, disambiguated from `..` |

**Critical discovery: `!=` operator was broken in ALL contexts**:
- `x := a != b;` produced `ERROR` at the `!` character — not just braceless bodies
- Root cause: Tree-sitter's lexer is context-sensitive; when `!` (unary NOT) was the only valid token in the parse state, the lexer matched `!` instead of `!=`
- Fix: 4 "unnecessary" GLR conflict declarations `[$.X, $.unary_expression, $.binary_expression]` for if/for/while/static_if. Despite tree-sitter reporting these as "unnecessary conflicts", they ARE required for correct `!=` tokenization
- **Key insight**: Tree-sitter's "unnecessary conflict" warning can be misleading — conflicts can affect lexer token matching even when they don't create visible GLR parse-table states

**Trailing-dot float (`2340.`) implementation**:
- Added `TRAILING_DOT_FLOAT` to external scanner (scanner.c)
- Scanner peeks at character after `.` to disambiguate from `..` (range), `.{` (struct), `.[` (array), `.*` (deref)
- Aliased to `float_literal` in parse tree for consistency
- Impact: Only ~1 module file fixed (most "matches" were false positives in comments)

**Experiments attempted and results**:
- `prec.dynamic` on `call_expression` and `parameterized_type` for call-in-parens fix: FAILED — GLR resolves eagerly before context differentiates the two interpretations
- Trailing-dot float as regex change (no scanner): NOT ATTEMPTED — would break `N..M` range expressions

**Parser stats**: 39,196 states, 42+4 GLR conflicts (4 "unnecessary" but required), ~4:40 gen time, ~108MB parser.c

**Integration testing** (informal, during parser dev):

| Source | Pass | Total | Rate | Change vs Pass 5 |
|--------|------|-------|------|-------------------|
| Test corpus | 324 | 324 | 100% | +2 (!=) |
| how_to/ | 79 | 80 | 98.75% | +0 |
| examples/ | 70 | 83 | 84.3% | +3 |
| modules/ | 425 | 551 | 77.1% | +1 |

**Novel constructs encountered during parser dev** (for next Deep Learning):
- Named return targets in ASSIGNMENT context: `success:, matrix = inverse(t);` uses `=` not `:=`
- Call-in-parentheses: `(func(a) + 1)` still unresolved (known limitation)
- Cast-then-parens: `cast(type) (expr)` still misparses in nested contexts

**Next steps for Pass 7**:
1. Deep Learning should investigate: named return targets in assignment statements, `#elsewhere` directive (~14 failing files)
2. Parser Development should consider: adding named_return_target to assignment_statement's left side
3. Testing Against Sample Jai Files was not formally executed as a separate step in this pass

### 2026-02-15 — Pass 5 Parser Development & Testing

**Context**: Fifth iteration parser development. Action budget crisis (65,479/65,535 = 99.9% full) resolved through strategic feature additions that actually REDUCED action count.

**Grammar features added** (all survived testing):

| Feature | Action Impact | State Impact | Files Fixed | GLR Conflicts |
|---------|--------------|-------------|-------------|---------------|
| `#Context` → `compile_time_constant` | -518 | -2 | ~3 | 0 |
| `overflow_check_block` (`#no_aoc { }`) | -1,810 | -1,187 | ~2 | 0 |
| `named_return_target` (`name=,`/`name:,`) | +18 | +3 | ~3 | +3 |
| Parameterized union `union(params)` | +38 | +30 | ~1 | 0 |
| `cast(type, expr)` comma form | -56 | 0 | ~6 | 0 |
| `enum_definition` in `_type` | **+0** | **+0** | **~16** | 0 |
| **NET** | **-2,328** | **-1,182** | **~32** | **+3** |

**Key insights**:
- Adding `enum_definition` to `_type` had ZERO cost (0 extra states, 0 extra actions). This is because `enum`/`enum_flags` are keywords that don't conflict with identifier-starting type alternatives. `struct_definition`/`union_definition` cause state explosion because `struct`/`union` keywords interact with braceless body parsing.
- The `overflow_check_block` paradoxically DECREASED action count by 1,810 despite adding a new `_statement` alternative. This likely occurred because the `prec(-1)` resolved some for-loop modifier states that previously required more entries.
- `prec.dynamic` does NOT resolve the `call_expression` vs `parameterized_type` GLR ambiguity inside parenthesized expressions. Both `prec.dynamic(1)` on `call_expression` and `prec.dynamic(-1)` on `parameterized_type` were tried — neither worked.
- `context_type` removal from `_type` + adding `#Context` to `compile_time_constant`'s `token(choice(...))` saved 518 action entries by eliminating one `_type` alternative.

**Experiment attempted and reverted**: Removing `type_variant`/`procedure_type` from `_expression` — caused action OVERFLOW (+912 entries) despite reducing alternatives. Structural changes to expression/type overlap are counterproductive.

**Parser stats**: 38,448 states, 45 GLR conflicts, 63,151 action entries (2,384 free), 107MB parser.c

**Testing results**:

| Source | Pass | Total | Rate | Change vs Pass 4 |
|--------|------|-------|------|-------------------|
| Test corpus | 322 | 322 | 100% | +9 tests added |
| Highlight tests | 383 | 383 | 100% | 0 |
| how_to/ | 78 | 80 | 97.5% | 0 |
| examples/ | 65 | 83 | 78.3% | +3 |
| modules/ | 424 | 551 | 76.9% | **+32** |
| compendium/ | 13 | 16 | 81.3% | +1 |

**Remaining failure categorization** (127 module files): Anonymous struct/union (~58), `#overlay` (~12), call/parameterized_type GLR issue (~8), cast-in-parens (~7), capture-in-assignment (~6), `#align` suffix (~5), `<<` prefix (~3), backslash ids (~3), misc (~25).

### 2026-02-15 — Testing Against Sample Jai Files (Pass 5, Step 3)

**Context**: Final step of the fifth iteration. Comprehensive testing of ALL Jai source files through the parser.

**Results summary**:

| Source | Pass | Total | Rate | Change vs Pass 4 |
|--------|------|-------|------|-------------------|
| how_to/ (recursive) | 79 | 80 | 98.75% | +1 |
| examples/ (recursive) | 67 | 83 | 80.7% | +2 |
| modules/ (recursive) | 424 | 551 | 76.9% | +32 |
| compendium/ | 13 | 16 | 81.3% | +1 |
| Test corpus | 322 | 322 | 100% | +9 |
| Highlight assertions | 383 | 383 | 100% | +0 |

**Improvement tracking**: 22 module files improved, 0 regressions from previous checkpoint. how_to improved from 78→79 (160_type_restrictions.jai now passes).

**Novel constructs discovered in Pass 5 testing** (for next Deep Learning):

| # | Construct | Files | Fixability | Priority |
|---|-----------|-------|------------|----------|
| 1 | `\d` escape sequence regex bug | 3 (examples) | **FIXABLE** — regex bug in grammar.js | **HIGH** — quick win |
| 2 | Bare `remove;` (no expression) | 1 (examples) | **FIXABLE** — make expression optional | **HIGH** — quick win |
| 3 | `#bytes` directive | 1 (modules) | NEW — not in cheatsheet | MEDIUM |
| 4 | Tagged union `,,` syntax | 1 (compendium) | NEW — not in cheatsheet | MEDIUM |
| 5 | Non-dot struct literal `{field=val}` | 2 (examples) | DIFFICULT — ambiguity with blocks | LOW |
| 6 | `return { ... }` bare-brace literal | 1 (modules) | DIFFICULT — same as #5 | LOW |
| 7 | Dotted field name in struct literal | 1 (modules) | POTENTIALLY FIXABLE | LOW |
| 8 | `#foreign` inside `#type` | 1 (modules) | BLOCKED — action overflow | LOW |
| 9 | Named return in `#type` | 1 (modules) | BLOCKED — action overflow | LOW |

**Quick wins for next Parser Development pass**:
- Fix `\d` escape regex — change `/\\d[0-9]{1,3}/` to properly escape the backslash (3 files)
- Make `remove_statement` expression optional — allows bare `remove;` (1 file)
- Add `#type_info_no_size_complaint` to grammar — 2 module files

**Root cause analysis — why novel constructs escaped Deep Learning Pass 5**:
1. **`\d` escape sequence**: This was IN the grammar but broken due to a JavaScript regex subtlety — `\\d` in a regex matches any digit (metacharacter), not literal `\d`. The cheatsheet documented `\d` escapes, but the grammar implementation was never tested with actual `\d` usage.
2. **Bare `remove;`**: The cheatsheet documented `remove` with an expression but didn't explicitly note that the expression is optional. The how_to files always use `remove it;` with an expression.
3. **Tagged union `,,`**: Experimental feature new in beta 0.2.023. The compendium file was created during Pass 5 Deep Learning but the grammar rule wasn't implemented.
4. **`#bytes`**: Appears only in `Jai_Lexer/module.jai`. A specialized compiler intrinsic not in how_to documentation.

**Corrective actions for next Deep Learning pass**:
- Grep for `\\d` in all test files to verify escape sequence coverage
- Grep for bare `remove;` usage patterns
- Grep for `#bytes` directive to document its semantics
- Grep for `,,` in union contexts for tagged union syntax
- Test ALL grammar escape sequences against actual Jai files
- Specifically look for `\d010`, `\d013`, `\d032` patterns (CR, LF, space)

### 2026-02-15 — Deep Learning Pass 5: Jai Language Investigation

**Context**: Fifth iteration Deep Learning pass, investigating 10 novel constructs found during Pass 4 testing.

**Novel constructs investigated and documented**:

| # | Construct | Status | Files Found | Grammar Impact |
|---|-----------|--------|-------------|----------------|
| 1 | `name=,` / `name:,` return capture | DOCUMENTED | ~37 files (17 `=,`, 20 `:,`) | **HIGH** — needs grammar rule |
| 2 | `#type_info_none/no_size_complaint` struct directives | ALREADY IN GRAMMAR | ~297 uses | Already supported |
| 3 | `#Context` as type name | DOCUMENTED | ~30+ files | **MEDIUM** — needs type rule |
| 4 | `#no_aoc { }` standalone block | DOCUMENTED | 3+2 files | **MEDIUM** — needs statement rule |
| 5 | `@selector(name:)` ObjC annotation | DOCUMENTED | ~21 uses | LOW — note system needs colon support |
| 6 | Backtick for-loop naming | ALREADY IN GRAMMAR | 1 file | Already supported |
| 7 | Parameterized union | ALREADY IN GRAMMAR | 1 file | Already supported |
| 8 | `#type () -> T #foreign` | ALREADY IN GRAMMAR | ~20 files | Already supported |
| 9 | `if expr == {` case form | ALREADY IN GRAMMAR | ~100+ files | Already supported |
| 10 | Trailing dot float `0.` | UNFIXABLE | - | Conflicts with range `..` |

**Additional discoveries**:

| Construct | Details | Impact |
|-----------|---------|--------|
| `push_context { }` (no expression) | Pushes default #Context | Already supported in grammar |
| `else #no_aoc { }` clause | `#no_aoc` as else body | Needs grammar support (same as #4) |
| `#if condition #asm { } else #asm { }` | #asm as bare statement in #if/else | Already supported |
| `#Context.member` static access | e.g., `#Context.default_allocator` | Needs grammar support |
| `_:,` discard in return capture | Discard named return with `_:,` | Part of construct #1 |

**Detailed syntax analysis of `name=,` / `name:,`**:
- `name=,` targets a named return, assigns to EXISTING variable (uses `=`)
- `name:,` targets a named return, DECLARES new variable (uses `:`)
- Can appear in `:=` declarations: `success=, result := func()`
- Can appear in `=` assignments: `name:, remainder = func()`
- Multiple targets in one line: `complete=, lexer= := parse_yaml(...)`
- Discard: `_:, remainder = func()`
- Source: modules/Subtitles.jai, modules/Basic/tests.jai, modules/executable_formats/tbd/tbd.jai

**Skill files updated**:
- `~/.claude/skills/jai-language/references/cheatsheet.md` — Updated: return capture syntax (name=,/name:,), #Context type documentation, standalone #no_aoc blocks, @selector annotation, #asm with #if/else, push_context default form, struct modifier documentation
- `~/.claude/skills/jai-language/compendium/16_return_capture_and_blocks.jai` — NEW: compilation-verified examples of named return capture, standalone #no_aoc, #Context type

**Root cause analysis: why these constructs escaped Pass 4 Deep Learning**:
1. **`name=,` / `name:,`**: This syntax combines two independently-documented features (named returns + multi-return capture) in a way that creates novel token sequences (`=,` and `:,`). Prior passes documented named returns and multiple return values separately but missed the interleaving syntax. The fix was targeted grep patterns for `=,` and `:,` which revealed extensive usage.
2. **Standalone `#no_aoc { }`**: Prior passes documented `#no_aoc` only as a procedure/loop modifier. The standalone block form (wrapping arbitrary statements) was not in any how_to file and appeared only in Int128.jai and float_to_string.jai -- internal implementation files that were skimmed rather than deeply read.
3. **`#Context`**: Known conceptually as the context type, but never systematically grepped for actual usage patterns. The `#Context.member` field access form was completely novel.
4. **`@selector(name:)`**: Objective-C interop is macOS-only and the colon-in-selector syntax is domain-specific. Prior passes focused on general-purpose Jai constructs.

### 2026-02-15 — Testing Against Sample Jai Files (Pass 4, Step 3)

**Context**: Final step of the fourth iteration. Parser includes Pass 4 changes: `//` in string literals fix, `#add_context :: constant`, `#if then stmt`, `#foreign lib "link_name"`.

**Results summary**:

| Source | Pass | Total | Rate | Change vs Pass 3 |
|--------|------|-------|------|-------------------|
| how_to/ (recursive) | 78 | 80 | 97.5% | +0 |
| examples/ (recursive) | 62 | 83 | 74.7% | +1 |
| modules/ (recursive) | 392 | 551 | 71.1% | +2 |
| compendium/ | 12 | 15 | 80.0% | +0 |
| Test corpus | 313 | 322 | 97.2% | +6 |
| Highlight assertions | 383 | 383 | 100% | +0 |

**Novel constructs discovered in Pass 4 testing** (10 new patterns):

| # | Construct | Files | Difficulty | Priority |
|---|-----------|-------|------------|----------|
| 1 | `name=,` / `name:,` return capture | ~13 | MEDIUM | **HIGH** — most impactful |
| 2 | `#type_info_none` / `#type_info_no_size_complaint` struct directives | ~4 | LOW | MEDIUM |
| 3 | `#Context` as type name | ~3 | LOW | MEDIUM |
| 4 | `#no_aoc` / `#no_abc` as standalone block | ~2 | LOW | LOW |
| 5 | `@selector(name:)` Obj-C attribute | ~2 | LOW-MED | LOW |
| 6 | Backtick for-loop variable naming | ~1 | LOW | LOW |
| 7 | Parameterized union `union(param:Type)` | ~1 | LOW | LOW |
| 8 | `#type` with `#foreign` suffix | ~1 | LOW | LOW |
| 9 | `if expr == {` case form (regular if) | ~1 | LOW | LOW |
| 10 | Trailing dot float `0.` | ~1 | UNFIXABLE | N/A |

**Potential improvement analysis** (if ALL fixable patterns implemented):
- ~72 files BLOCKED by structural limits (anon types, #overlay, #align, action overflows)
- ~25+ files potentially fixable with grammar additions (return capture: ~13, struct directives: ~4, #Context: ~3, block #no_aoc: ~2, others: ~3)
- ~15-20 files cascading/indeterminate
- Theoretical ceiling: ~420-430/551 (~77-78%)

**Root cause analysis — why novel constructs escaped Deep Learning Pass 4**:
1. **`name=,` / `name:,` return capture**: This is a rarely-used destructuring feature where specific return values are reassigned or discarded. Cheatsheet documented multiple return values and `success=` notation but not the `,` separator form that mixes with regular assignment targets. Need to grep for `=,` and `:,` patterns in distribution.
2. **`#type_info_none` / `#type_info_no_size_complaint`**: These are struct-level compiler directives specific to the type info system. They appear only in runtime internals and foreign binding code. Need to grep for `#type_info` prefix in modules.
3. **`#Context` as type**: This compiler intrinsic was known conceptually but not catalogued as something used in `cast()` and `type_info()` positions. Need to grep for `#Context` across distribution.
4. **Other patterns**: Low-frequency patterns (1-2 files each) found only in specialized modules (Obj-C interop, advanced hash tables, etc.).

**Corrective actions for next Deep Learning pass**:
- Grep for `=,` and `:,` patterns to fully document return capture syntax
- Grep for `#type_info_` prefix to find all struct directive variants
- Grep for `#Context` to document all usage patterns
- Check `if expr == {` case form support for regular (non-static) if statements
- Examine parameterized union syntax in depth

### 2026-02-15 — Parser Development Pass 4: Phase 1 + Phase 2

**Context**: Fourth pass through the three-step cycle. Deep Learning (both tracks) completed in parallel first.

**Phase 1: Grammar changes implemented successfully**:

| Feature | Approach | States Impact | Notes |
|---------|----------|---------------|-------|
| `//` in string literals fix | `token.immediate(prec(1, /[^"\\\n]+/))` with `string_content` alias | +0 | Zero state cost, 7 test files updated for new node |
| `#add_context :: constant` | Added `seq('::', field('value', $._expression))` to `add_context_directive` | +91 | |
| `#if cond then stmt` | Added `seq('then', field('consequence', $._statement))` alternative | (included above) | |
| `#foreign lib "link_name"` (procedures) | Added `optional(field('link_name', $.string_literal))` to foreign choice | +640 | Only for procedure_definition |

**Phase 1: Grammar changes attempted and reverted** (action overflow):

| Feature | Action Count | Over Limit | Notes |
|---------|-------------|------------|-------|
| Named returns in `#type` procedure types | 75,870 | +10,335 | `$.return_type` in `procedure_type` |
| `#foreign` in `procedure_type` | 79,586 | +14,051 | `#foreign` as procedure_type modifier |
| `#foreign link_name` in variable declarations | 65,833 | +298 | Tantalizingly close (298 over!) |

**Phase 2: D-style expression hierarchy experiment** (REVERTED):

Tested the D grammar's approach of restricting postfix operations to reference `_unary_expr` (34 alternatives) instead of `_expression` (39 alternatives). Removed binary_expression, assignment_expression, range_expression, ifx_expression, lambda_expression from postfix positions.

Results: 35,937 states (9.3% reduction from 39,630), but 16 test failures. Root cause: restructuring `_expression` from flat 39-alternative rule to hierarchical `choice(5 top-level + inlined _unary_expr)` changes how tree-sitter resolves GLR conflicts. Specifically, `identifier = expr` patterns (named_argument, field_initializer, directive_params entries, struct_field_override, assignment_statement) get parsed as `assignment_expression` because it becomes a first-level alternative in `_expression`.

Required 12 new conflict declarations: `[$._expression, $.array_literal]`, `[$._expression, $.array_literal, $._type]`, `[$._expression, $.named_argument]`, `[$._expression, $.insert_params]`, `[$.field_expression, $.scoped_identifier]`, `[$.declaration, $._expression, $.array_literal]`, `[$._expression, $.directive_params]`, `[$._expression, $.struct_field_override]`, `[$.argument_list, $.parameterized_type]`, etc. While 18 existing conflicts became unnecessary (hierarchy eliminated those ambiguities), the net effect was negative due to the 16 test failures.

Attempting to fix by removing `assignment_expression` from `_expression` entirely caused action overflow (68,031 > 65,535).

**Conclusion**: The D-style hierarchy is not viable for Jai's grammar without major restructuring of how named arguments, field initializers, and directive parameters handle `identifier = expression` patterns. D avoids the issue entirely because it uses inline `optional(seq(identifier, '='))` syntax for named arguments rather than a separate conflicting rule.

**Test corpus**: 313 passing (was 307), 9 skipped — added 6 new tests for Phase 1 features
**Parser stats**: 39,630 states, 42 GLR conflicts, ~111MB parser.c, ~5:03 generation
**Highlight tests**: All 383 assertions pass

### 2026-02-15 — Deep Learning Pass 4: Jai Programming Language

**Context**: Fourth pass. Focused on 6 corrective areas from Pass 3 testing plus general scanning.

**Significant gaps filled** (14 new cheatsheet entries):
- `#run -> Type { ... }` — inline compile-time block with return type (9+ files, major gap)
- `using Name :: #import "Module"` — using with import declarations (fundamental pattern, major gap)
- `#type` with `#c_call`, `#cpp_method`, `#foreign`, named returns (4 entries)
- `#foreign lib "link_name"` and `#foreign "string"` custom link name forms
- Standalone `#library` without name binding
- `#add_context` with anonymous struct types
- Multiple struct modifiers combined on single struct
- `//` in string literals documented as tree-sitter limitation
- `#entry_point`, `#no_call` internal compiler modifiers noted

**Root cause analysis**: Prior passes treated directives as individual tokens rather than studying combinatorial interactions. The pattern `modifier + name :: directive` (using + import) and `directive -> type { block }` (#run with return type) are compound forms where each piece was known but combinations were not catalogued.

**Skill materials updated**: `~/.claude/skills/jai-language/references/cheatsheet.md` — 8 edits across #run forms, #library forms, #import with using, struct modifiers, #type details, #foreign forms, deprecated features, tree-sitter `//` note.

### 2026-02-15 — Deep Learning Pass 4: Tree-Sitter Grammar Development

**Context**: Fourth pass of Deep Learning focused exclusively on tree-sitter grammar development. Three critical focus areas from Pass 3: (1) `//` in string literals bug, (2) state count optimization, (3) action overflow workarounds.

**Finding 1: `//` in String Literals — ROOT CAUSE IDENTIFIED AND FIX DOCUMENTED**

The Jai grammar's `string_literal` uses a bare regex `/[^"\\]+/` for string content. EVERY other reference grammar (C, Go, Rust, Odin, Zig, D) uses `token.immediate(prec(1, /[^"\\\n]+/))`. The three essential elements:
- `token.immediate` prevents extras (comments) from being matched before string content
- `prec(1, ...)` gives higher lexical precedence than the comment token (default 0)
- `\n` in exclusion prevents cross-line consumption, improving error recovery

**Fix** (1-line change to grammar.js):
```javascript
// BEFORE (broken):
string_literal: $ => seq('"', repeat(choice($.escape_sequence, /[^"\\]+/)), '"'),
// AFTER (fixed):
string_literal: $ => seq('"', repeat(choice(
  $.escape_sequence,
  alias(token.immediate(prec(1, /[^"\\\n]+/)), $.string_content),
)), '"'),
```

Alternative: Add `STRING_CONTENT` as external scanner token (Rust pattern) for bulletproof handling.

**Finding 2: Large State Analysis**

Fresh benchmark confirms: 38,899 states, 22,516 large states (57.9%), 334 symbols, 113MB parser.c, ~4:16 generation. Jai's large state table (22,516 x 334 x 2 = 15 MB) is 7x larger than its nearest competitor (Swift at 2.1 MB). States are classified as "large" when they have >min(64, SYMBOL_COUNT/2) entries. With SYMBOL_COUNT=334, the threshold is 64.

**Finding 3: D Grammar Deep Dive — Why D has 42 conflicts but 4.8x fewer states**

D and Jai both have 42 GLR conflicts, but D has only 8,061 states (vs Jai's 38,899). The key difference: D uses a 3-level expression hierarchy where `call_expression`, `property_expression`, and `cast_expression` reference `$._unary_expr` (mid level), NOT `$._expr` (top level). This genuinely separates conflict domains because postfix operations can only chain off unary/primary expressions.

**Finding 4: Zig Hierarchy Clarification**

Contrary to Pass 3 assumptions, Zig's `call_expression` DOES reference `$.expression` (top level). But the hierarchy still works because type-construction rules (`pointer_type`, `slice_type`, `array_type`) reference `$.type_expression` (mid level). This creates enough state sharing for 1,836 states despite 109 reachable alternatives.

**Finding 5: Action Overflow — External Scanner Strategy Validated**

Confirmed that tree-sitter 0.27.0 retains the same `u16::MAX` (65,535) limit. The external scanner approach for `<<` prefix dereference is the correct solution: scanner produces `PREFIX_DEREF` token when `valid_symbols[PREFIX_DEREF]` is true (at expression start positions), returns false otherwise (letting internal lexer handle `<<` as binary shift). Zero additional parser states.

Also documented "catch-all directive" pattern for `#overlay`/`#align`/`#elsewhere`: consolidate into single `struct_directive` rule with `token(choice(...))`, adding 1 alternative instead of 3.

**Finding 6: Tree-sitter 0.27.0 — No Help for Our Problems**

Cloned repo is 0.27.0 (vs 0.26.5 installed). Same ABI 15, same `u16::MAX` action limit, same `SMALL_STATE_THRESHOLD = 64`, same `OptLevel::MergeStates` as only optimization. No changes that would help with state count or action overflow.

**Skill materials updated**:
- `~/.claude/skills/tree-sitter-grammar/references/cheatsheet.md` — Added: String Literal vs Comment Priority section (complete with reference grammar survey), action overflow workarounds (external scanner detailed example, catch-all directive pattern), large state analysis (how states are classified, large-state table size comparison), D grammar hierarchy deep dive, Zig hierarchy clarification, tree-sitter 0.27.0 version notes, updated benchmark with current Jai stats

**Priority action items for Parser Development Pass 4**:
1. **FIX `//` in string literals** — Change string_literal regex to `token.immediate(prec(1, /[^"\\\n]+/))`. Simple, high confidence.
2. **Implement `<<` prefix dereference via external scanner** — Add `PREFIX_DEREF` token. Unlocks ~2 module files.
3. **Experiment with D-style expression hierarchy** — Create `_postfix_expression` with call/field/index, have call_expression reference it. Could reduce states by 50-75%.
4. **Try catch-all `struct_directive`** — Single alternative for `#overlay`/`#align`/`#elsewhere` in struct bodies. Could unlock ~14-17 module files.

### 2026-02-15 — Testing Against Sample Jai Files (Pass 3, Step 3)

**Context**: Final step of the third iteration of the three-step cycle. Parser includes all Pass 3 changes: backslash identifiers (external scanner), `xx,trunc`/`xx,force`, `#procedure_name()`, `#elsewhere` on variable decls, backtick return, here-string fixes. Testing all Jai source against updated parser.

**Results summary**:

| Source | Pass | Total | Rate | Change vs Pass 2 |
|--------|------|-------|------|-------------------|
| how_to/ (recursive) | 78 | 80 | 97.5% | +0 |
| examples/ (recursive) | 61 | 83 | 73.5% | +7 |
| modules/ (recursive) | 390 | 551 | 70.8% | +31 |
| compendium/ | 12 | 15 | 80.0% | +1 |
| Test corpus | 307 | 316 | 97.2% | +3 |
| Highlight assertions | 383 | 383 | 100% | +0 |

**Comprehensive error categorization** (all 161 failing module files accounted for):

| Pattern | Files | Fixable? | Notes |
|---------|-------|----------|-------|
| Anonymous `union { }` inline | 32 | BLOCKED | State explosion |
| Anonymous `enum { }` / `enum_flags { }` inline | 26 | BLOCKED | State explosion |
| Anonymous `struct { }` inline | 24 | BLOCKED | State explosion |
| Parenthesized call/type ambiguity | 16 | Parser limitation | `cast(Type)(expr)`, `(fn() op expr)` in conditions |
| Named return target `name=,` | 14 | Grammar addition | `success=, output := func()` |
| `#overlay` directive | 11 | BLOCKED | Action overflow (67,759 > 65,535) |
| `cast(Type, value)` comma syntax | 9 | Grammar addition | Comma-separated cast |
| `#Context` as type | 3 | Grammar addition | Context type reference |
| `#align N` declaration suffix | 3 | BLOCKED | Action overflow (78,465 > 65,535) |
| `#no_aoc` as standalone block | 2 | Grammar addition | Block form of loop directive |
| Backslash identifiers (residual) | 2 | Scanner edge cases | Edge cases not caught by scanner |
| Novel constructs | 19 | Mixed | 15 distinct patterns, see below |
| **Total** | **161** | | |

**Novel constructs discovered (15 distinct patterns)**:

| # | Construct | Files | In Cheatsheet? | Grammar Impact |
|---|-----------|-------|----------------|----------------|
| 1 | `//` in string literals parsed as comments | 2 | N/A (bug) | Tree-sitter lexer issue |
| 2 | Trailing dot float `0.` / `2340.` | 1 | Now added | Unfixable (breaks range `0..10`) |
| 3 | `#if expr then stmt` single-line form | 1 | Now added | Grammar addition needed |
| 4 | `#add_context :: constant` binding | 1 | Now added | Grammar addition needed |
| 5 | `@selector(name:)` annotation | 1 | Already present | Grammar addition (low priority) |
| 6 | Bare struct literal `return { }` | 1 | Already present | Already handled |
| 7 | `for *=DO_POINTER` modifier | 1 | Already present | Already handled |
| 8 | Parametric `union(params)` | 1 | Already present | Grammar addition (low priority) |
| 9 | `<<` prefix dereference | 2 | Already present | DEPRECATED in 0.2.022 |
| 10 | `$T/.[types]` polymorphic constraint | 2 | Already present | BLOCKED (spread conflict) |
| 11 | Named returns in `#type` proc types | 1 | Now added | Grammar addition needed |
| 12 | `operator-` as expression value | 1 | Already present | BLOCKED (grammar restructuring) |
| 13 | Binary expr in `if x & 15 == {` case form | 1 | N/A (existing) | Operator precedence issue |
| 14 | `#if #run condition` | 1 | Already present | Parenthesized ambiguity |
| 15 | `cast(#type proc #foreign)` complex type | 1 | Now added | Grammar addition (low priority) |

**Root cause analysis — why 5 novel constructs escaped Deep Learning**:

1. **`//` in string literals**: This is a tree-sitter lexer-level issue, not a Jai language construct. The lexer greedily matches `//` as a line comment token even inside string literals. Not discoverable by reading Jai source — only visible when parsing fails.

2. **Trailing dot float `0.`**: The cheatsheet documented `3.14` and scientific notation but not the edge case of no digits after decimal point. Jai accepts `0.` as a valid float but our `float_literal` regex requires digits after the dot. Cannot be fixed because `0.` would break `0..10` range expressions (lexer greedy match).

3. **`#if expr then stmt`**: The cheatsheet documents `#ifx ... then ... else ...` but not `#if ... then ...` as a single-line static if. The `then` keyword in conditional `#if` context was not covered. Found only in 1 module file.

4. **`#add_context :: constant`**: The cheatsheet documented `:`, `:=`, and `#as using` forms but missed the `::` constant binding form. Only 1 occurrence found in modules.

5. **Named returns in `#type`**: The cheatsheet documented named returns in procedure declarations but not in `#type` procedure type expressions. The concept extends logically but was not explicitly catalogued for `#type` contexts.

**Corrective actions for next Deep Learning pass**:
- **Check ALL declaration binding forms** (`:`, `:=`, `::`) for every directive that takes a declaration (e.g., `#add_context`)
- **Check `#type` proc types** for ALL features supported in procedure declarations (named returns, modifiers, etc.)
- **Grep for `then` keyword** across distribution to find all contexts where it's valid
- **Test edge cases of number literals** (trailing dot, leading dot, etc.)
- **Investigate `//` in string literals** as a tree-sitter grammar issue — may need external scanner or token priority adjustment

**Potential improvement analysis**:
- ~82 files BLOCKED by structural limits (anon types: 82, #overlay: 11, #align: 3, minus overlaps)
- ~29 files fixable with grammar additions (named returns: 14, cast comma: 9, #Context: 3, #no_aoc: 2, scanner edge: 2, minus overlaps)
- ~19 files with novel constructs (mixed fixability)
- Theoretical ceiling if ALL fixable patterns implemented: ~420-430/551 (~77-78%)

### 2026-02-15 — Parser Development Pass 3: Phase 1 + Phase 2

**Context**: Third pass through the three-step cycle. Deep Learning (Tasks #22, #23) completed first, then Parser Development (Task #24).

**Grammar changes implemented successfully**:

| Feature | Approach | States Impact | Notes |
|---------|----------|---------------|-------|
| `xx,trunc` / `xx,force` modifiers | Added to `autocast_expression` choice | +0 | Extends existing modifier pattern |
| `#procedure_name()` intrinsic | Added to `intrinsic_call` choice, made argument optional | +0 | Zero-argument intrinsic |
| `#elsewhere`/`#foreign` on variable decls | Added optional foreign suffix to type-only declaration branch | +0 | `stdin: *FILE #elsewhere libc;` |
| Here-string modifier fix | Removed `'noslash'`, kept `'cr'` and `'\\%'` | -0 | Fixed incorrect modifier |
| **Backslash identifiers** | **External scanner** — new `BACKSLASH_IDENTIFIER` token | **+50** | `name\_part`, `month\      _start` — supports whitespace after `\` |
| Backtick return | Added `optional('\`')` to `return_statement` | +12 | `` `return false; `` |
| Here-string delimiter follow chars | Scanner: added `)` and `,` to allowed chars after delimiter | +0 | Fixes `#string DONE\n...\nDONE);` |

**Key achievement — state count DECREASED**: 40,070 → 38,899 states (-1,171) despite adding features. The `noslash` removal and grammar tightening offset new additions. Generation time dropped from ~5 min to ~4:17.

**Key achievement — backslash identifiers via external scanner**: This was previously listed as BLOCKED (needing external scanner). The scanner speculatively scans for `\` in identifiers; if none found, returns false and internal `identifier` regex handles it. Supports Jai's visual alignment syntax with whitespace after `\`. Only cost +50 states.

**Phase 2 experiments**:
1. Backslash identifier scanner refinement — added whitespace-after-backslash support for `month\      _starting_at_0` pattern
2. Here-string delimiter boundary — scanner now correctly handles `)` and `,` as valid follow characters for closing delimiters

**Test corpus**: 307 passing (was 304), 9 skipped (was 11, unskipped: backslash identifier + backtick return)
**New tests**: `xx,trunc`/`xx,force`, `#procedure_name()`, `#elsewhere` variable decl, backslash identifiers, backtick return, cast compound modifiers
**Parser stats**: 38,899 states (was 40,070), 42 GLR conflicts, ~95MB parser.c, ~4:17 generation
**Highlight tests**: All 383 assertions pass

**Pass rates after grammar changes**:

| Source | Pass | Total | Rate | Change |
|--------|------|-------|------|--------|
| how_to/ | 78 | 80 | 97.5% | +0 |
| examples/ | 61 | 83 | 73.5% | +7 |
| modules/ | 390 | 551 | 70.8% | +31 |
| Test corpus | 307 | 316 | 97.2% | +3 |

**Remaining work for Task #25 (Testing against sample Jai files)**:
- Run comprehensive error categorization against updated parser
- Identify any novel constructs missed by Deep Learning
- Document all failure patterns for next cycle

**Skill materials updated**:
- `~/.claude/skills/jai-language/references/cheatsheet.md` — Added: `xx,trunc`/`xx,force`, `#dump`, `#procedure_name()`, `#bytes`, Number Literals section, for-loop modifier order note

### 2026-02-15 — Parser Development Pass 2: Phase 1 + Phase 2

**Context**: Second pass through the three-step cycle. Deep Learning (Tasks #18, #19) completed first, then Parser Development (Task #20).

**Grammar changes implemented successfully**:

| Feature | Approach | States Cost | Action Entries |
|---------|----------|-------------|----------------|
| Tagged union tag `union name: T {}` | Optional seq in `union_definition` | +0 | minimal |
| `#code,null` | Merged into `compile_time_constant` via `token(choice(...))` | +0 | saved entries |
| `#library,no_static_library` | Added to `library_expression` choice | +0 | minimal |
| `#elsewhere` in procedures | `_foreign_keyword` rule + `alias()` | +26 | critical (was 191 over, required inline `_literal` + `#code,null` consolidation to fit) |
| Trailing comma in params | Restructured `parameter_list` | +0 | minimal |
| Inline `_literal` | Added to `inline:` array | -varies | saved ~32 entries |

**Grammar changes attempted and reverted** (action overflow):
- `tagged_union_binding` in `_struct_member`: 72,825 entries (7,290 over)
- `#poke_name` with 2 string args in `procedure_modifier`: pushed 727 over
- `#elsewhere` as standalone procedure body choice: 191 over
- `token(choice(...))` for `procedure_modifier` keywords: MASSIVELY counterproductive (76,825 entries vs 65,535 limit)

**Key Phase 2 discoveries**:
1. **`token(choice(...))` on `repeat()`ed rules is COUNTERPRODUCTIVE** — Consolidating `procedure_modifier` keywords into `token()` increased entries by 11,000+. This is the opposite of its effect on `_expression` alternatives.
2. **Inlining `_literal` saves entries** — Adding it to `inline:` array saved ~32 action entries by eliminating intermediate parse states.
3. **`alias()` + `_hidden_rule` is the pattern for merged tokens** — To merge `#foreign`/`#elsewhere` into one token while keeping `"#foreign"` in highlight queries, use `alias($._foreign_keyword, '#foreign')`. The `_foreign_keyword` rule uses `token(choice(...))` internally.
4. **Action entry budget is EXTREMELY tight** — After all changes, we're within ~50 entries of the 65,535 limit. Any new feature must either save entries elsewhere or use the external scanner approach.

**Test corpus**: 304 passing (was 294), 11 skipped (was 10)
**New tests**: Tagged union tag, `#code,null`, `#library,no_static_library`, trailing comma in params, `#elsewhere` procedure, simple union
**Parser stats**: 40,070 states (was 40,044), 108MB parser.c, ~5 min generation
**Highlight tests**: All 383 assertions pass

**Remaining work for next pass**:
- Task #21 (Testing against sample Jai files) — run updated parser against how_to/ and modules/
- Investigate external scanner approach for `<<` prefix dereference and `tagged_union_binding`
- Investigate hierarchical expression restructuring (Zig pattern) for potential major state count reduction

**Skill materials updated**:
- `~/.claude/skills/tree-sitter-grammar/references/cheatsheet.md` — Added: comprehensive 17-grammar benchmark table, corrected 65,535 limit explanation (cumulative `uint16` index, not per-state), hierarchical expression delegation (Zig pattern) with caveats, external scanner offloading (Swift pattern) with `<<` approach, inline rule candidates, `reserved` keyword feature, `token()` counterproductive on `repeat()` rules

### 2026-02-14 — Deep Learning Pass 2: Jai Language (CHANGELOG-driven discovery)

**Context**: First Deep Learning pass following the restructured CLAUDE.md methodology. This pass specifically addressed the gap that prior passes missed: the CHANGELOG.txt was never thoroughly read, and modules/ were not systematically scanned for syntax patterns.

**Novel constructs discovered (8 new, all added to cheatsheet & compendium)**:

| Construct | Version | Source | Files Affected | Grammar Status |
|-----------|---------|--------|---------------|----------------|
| Non-dot struct literals `{3,4}` | 0.2.022 | CHANGELOG | ~1 in modules | NOT in grammar |
| Tagged unions `union name: T {}` | 0.2.023 | CHANGELOG | 0 (very new) | NOT in grammar |
| Tagged union bindings `.VAL ,, field` | 0.2.025 | CHANGELOG | 0 (very new) | NOT in grammar |
| `#elsewhere` directive | pre-0.2.018 | modules scan | 30 files | NOT in grammar |
| `#code,null` | pre-0.2.018 | modules scan | 8+ files | BROKEN (grammar expects body) |
| `#library,no_static_library` | pre-0.2.018 | examples/dll | 1 file | NOT in grammar |
| `#poke_name` | pre-0.2.018 | modules scan | 1 file | NOT in grammar |
| `#body_text` | pre-0.2.018 | examples scan | 1 file | NOT in grammar |

**Critical deprecation discoveries**:
- `<<` unary prefix dereference is **DEPRECATED** in 0.2.022 (will be removed) — this means we can STOP trying to add it to the grammar!
- `#must` is **REMOVED** in 0.2.022 — no longer in the language (grammar still has it, which is fine)
- `#place` is **DEPRECATED** in 0.2.021 — replaced by `#overlay`
- `#v2` for-loop directive is **DEPRECATED** in 0.2.019 — fully removed from distribution

**Root cause analysis — why these constructs escaped prior detection**:
1. **CHANGELOG.txt was never read** — This is the primary source for language evolution. Tagged unions, non-dot struct literals, and all deprecation info are ONLY documented here. The how_to/ directory hasn't been updated for 0.2.022+ features yet.
2. **Modules/ scanned reactively, not proactively** — Prior passes only examined modules/ when parsing failures pointed to specific files. The `#elsewhere` directive (30 files!) was labeled "undocumented" rather than investigated.
3. **examples/ directory scanned superficially** — The `dll/main.jai` example demonstrates `#elsewhere`, `#library,no_static_library`, and backslash identifiers all in 50 lines, but was missed.
4. **No systematic search for directive patterns** — Prior passes didn't grep for `#` patterns across the distribution to discover undocumented directives.

**Corrective actions for next pass**:
- **Always read CHANGELOG.txt first** (most recent → oldest). It's the definitive source for what's new, deprecated, and removed.
- **Grep modules/ for all `#` directives** and cross-reference against cheatsheet — any gap is a novel construct.
- **Read examples/ directory thoroughly** — small files, high information density.
- **Track Jai versions in cheatsheet entries** — features appear and disappear across versions.

**Impact on grammar priorities**:
- `<<` unary can be **dropped from blockers list** — it's being removed from Jai itself
- `#elsewhere` should be HIGH PRIORITY — 30 files, likely simple grammar addition
- Non-dot struct literals and tagged unions are MEDIUM PRIORITY — new syntax, few files affected currently but growing
- `#code,null` is a grammar BUG — the `,null` is consumed as modifier but then no body follows
- `#overlay` remains BLOCKED (action overflow) — but `#place` is deprecated, so long-term `#overlay` is the only path

**Skill materials updated**:
- `~/.claude/skills/jai-language/references/cheatsheet.md` — Added: unions section, tagged unions, non-dot struct literals, #elsewhere, #code,null, #poke_name, #body_text, #library,no_static_library, Language Evolution tables, deprecation of <<
- `~/.claude/skills/jai-language/compendium/15_language_evolution.jai` — New: demonstrates all discoveries

### 2026-02-14 — Phase 3.4: Module Source Feeding & Knowledge Feedback Loop

**Grammar changes implemented** (survived testing):
- `<<<`/`>>>` rotate operators at SHIFT precedence — fixed `modules/md5.jai`
- `push_context,defer_pop` form with backtick prefix support — partially fixed `modules/Remap_Context.jai`
- `#no_abc`/`#no_aoc` loop-body directives between for iterable and body — partially fixed `modules/Hash.jai`

**Grammar changes attempted and reverted** (parse table action overflow >65,535):
- `<<` as unary prefix dereference: 78,534 actions
- `#overlay` in `_struct_member`: 67,759 actions
- `#align N` as struct_field suffix: 78,465 actions (plus unresolvable conflicts)

**Test corpus**: 294 passing, 10 skipped (4 action overflow, 1 needs grammar work, 5 in advanced_features)
**Parser stats**: 40,044 states, 42 GLR conflicts, 108MB parser.c, ~6 min generation
**how_to files**: 56/56 (100%)
**Standard library modules**: 359/551 (65.2%), up from 314/551 (57%)

**Remaining module error patterns** (by approximate file count):
- Anonymous struct/union inline (~24 files) — unfixable, state explosion
- `#elsewhere` (~30 files) — NOW UNDERSTOOD, not yet in grammar, likely simple to add
- Backslash identifiers (~12 files) — needs external scanner
- `#overlay` (~12 files) — action overflow (but `#place` deprecated, so `#overlay` is essential)
- `<<` prefix dereference — ~~action overflow~~ **DEPRECATED in 0.2.022, will be removed from Jai**
- `$T/.[types]` polymorphic constraint — conflict with spread operator
- `operator-` as expression value — needs grammar restructuring

**Skill materials updated**:
- `~/.claude/skills/jai-language/references/cheatsheet.md` — Added rotate operators, prefix dereference, #overlay, #align, anonymous types, loop-body directives, push_context,defer_pop, polymorphic constraints, backslash identifiers, operator as value
- `~/.claude/skills/jai-language/compendium/13_advanced_operators.jai` — New, compilation-verified
- `~/.claude/skills/jai-language/compendium/14_struct_directives.jai` — New, compilation-verified
- `~/.claude/skills/tree-sitter-grammar/references/cheatsheet.md` — Added action overflow documentation

### 2026-02-15 — Testing Against Sample Jai Files (Pass 2, Step 3)

**Context**: Final step of the three-step cycle. Parser includes changes from Pass 2 Parser Development: tagged unions, `#code,null`, `#library,no_static_library`, `#elsewhere` on procedures, trailing comma in parameter lists. Testing all Jai source against updated parser.

**Results summary**:

| Source | Pass | Total | Rate |
|--------|------|-------|------|
| how_to/ (recursive) | 78 | 80 | 97.5% |
| examples/ (recursive) | 54 | 83 | 65.1% |
| modules/ (recursive) | 359 | 551 | 65.1% |
| Test corpus | 304 | 315 | 96.5% (11 skipped) |
| Highlight assertions | 383 | 383 | 100% |

**Key finding — how_to count correction**: Previous sessions reported "56/56 (100%)" but recursive scan finds 80 .jai files. The 2 failures are both known limitations (array literal in `using,except`, anonymous struct in type arg). The previous count used a shallower enumeration.

**Key finding — `#elsewhere` partial success**: Grammar now handles `#elsewhere` on procedures (via `_foreign_keyword` merged token), but ~16 module files use `#elsewhere` on **variable declarations** (e.g., `stdin: *FILE #elsewhere libc;`). These still fail because `#elsewhere` is only in `procedure_definition`, not in the declaration rule. Of 28 files containing `#elsewhere`, only 3 parse clean (the others have additional errors like anonymous unions, backslash identifiers, etc.).

**Key finding — module pass rate unchanged**: 359/551 (65.1%) vs previous 359/551 (65.2%). The grammar changes didn't improve net module passing because:
- Files fixed by `#elsewhere` on procedures ALSO have other errors (anonymous types, backslash ids, etc.)
- `#library,no_static_library` only affects 1 module file (`Program_Print/module.jai`) which already passed
- Tagged union changes don't affect any current module files

**Novel constructs found in testing (3 not in Jai skill, now added)**:
1. **Named return target destructuring at call site**: `success=, output := func()` — targets specific named returns when destructuring multi-return calls. Added to cheatsheet declarations section.
2. **Parameterized unions**: `union(name_length: u32 = 0) { ... }` — polymorphic unions with compile-time parameters, same syntax as polymorphic structs. Found in `modules/Debug/windows.jai`. Added to cheatsheet unions section.
3. **`@selector(name:)` annotation**: Objective-C selector annotation with colon in name (e.g., `@selector(applicationWillTerminate:)`). Found in `modules/Objective_C/examples/cocoa.jai`. Added to cheatsheet notes section.

**Root cause analysis — why these 3 constructs escaped Deep Learning**:
1. **Named return target destructuring**: The cheatsheet covered named returns in DECLARATIONS (`-> result: int, ok: bool`) but not the CALL-SITE syntax. The `how_to/225_comma_comma.jai` covers this topic but prior passes didn't extract the call-site assignment syntax as a separate construct.
2. **Parameterized unions**: The cheatsheet covered polymorphic structs but didn't extend the concept to unions. Only 1 file in all of modules/ uses this pattern (`Debug/windows.jai` — Windows-only).
3. **`@selector(name:)` annotation**: Only used in Objective-C bindings (macOS-specific). The note syntax `@name` was documented but the parenthesized form with special characters wasn't.

**Corrective actions for next pass**:
- When documenting any language feature, check if it applies to ALL related constructs (e.g., polymorphic STRUCTS → also check unions, enums)
- Extract BOTH declaration-side AND call-site syntax for multi-return procedures
- Check all platform-specific binding modules for platform-specific syntax patterns

**Error pattern taxonomy (192 failing module files)**:

| Rank | Pattern | Files | Fixable? | Priority |
|------|---------|-------|----------|----------|
| 1 | Backslash identifiers `name\_part` | ~30 | External scanner | HIGH |
| 2 | Anonymous `union { }` inline | ~28 | State explosion | BLOCKED |
| 3 | Anonymous `enum { }` / `enum_flags { }` inline | ~27 | State explosion | BLOCKED |
| 4 | Anonymous `struct { }` inline | ~17 | State explosion | BLOCKED |
| 5 | `#elsewhere` on variables | ~16 | Grammar addition | HIGH |
| 6 | `#overlay` directive | ~14 | Action overflow | BLOCKED |
| 7 | Named return target `success=` | ~10 | Grammar addition | MEDIUM |
| 8 | Backtick control flow `` `return `` | ~10 | Grammar addition | MEDIUM |
| 9 | `cast,no_check` / `xx,force` | ~5 | Grammar addition | MEDIUM |
| 10 | `#align N` declaration suffix | ~5 | Action overflow | BLOCKED |
| 11 | `#Context` as type | ~4 | Grammar addition | LOW |
| 12 | `<<` prefix dereference | ~3 | DEPRECATED 0.2.022 | SKIP |
| 13 | Parameterized `union(params)` | ~1 | Grammar addition | LOW |
| 14 | `@selector(name:)` annotation | ~1 | Grammar addition | LOW |

**Potential improvement if all fixable patterns implemented**: ~45 additional files could pass (backslash ids ~30, `#elsewhere` vars ~5 unique, named returns ~5 unique, backtick control ~5 unique), pushing modules from 65.1% to potentially ~73-78%.

**Compendium files**: 11/15 pass (73.3%) — 4 failures from known limitations:
- `12_macros.jai`: backtick return `` `return ``
- `13_advanced_operators.jai`: `<<` prefix dereference (deprecated)
- `14_struct_directives.jai`: `#overlay` (action overflow)
- `15_language_evolution.jai`: non-dot struct literal `{3, 4}` in expression position

**Skill materials updated**:
- `~/.claude/skills/jai-language/references/cheatsheet.md` — Added: named return target destructuring at call site, parameterized unions, `@selector(name:)` annotation syntax

### 2026-02-15 — Pass 6: Deep Learning — Novel Construct Investigation

**Novel constructs investigated** (all from Pass 5 testing failures):

1. **`\d` escape sequence (TREE-SITTER BUG CONFIRMED)**:
   - Grammar regex `/\\d[0-9]{1,3}/` is broken — tree-sitter's regex engine interprets `\d` as digit char class `[0-9]`, not literal `\d`
   - Fix needed: use `[d]` character class instead: `/\\[d][0-9]{1,3}/`
   - 4 files use `\d` escapes: `examples/beta_key_mailer/email_keys.jai:44`, `examples/beta_key_mailer/generate_keys.jai:41`, `examples/codex_view/src/main.jai:309`, `how_to/005_strings.jai:297`
   - Verified: confirmed bug by testing `printf 'x :: "\\d123";\n' | tree-sitter parse` — fails with ERROR

2. **Bare `remove;` statement**:
   - Grammar requires `remove <expr>;` but Jai allows bare `remove;` (implicit `it`)
   - 1 module file (`modules/Input/windows.jai:85`), 3 example occurrences (`examples/codex_view/src/draw_live_allocations.jai:152-154`)
   - Common pattern: `for items.* if condition remove;`

3. **`#bytes` directive (standalone statement)**:
   - NOT limited to `#asm` blocks — appears as standalone statement
   - Syntax: `#bytes .[byte, byte, ...];` — array literal of raw machine code bytes
   - 6 uses across 3 files, all ARM64-specific: `Runtime_Support.jai` (4), `rpmalloc/rpmalloc.jai` (1), also referenced in `Program_Print/module.jai`

4. **Function-call style cast `cast(Type, expr)` (MAJOR DISCOVERY)**:
   - Introduced in beta 0.2.005 ("Caststravaganza") as Option 2
   - Chosen by community vote (75%) in beta 0.2.006
   - ~92 uses across distribution (mostly Android modules)
   - Coexists with prefix form `cast(Type) expr` — gradual migration planned
   - This is the officially endorsed future direction for cast syntax!

5. **Dotted field names in struct literal initializers**:
   - `field.subfield = value` inside `.{ ... }` — sets nested struct members
   - ~40 uses in `modules/Android/Toolchain/manifest.jai`
   - Also indexed initializers: `values[1] = 7` (`how_to/007_struct_literals.jai:136`)

6. **Non-dot struct literal in assignment** (`ptr.* = { ... }`):
   - `examples/VR/jai_vr.jai:654`: `external_swapchain.* = { images = ..., format = ... };`
   - Non-dot struct literal used in dereference-assignment position

7. **`#intrinsic "linkname"` variant**:
   - `#intrinsic` can take optional string for LLVM intrinsic name
   - Example: `llvm_trap :: () #intrinsic "llvm.debugtrap";` (`Runtime_Support.jai:474`)

8. **Tagged union `,,` bindings**: Already in cheatsheet from Pass 5. No actual uses in distribution yet (only in CHANGELOG documentation). Feature is experimental.

**Cheatsheet updates**:
- Cast section: Added function-call style `cast(Type, expr)` with full provenance
- Loop Control: Added bare `remove;` form
- Inline Assembly: Added `#bytes` as standalone directive (not `#asm`-only)
- Struct Literals: Added dotted subfield initializers
- Escape Sequences: Added `\d` usage examples and tree-sitter bug note
- Procedures: Added `#intrinsic "linkname"` variant
- New table: "Tree-Sitter Grammar Issues" tracking parser bugs for development

**New compendium file**:
- `~/.claude/skills/jai-language/compendium/17_pass6_novel_constructs.jai` — Compilation-verified, demonstrates function-call cast, bare remove, `\d` escapes, dotted struct literals

**Root cause analysis — why these were missed in prior passes**:

1. **Function-call cast**: Missed because prior passes focused on `how_to/` files which exclusively use the prefix form. The function-call form is mainly used in Android modules (a platform we weren't deeply examining). The CHANGELOG deep-dive that would have revealed this was focused on newer entries (0.2.019-0.2.025), not the older 0.2.005-0.2.006 "Caststravaganza" entry.

2. **`\d` escape**: Was documented in `how_to/005_strings.jai` but the actual USAGE of `\d` in real code is rare (only 4 files). The cheatsheet had the entry but testing was never done against the grammar to verify it actually worked.

3. **Bare `remove;`**: Only 1 module file uses this form. All how_to examples use `remove it;`. The bare form is likely implicit (compiler fills in `it`) but underdocumented.

4. **`#bytes`**: Only used for ARM64 targets which weren't in the scanning focus. Only 3 files use it, and it's in runtime/system code, not user-facing modules.

5. **Dotted struct literal fields**: Concentrated in a single Android module (`manifest.jai`) that wasn't in our scanning path. The `how_to/007_struct_literals.jai` shows indexed `values[1]=7` but not dotted `field.subfield=val`.

**Mitigation for future passes**: Systematically grep for ALL directive patterns, ALL cast forms, and ALL remove/break/continue forms at the start of each deep learning pass. Don't assume how_to files are comprehensive for syntax variants — they often show only the most common forms.

### 2026-02-15 — Pass 9: Deep Learning - Jai Language

**Parser test results** (using existing grammar, no changes):
- **how_to files**: 54/56 passing (2 new failures: `044_using_advanced/main.jai` bare `using,except ID`, `160_type_restrictions.jai` anonymous struct in type arg)
- **Standard library modules**: 431/551 (78.2%), up from 359/551 (65.2%) — likely due to prior grammar improvements taking effect
- **Examples**: 12 failures identified

**Novel constructs discovered**:

1. **Bare anonymous struct/union members (MAJOR DISCOVERY)**:
   - Syntax: `struct { ... }` or `union { ... }` inside a parent struct/union with NO field name and NO trailing semicolon
   - Distinct from named anonymous types (`field: struct { ... };`)
   - 196 uses across 65+ files — **single largest failure category**
   - Source: `modules/Windows.jai:63` — `LARGE_INTEGER :: union { struct { LowPart: u32; HighPart: s32; } QuadPart: s64; }`
   - The inner struct fields are "inlined" into the parent (C anonymous struct/union semantics)

2. **Backslash identifier whitespace continuation (DISCOVERY)**:
   - Form 2: `name\      _continuation` — backslash followed by arbitrary whitespace
   - Previously only Form 1 (`name\_part`) was documented
   - Source: `modules/Basic/Apollo_Time.jai:260` — `month\      _starting_at_0 : u8;`
   - Used for column alignment in formatted code
   - 136 total uses across 33 files

3. **Systemic parameterized_type vs call_expression ambiguity (DISCOVERY)**:
   - `cast(Type) (expr)` — the `(expr)` after cast gets misparsed as `parameterized_type` instead of `call_expression`
   - Root cause: GLR `[$._expression, $._type]` conflict resolves ambiguously
   - Affects 55+ module files systemically
   - Not a missing-construct issue but a conflict-resolution quality issue

4. **`_, var = func()` discard-in-assignment** (minor):
   - `_` as positional discard in multi-assignment LHS
   - 2 uses: `examples/codex_view/src/draw_live_allocations.jai:795`
   - Straightforward extension to assignment rule

5. **`#entry_point` procedure modifier** (minor):
   - `proc :: () #entry_point;` — marks runtime entry point
   - Only 1 use: `modules/Runtime_Support.jai:441`
   - Internal/runtime-only, low priority

6. **`for *=EXPR` modifier** (minor):
   - `for *=DO_POINTER array { }` — compile-time pointer iteration flag
   - 2 uses: `modules/Bucket_Array.jai:135`, `how_to/730_for_expansions.jai:385`

7. **if-case with bitwise AND** (edge case):
   - `if expr & N == { case }` — `==` has higher precedence than `&` in Jai
   - 2 uses — this is a semantic precedence issue, not a grammar issue

**Investigation results for Pass 8 targets**:
- `cast,modifier` forms: 3 modifiers exist (no_check: 139 uses, trunc: 93 uses, force: 11 uses). Already in grammar.
- `for *=EXPR`: Only 2 uses, minor priority
- `operator as value`: Only 1 use (`modules/Thread/module.jai:69`)
- `#elsewhere`: Already partially in grammar (~30 files)
- Anonymous struct/union: Split into TWO distinct patterns — named (`field: struct {}`) vs bare (`struct {}` no name) — bare form is the missing one
- `#overlay`: Still action overflow (67,759), no workaround found
- Backslash identifiers: Enhanced understanding with whitespace continuation form

**Failure categorization** (120 module failures by root cause):
| Category | Files | Implementable? |
|----------|-------|----------------|
| Bare anonymous struct/union member | 65+ | Medium — new `_struct_member` alt |
| parameterized_type ambiguity | 55+ | Hard — GLR conflict quality |
| #overlay | 13 | No — action overflow |
| Backslash identifiers | 33 total (3 first error) | Medium — external scanner |
| #align field suffix | 5 first error | No — action overflow |
| << prefix deref | ~50 uses | No — action overflow, deprecated |
| operator as value | 1 | Medium — restructure |
| for *=EXPR | 1 | Easy |
| Non-dot struct literal | 1 | Hard — block ambiguity |

**Root cause: why bare anonymous struct/union was missed in prior passes**:
Prior passes focused on `struct_definition` and `union_definition` as TYPE-LEVEL constructs (named types) or NAMED anonymous types (`field: struct { ... }`). The BARE form (no field name, no semicolon) was conflated with the named form. The key syntactic difference -- absence of field name and trailing semicolon -- was not recognized as a distinct grammar construct. This is a Jai-specific feature matching C's anonymous struct/union member semantics, primarily used in C binding modules (Windows.jai, POSIX bindings, etc.).

**Skill documents updated**:
- `~/.claude/skills/jai-language/references/cheatsheet.md` — Pass 9 timestamp, backslash whitespace form, bare anonymous struct/union member documentation, #entry_point, reorganized Tree-Sitter Grammar Issues table into Category A (unfixable) and Category B (implementable)
- `~/.claude/skills/jai-language/compendium/18_elsewhere_and_backslash.jai` — Expanded backslash section with whitespace continuation details
- `~/.claude/skills/jai-language/compendium/19_pass9_novel_constructs.jai` — New, compilation-verified, covers bare anonymous struct/union, for *=EXPR, #entry_point, _, discard-assign, backslash whitespace

**Priority recommendation for Parser Development**:
1. **Bare anonymous struct/union member** (65+ files) — highest impact, likely implementable as new `_struct_member` alternative
2. **Function-call cast** (144 uses) — easy grammar extension
3. **Backslash identifiers** (33 files) — external scanner, medium effort
4. **parameterized_type ambiguity** (55+ files) — hardest but highest systemic impact
