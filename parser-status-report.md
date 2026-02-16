# tree-sitter-jai Parser Status Report

Generated: 2026-02-15, after Pass 9 (commit 6a14b7d)

## Parser Vitals

| Metric | Value |
|--------|-------|
| Grammar definition | 1,435 lines (grammar.js) + 332 lines (scanner.c) |
| Named node types | 126 |
| Parser states | 39,362 (22,589 large / 57.4%) |
| GLR conflicts | 44 declared (53 lines incl. duplicates for braceless body) |
| Symbols / Tokens / Fields | 343 / 192 / 56 |
| Generated parser.c | 110.7 MB (~3.1M lines) |
| Generation time | ~4:47 |
| Action budget | 65,133 / 65,535 used (**99.4%** — 402 slots remaining) |
| Highlight query | 345 lines, 85 capture rules |

## Test Coverage

| Suite | Pass | Total | Rate |
|-------|------|-------|------|
| Corpus tests | 325 | 335 | 97.0% (10 skipped) |
| Highlight assertions | 383 | 383 | 100% |
| **how_to/** (tutorials) | **78** | **80** | **97.5%** |
| **examples/** (real programs) | **71** | **83** | **85.5%** |
| **modules/** (standard library) | **423** | **551** | **76.8%** |
| **Total real-world Jai** | **572** | **714** | **80.1%** |

## Cross-Grammar Comparison

| Grammar | Language | States | Large States | Parser.c | Conflicts | Scanner |
|---------|----------|--------|--------------|----------|-----------|---------|
| Go | Go | 1,442 | 29 (2%) | 1.5 MB | 8 | No |
| Zig | Zig | 1,836 | 933 (51%) | 5.6 MB | 6 | No |
| C | C | 2,015 | 455 (23%) | 3.7 MB | 17 | No |
| Rust | Rust | 3,825 | 1,064 (28%) | 6.3 MB | 9 | Yes |
| Odin | Odin | 3,955 | 1,022 (26%) | 8.0 MB | 6 | No |
| D | D | 8,061 | 3,241 (40%) | 23 MB | 42 | Yes |
| Swift | Swift | 9,028 | 1,918 (21%) | 18 MB | 19 | Yes |
| C++ | C++ | 11,551 | 3,721 (32%) | 24 MB | 39 | Yes |
| Haskell | Haskell | 12,862 | 2,378 (18%) | 19 MB | 0 | Yes |
| **Jai** | **Jai** | **39,362** | **22,589 (57%)** | **111 MB** | **44** | **Yes** |

## Analysis

**Jai is a significant outlier.** At 39,362 states it's 3.4x larger than C++ (the largest mainstream grammar) and 4.9x larger than D (the closest language peer). The parser.c at 111 MB is 4.6x larger than C++.

**Why so large?** Three compounding factors:

1. **Flat expression rule with 40 alternatives.** Every postfix operation (call, field, index, deref, struct/array literal) references `_expression` directly, creating ~8,000 states per postfix rule. In Zig's 3-level hierarchy, equivalent rules cost ~400 states each. But Jai's braceless body syntax (`if condition  statement;`) requires GLR ambiguity between binary and unary operators at the same expression level, which hierarchies eliminate.

2. **Braceless body parsing.** Jai allows `if x * x == 25  break;` without braces. This requires the parser to simultaneously explore whether `*` is binary multiplication (extending the condition) or unary dereference (starting the body). This demands GLR conflict declarations for every postfix continuation after conditions — a cost no reference grammar pays because other languages either require parenthesized conditions (C, D, Go) or braces (Rust).

3. **Action budget at 99.4%.** The 65,535 action entry limit (hard uint16_t ABI constraint) leaves only 402 slots. This prevents adding features that would fix known parse failures — `#overlay` needs 67,759, `#align` needs 78,465, `<<` needs 78,534. The grammar is essentially full.

**What's working well:**
- 97.5% of tutorial files parse clean — the grammar covers Jai's core syntax thoroughly
- 80.1% of all real-world Jai files parse without errors
- 100% of highlight assertions pass — editor syntax highlighting is solid
- External scanner handles 5 context-sensitive tokens (nested comments, here-strings, asm blocks, backslash identifiers, trailing-dot floats)

**What's not:**
- 65 module files (~53% of all failures) fail on anonymous struct/union as bare struct members — a C interop pattern heavily used in Windows/POSIX bindings. Potentially fixable as a `_struct_member` alternative without state explosion.
- 13 files fail on parenthesized expression/type ambiguity — `cast(T)(func(args))` misparses `func(args)` as a type
- 12 files fail on `#overlay` (action overflow, blocked)
- The remaining ~38 failures are spread across ~10 patterns, most blocked by action overflow

**The ceiling without structural changes** is roughly 82-85% — fixing the implementable patterns (bare anonymous struct, `_` discard, `name:,` captures, minor quick wins) could rescue ~20-30 files. Breaking past 85% requires either solving the action budget crisis or accepting that C-interop-heavy modules will always have parse errors.

## Failure Breakdown (128 failing module files)

| Rank | Pattern | Count | Fixable? |
|------|---------|-------|----------|
| 1 | Bare anonymous struct/union member | ~65 | Likely (as _struct_member) |
| 2 | Parenthesized expression/type ambiguity | ~13 | Hard (GLR resolution) |
| 3 | `#overlay` directive | ~12 | No (action overflow) |
| 4 | If condition boundary / paren-call ambiguity | ~9 | Hard |
| 5 | `#align N` on variable/struct field | ~5 | No (action overflow) |
| 6 | Backslash identifiers (residual) | ~3 | Needs scanner work |
| 7 | `$T/.[types]` polymorphic constraint | ~2 | No (spread conflict) |
| 8 | `if expr & val == { case }` | ~2 | No (precedence) |
| 9 | `<<` prefix dereference | ~2 | No (action overflow, deprecated) |
| 10 | Other (1 each) | ~6 | Mixed |

## Proven Dead Ends

- **3-level expression hierarchy**: Breaks braceless body parsing. GLR ambiguity between binary/unary operators is eliminated by the hierarchy. No known fix. (Pass 7, Pass 9)
- **D-style hierarchy**: Breaks named argument / field initializer parsing via assignment_expression. (Pass 4)
- **`token(choice(...))` on `repeat()`ed rules**: Counterproductive — increases action count. (Pass 2)
- **Private sub-rules for grouping**: Zero impact — parser expands transitively. (Pass 3)

## Promising Untested Approaches

- **Restricted postfix operand**: Keep flat `_expression` but create `_postfix_operand` subset rule referenced only by postfix operations. Preserves GLR conflicts while reducing postfix state fan-out.
- **Bare anonymous struct/union as `_struct_member`**: Direct struct/union body as struct member, not through `_type` or `_expression`. May avoid state explosion entirely.
- **`prec.dynamic(-1)` on `parameterized_type`**: Penalize type interpretation of `identifier(args)` in expression contexts. With `prec.dynamic(1)` boost in `_type` to preserve correct behavior in type annotation positions.
