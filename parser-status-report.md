# tree-sitter-jai Parser Status Report

## Revision History

| Date | Branch | Commit | Summary |
|------|--------|--------|---------|
| 2026-02-15 | `jim/the-collapse` | `6a14b7d` | Pass 9 — original 39K-state grammar, 78/80 how_to |
| 2026-02-16 | `jim/target-editors` | `390fdb0` | Editor-first rebuild — 18K states, 69/80 how_to. **Project conclusion.** |
| 2026-05-31 | `master` | `92a9251` | Consolidated to `master` and published to github.com/corruptmemory/tree-sitter-jai. Metrics re-verified against tree-sitter 0.26.5: 18,448 states, 69/80 how_to (86.25%), 9/9 highlight tests (148 assertions). |

> The `jim/*` branches above are historical development-era labels; the published history lives entirely on `master`.

---

## Current Parser Vitals (master)

| Metric | Value | Budget/Target |
|--------|-------|---------------|
| Grammar definition | 860 lines (grammar.js) + 332 lines (scanner.c) | — |
| Parser states | 18,448 (10,719 large / 58.1%) | ≤15,000 |
| GLR conflicts | 77 declared (44 unnecessary) | — |
| Symbols / Tokens / Fields | 276 / 163 / 36 | — |
| External tokens | 6 | — |
| `_expression` alternatives | 57 | — |
| Generated parser.c | 49 MB (1.34M lines) | — |
| Generation time | 74s | ≤60s |
| Highlight query | queries/highlights.scm | — |

## Test Coverage

| Suite | Pass | Total | Rate |
|-------|------|-------|------|
| Highlight tests | 9 | 9 | 100% (148 assertions) |
| **how_to/** (tutorials) | **69** | **80** | **86.25%** |
| Corpus tests | — | — | Not yet written for this branch |

### Remaining how_to Failures (11 files)

| File | Line | Issue | Category |
|------|------|-------|----------|
| 010_calling_procedures | 376 | Named return defaults | ACTION OVERFLOW (hard limit) |
| 025_ifx | 187 | Braceless ifx without `then` | Braceless body edge case |
| 027_if_case | 235 | Complex function ptr type in case | Parenthesized return type |
| 044_using_advanced/main | 129 | `using,except` bare identifier | Known limitation |
| 110_polymorphic_arguments | 194 | Trailing `;` after if block `};` | Statement termination |
| 160_type_restrictions | 248 | Anonymous struct in type arg | State explosion risk |
| 250_how_parameters_are_passed | 139 | Parenthesized return type `-> (int, T)` | Conflicts with procedure_type |
| 470.../first | 104 | `if has_note(header, "RunWhenReady")` | Multi-arg call in if |
| 470.../target | 97 | `if is_subclass_of(it, "Entity")` | Multi-arg call in if |
| 600_insert | 393 | `#insert #run () -> string { }` | Insert + run + lambda |
| 730_for_expansions | 362 | `for-loop <=EXPR` modifier | ACTION OVERFLOW (hard limit) |

### Failure Categories

- **Hard-blocked by action overflow (2):** 010, 730 — hit the 65,535 action table limit
- **Known structural limitations (2):** 044, 160 — would require major grammar restructuring
- **Multi-arg call in braceless if (2):** 470/first, 470/target — tree-sitter resolves statically, picks wrong path
- **Other medium-difficulty (5):** 025, 027, 110, 250, 600 — various edge cases

---

## Cross-Grammar Comparison (Measured)

All values measured from reference grammars cloned in `reference-grammars/` using tree-sitter v0.26.5, on the same machine.

### Parser Size and Complexity

| Grammar | States | Expr Alts | States/Alt | Conflicts | parser.c |
|---------|-------:|----------:|-----------:|----------:|---------:|
| Go | 1,442 | 36 | 40 | 8 | 1.4 MB |
| Java | 1,385 | 57 | 24 | 13 | 2.4 MB |
| JavaScript | 1,870 | 103 | 18 | 23 | 2.7 MB |
| Zig | 1,836 | 90 | 20 | 7 | 5.5 MB |
| C | 2,015 | 62 | 32 | 17 | 3.6 MB |
| Python | 2,788 | 84 | 33 | 9 | 3.2 MB |
| Rust | 3,825 | 98 | 39 | 9 | 6.2 MB |
| Odin | 3,955 | 38 | 104 | 6 | 7.9 MB |
| TypeScript | 5,986 | — | — | 23 | 8.3 MB |
| Ruby | 5,989 | 69 | 86 | 0 | 14.5 MB |
| Elixir | 7,001 | 57 | 122 | 5 | 12.6 MB |
| D | 8,061 | 200 | 40 | 42 | 22 MB |
| Swift | 9,028 | 132 | 68 | 34 | 17.3 MB |
| C++ | 11,551 | 64 | 180 | 41 | 23.7 MB |
| Haskell | 12,862 | — | — | 0 | 18.9 MB |
| **Jai (ours)** | **18,448** | **57** | **323** | **77** | **49 MB** |

### Generation Time

| Grammar | States | Gen Time | Seconds/1K States |
|---------|-------:|---------:|-------------------:|
| Go | 1,442 | 0.5s | 0.3 |
| Python | 2,788 | 0.6s | 0.2 |
| Java | 1,385 | 1.1s | 0.8 |
| JavaScript | 1,870 | 1.1s | 0.6 |
| C | 2,015 | 1.3s | 0.6 |
| Elixir | 7,001 | 2.7s | 0.4 |
| Rust | 3,825 | 2.7s | 0.7 |
| Swift | 9,028 | 4.0s | 0.4 |
| Odin | 3,955 | 4.8s | 1.2 |
| Zig | 1,836 | 9.7s | 5.3 |
| D | 8,061 | 17.2s | 2.1 |
| Ruby | 5,989 | 21.4s | 3.6 |
| C++ | 11,551 | 33.9s | 2.9 |
| **Jai (ours)** | **18,448** | **74s** | **4.0** |

### Key Observations

**States/Alt ratio is the critical metric.** Our grammar generates **323 states per expression alternative** — an extreme outlier. The median across other grammars is ~40. Even C++ (the most complex mainstream grammar) only reaches 180. JavaScript manages 103 expression alternatives with only 18 states each.

**57 expression alternatives is not the problem.** Java has the exact same count (57) and produces 1,385 states. D has 200 alternatives and only 8,061 states. The raw alternative count doesn't explain our state explosion — the interaction patterns between those alternatives do.

**77 declared conflicts is nearly double the next highest** (D at 42, C++ at 41). Of our 77, 44 are marked "unnecessary" by tree-sitter — meaning the parser generator resolves them statically and the declarations have no effect. This is symptomatic of a grammar that's fighting the parser generator.

**We are 2.2x C++ on every axis:** 2.2x states, 2.2x generation time, 2.1x parser size. C++ is the only grammar in the same general category, and we substantially exceed it.

---

## Prior Grammar Comparison (jim/the-collapse vs jim/target-editors)

| Metric | Pass 9 (the-collapse) | Editor Rebuild (target-editors) | Change |
|--------|----------------------:|--------------------------------:|-------:|
| States | 39,362 | 18,448 | -53% |
| Large states | 22,589 | 10,719 | -53% |
| parser.c | 111 MB | 49 MB | -56% |
| Gen time | ~4:47 | ~1:14 | -74% |
| grammar.js | 1,435 lines | 860 lines | -40% |
| Conflicts | 44 | 77 | +75% |
| Action budget used | 99.4% | N/A (below overflow) | — |
| how_to pass rate | 78/80 (97.5%) | 69/80 (86.25%) | -11 files |
| Highlight tests | 383 assertions | 148 assertions | different test suite |

The editor-first rebuild halved the parser size but lost 9 how_to files and nearly doubled the conflict count. The action budget is no longer at the hard limit (the original grammar had only 402 actions remaining), but the state count still exceeds the 15,000 target by 23%.

---

## Root Cause Analysis: Why Jai Defeats Tree-Sitter

### The Braceless Body Problem

Jai allows control flow without braces or delimiters:

```jai
if x * x == 25  break;        // braceless if
for array  if it > 0  print("%\n", it);  // nested braceless
```

This creates an ambiguity at every token that could be **both** a binary operator (extending the condition) **and** a unary/prefix operator (starting the body):

| Token | Binary meaning (extends condition) | Unary meaning (starts body) |
|-------|------------------------------------|-----------------------------|
| `*` | multiply | dereference |
| `-` | subtract | negate |
| `(` | function call | parenthesized expr / lambda |
| `.` | field access | `.{` struct literal |
| `[` | index | array literal |

At each of these tokens, the LR(1) parser must decide: shift (extend condition) or reduce (complete condition, start body). This is a classic shift/reduce conflict requiring GLR forking.

The cost compounds: each ambiguous token × each braceless-body statement type (`if`, `for`, `while`, `static_if`) × interaction with unary expressions = dozens of GLR conflict declarations. This combinatorial explosion is what inflates our states/alt ratio from ~40 (normal for a language grammar) to 323.

**No other language in the comparison set has this property.** Other languages either:
- Require parenthesized conditions: C, C++, D, Go, Java → `if (condition) body`
- Require braces: Rust → `if condition { body }`
- Use indentation: Python → whitespace delimits the body
- Use keywords: Elixir → `if condition do body end`

Jai's braceless bodies with no delimiter are unique among the surveyed languages and fundamentally hostile to LR parsing.

### The Multi-Argument Call Bug (Unsolved)

A concrete example of the framework's limits: `if func(a, b) { body }` fails to parse when all arguments are identifiers. The parser sees `(a, b)` as potential lambda parameters `(x, y) => ...` instead of call arguments.

Attempted fixes that all failed:
1. `[$.argument_list, $.lambda_expression]` conflict declaration — marked "unnecessary"
2. `prec(PREC.CALL)` on `argument_list` — no effect
3. `[$.if_statement, $.call_expression]` 2-way conflicts — no effect

Tree-sitter resolves the ambiguity statically (not via GLR) because it can determine a "winner" based on precedence. But it picks the wrong winner, and there's no mechanism to override that choice. The lambda's `prec.right(PREC.ASSIGN)` (precedence 1) on `(id, id)` beats `argument_list`'s default precedence (0), and the static resolution is final.

This is not a bug in tree-sitter — it's working as designed. The framework simply cannot express "prefer call arguments over lambda parameters when inside an if-condition" because that requires contextual disambiguation that LR parsing doesn't support.

### The Expression Hierarchy Dead End

A 3-level expression hierarchy (as used by Zig, Go, and others) would dramatically reduce states. But it's incompatible with braceless bodies:

- Hierarchy: `_expression` → `_postfix_expression` → `_primary_expression`
- At the `*` token after a condition, the hierarchy resolves `*` deterministically to `unary_expression` at the `_postfix_expression` level before `_expression` can consider `binary_expression`
- The GLR ambiguity that braceless bodies require is eliminated by design

This was tested in Pass 9 and confirmed as a dead end. Moving `unary_expression` back to `_expression` to restore the ambiguity causes ACTION OVERFLOW.

---

## External Landscape

### Other tree-sitter-jai Attempts

| Project | Author | Status | Outcome |
|---------|--------|--------|---------|
| [SogoCZE/tree-sitter-jai](https://github.com/SogoCZE/tree-sitter-jai) | Patrik Smělý | 3 commits, abandoned | Author built a handwritten parser ([jai_parser](https://github.com/SogoCZE/jai_parser)) in Jai instead |
| [Pyromuffin/tree-sitter-jai](https://github.com/Pyromuffin/tree-sitter-jai) | Pyromuffin | 29 commits, stalled since 2022 | No README, no documentation |
| This project | corruptmemory | 69/80 how_to (86%), 18K states | Furthest known attempt; hitting fundamental LR limits |

### How Jai Tooling Actually Works

The Jai ecosystem has converged on **handwritten parsers**:

- **Jai compiler**: Hand-rolled recursive descent (by Jonathan Blow), arbitrary lookahead
- **Jails LSP**: Uses [jai_parser](https://github.com/SogoCZE/jai_parser), a handwritten parser in Jai itself
- **GitHub Linguist**: Uses a TextMate grammar (originally from [onelivesleft/the-language](https://github.com/onelivesleft/the-language)) vendored via the Jails repo ([PR #7202](https://github.com/github-linguist/linguist/pull/7202))
- **Emacs jai-mode**: Regex-based highlighting (no structural parsing)
- **Sublime JaiTools**: TextMate grammar

No production Jai tool uses a generated parser. The language's design requires contextual disambiguation (arbitrary lookahead at condition/body boundaries) that generated LR parsers cannot provide efficiently.

---

## Conclusion

The tree-sitter-jai project has reached a fundamental dead end. The grammar achieves 86% coverage of tutorial files and produces usable syntax highlighting, but:

1. **State count (18,448) exceeds the 15K target by 23%** and is 60% larger than C++, the largest mainstream tree-sitter grammar
2. **The braceless body problem is irreducible** — it requires GLR conflicts that inflate the parser combinatorially, and no expression hierarchy can help because hierarchies eliminate the very ambiguity that braceless bodies need
3. **Static conflict resolution defeats workarounds** — tree-sitter resolves many ambiguities statically and picks wrong paths (e.g., the multi-arg call bug), with no override mechanism
4. **Every other tree-sitter-jai attempt has been abandoned** — the author of the most serious attempt (SogoCZE) switched to a handwritten parser

The remaining 11 failing files include 2 that are hard-blocked by the action table limit, 2 that are blocked by the multi-arg call static resolution bug, and several others that would require structural changes likely to blow the state budget further.

**Recommendation:** For Jai editor support requiring structural parsing (code navigation, refactoring, semantic highlighting), a handwritten parser is the appropriate tool. Tree-sitter grammars can still provide basic syntax highlighting via approximate parsing (accepting over precise), but cannot achieve the coverage and correctness needed for a production-quality parser for this language.

---

## Proven Dead Ends (Complete List)

- **3-level expression hierarchy**: Breaks braceless body parsing. GLR ambiguity between binary/unary operators is eliminated by the hierarchy. No known fix. (Pass 7, Pass 9)
- **D-style hierarchy**: Breaks named argument / field initializer parsing via assignment_expression. (Pass 4)
- **`token(choice(...))` on `repeat()`ed rules**: Counterproductive — increases action count. (Pass 2)
- **Private sub-rules for grouping**: Zero impact — parser expands transitively. (Pass 3)
- **Consolidation without `token()`**: Counterproductive. (Pass 3)
- **D-style restricted postfix**: Breaks `identifier = expr` conflict resolution.
- **`procedure_type` requiring `->` or modifier**: Breaks bare procedure types like `(x: int, y: float)` used as struct field types. Caused 3 regressions.
- **Parenthesized return type `-> (T1, T2)`**: Conflicts irreconcilably with `procedure_type` matching `(T1, T2)`. GLR conflicts reported as "unnecessary".
- **`[$.argument_list, $.lambda_expression]` conflict**: Reported as "unnecessary" — tree-sitter resolves statically.
- **`[$.if_statement, $.call_expression]` 2-way conflict**: Reported as "unnecessary".
- **`prec(PREC.CALL)` on `argument_list`**: No effect on static resolution of multi-arg calls in if-conditions.
