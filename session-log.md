# Session Log

Historical record of grammar development passes, experiments, and findings.
Extracted from CLAUDE.md to keep the active strategy document lean.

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

### 2026-02-15 — Passes 2-7

Detailed entries for Passes 2-7 are preserved in full below. Summary of progression:

| Pass | States | Conflicts | how_to | modules | Key Changes |
|------|--------|-----------|--------|---------|-------------|
| 2 | 40,070 | 42 | 78/80 | 359/551 (65%) | Tagged unions, #code,null, #elsewhere procs |
| 3 | 38,899 | 42 | 78/80 | 390/551 (71%) | Backslash identifiers, xx modifiers, backtick |
| 4 | 39,630 | 42 | 78/80 | 392/551 (71%) | // in strings fix, #foreign link_name |
| 5 | 38,448 | 45 | 78/80 | 424/551 (77%) | enum in _type, #no_aoc, named returns |
| 6 | 39,196 | 46 | 79/80 | 425/551 (77%) | != fix, procedure_type prec.dynamic |
| 7 | 39,234 | 42 | 79/80 | 425/551 (77%) | Expression hierarchy experiment (reverted) |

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

### 2026-02-15 — Pass 7: Parser Development (Phases 2-3)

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
- With `_unary_expression` inlined: 5:11 gen, 38,992 states — **all 324 tests pass**
- **Net**: 14% faster generation, 2.6% fewer states, parser size slightly larger, no regressions

### 2026-02-15 — Pass 6: Parser Development (partial)

**Grammar changes implemented**:

| Feature | States Impact | Files Fixed | Key |
|---------|--------------|-------------|-----|
| `prec.dynamic(-1)` on bare `procedure_type` | **-848** | +3 examples | Fixes parenthesized_type parsing |
| `!=` GLR conflict declarations | **+0** | 22+ files | Critical: `!=` was completely broken |
| Trailing-dot float external scanner | +0 | ~1 | `2340.` syntax, disambiguated from `..` |

**Critical discovery: `!=` operator was broken in ALL contexts**:
- `x := a != b;` produced `ERROR` at the `!` character
- Root cause: Tree-sitter's lexer is context-sensitive; when `!` (unary NOT) was the only valid token in the parse state, the lexer matched `!` instead of `!=`
- Fix: 4 "unnecessary" GLR conflict declarations. Despite tree-sitter reporting these as "unnecessary conflicts", they ARE required for correct `!=` tokenization

### 2026-02-15 — Pass 5: Parser Development & Testing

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

### 2026-02-15 — Pass 4: Parser Development

**Phase 1 (implemented)**: `//` in string literals fix, `#add_context :: constant`, `#if then stmt`, `#foreign lib "link_name"`
**Phase 2 (reverted)**: D-style expression hierarchy — 9.3% state reduction but 16 test failures from `identifier = expr` conflicts

### 2026-02-15 — Pass 3: Parser Development

**Implemented**: `xx,trunc`/`xx,force`, `#procedure_name()`, `#elsewhere` on variable decls, backslash identifiers (external scanner), backtick return, here-string fixes
**State count DECREASED**: 40,070 → 38,899 (-1,171) despite adding features

### 2026-02-14 — Pass 2: Parser Development

**Implemented**: Tagged union tag, `#code,null`, `#library,no_static_library`, `#elsewhere` in procedures, trailing comma in params
**Action budget discovery**: Within ~50 entries of 65,535 limit

### 2026-02-14 — Phase 3.4: Initial Module Source Feeding

First systematic test against modules. Grammar changes: `<<<`/`>>>` rotate operators, `push_context,defer_pop`, `#no_abc`/`#no_aoc` loop-body directives.
Modules: 359/551 (65.2%), up from 314/551 (57%).

### Deep Learning Entries (Passes 2-9)

Detailed Deep Learning entries for each pass documented discoveries of novel Jai constructs, tree-sitter optimization techniques, and root cause analyses. Key discoveries across all passes:

- **Pass 2**: CHANGELOG-driven discovery (tagged unions, `#elsewhere`, deprecations)
- **Pass 4 (Jai)**: `#run -> Type {}`, `using Name :: #import`, `#type` combinations
- **Pass 4 (TS)**: `//` in string literals root cause, D grammar hierarchy analysis, action overflow strategies
- **Pass 5**: Named return captures (`name=,`/`name:,`), `#Context` type, `@selector(name:)`
- **Pass 6**: `\d` escape bug, function-call cast `cast(Type, expr)`, `#bytes` directive, bare `remove;`
- **Pass 9 (Jai)**: Bare anonymous struct/union members (65+ files), backslash whitespace continuation
- **Pass 9 (TS)**: Per-rule state profiling (postfix ops ~8K states each), 65,535 action limit confirmed as hard ABI constraint

### Proven Dead Ends (from experiments)

- **3-level expression hierarchy**: Breaks braceless body parsing. GLR ambiguity between binary/unary operators is eliminated by the hierarchy. No known fix. (Pass 7, Pass 9)
- **D-style hierarchy**: Breaks named argument / field initializer parsing via assignment_expression. (Pass 4)
- **`token(choice(...))` on `repeat()`ed rules**: Counterproductive — increases action count. (Pass 2)
- **Private sub-rules for grouping**: Zero impact — parser expands transitively. (Pass 3)
- **Removing type/expression overlap**: Removing `type_variant`/`procedure_type` from `_expression` causes action OVERFLOW. (Pass 5)

### Generation Time Experiment Results (all passes)

| # | Approach | Alternatives | Time | States | Size |
|---|---------|-------------|------|--------|------|
| Baseline | — | 49 | 6:00 | 36,287 | 102MB |
| 3 | Remove 22 rare alternatives | 27 | **0:58** | 13,827 | 28MB |
| 8 | `token(choice(...))` for constants | 44 | **4:30** | 36,835 | 98MB |
| 9 | token() + consolidated builtins | 39 | **4:27** | 36,735 | 95MB |
| 10 | D-style `_unary_expr` (inlined) | 39 (5+34) | 6:01 | 35,937 | 108MB |
| 12 | 3-level hierarchy (no inline) | 3 levels | 4:35 | 38,357 | 107MB |
| 13 | 3-level hierarchy + inline | 3 levels | 5:11 | 38,992 | 109MB |

**Key finding from experiment #3**: Dropping to 27 alternatives yields 0:58 generation and 13,827 states. This is the strongest evidence that alternative count is the primary cost driver.
