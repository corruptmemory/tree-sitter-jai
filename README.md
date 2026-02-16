# tree-sitter-jai

An experimental [tree-sitter](https://tree-sitter.github.io) grammar for the [Jai](https://jai.community/) programming language.

**Status: Concluded.** This project reached 86% coverage of the Jai compiler's tutorial files (69/80) but hit fundamental limitations in tree-sitter's LR(1)+GLR parsing framework. This README documents what was learned so others don't have to rediscover it.

## What Works

- **Syntax highlighting** for most Jai constructs (declarations, procedures, structs, enums, control flow, directives, operators, literals, attributes)
- **9 highlight test files** with 148 assertions, all passing
- **86% of the compiler's how_to/ tutorial files** parse without errors
- External scanner handles nested block comments, here-strings, `#asm` blocks, backslash identifiers, and trailing-dot floats

## What Doesn't Work (and Why)

### The Braceless Body Problem

Jai allows control flow without braces or delimiters:

```jai
if x * x == 25  break;
for array  if it > 0  print("%\n", it);
```

This is the core problem. An LR(1) parser must decide at every ambiguous token whether to extend the condition or start the body:

```
if a * b  something;
     ^
     Is * binary multiply (extending condition)?
     Or unary dereference (starting the body)?
```

Tree-sitter handles this via GLR (parallel parse paths), but the cost is combinatorial: every ambiguous token (`*`, `-`, `(`, `.`, `[`) crossed with every braceless-body statement type (`if`, `for`, `while`, `static_if`) crossed with unary expression interactions produces dozens of conflict declarations. This inflates the parser to **18,448 states** -- larger than any mainstream tree-sitter grammar including C++.

### Why Not Use an Expression Hierarchy?

Other tree-sitter grammars (Go, Zig, C) use 2-3 level expression hierarchies to keep states low. We tried this. It's a dead end for Jai because:

- The hierarchy resolves `*` deterministically to `unary_expression` at the postfix level *before* the expression level can consider `binary_expression`
- This eliminates the GLR ambiguity that braceless bodies require
- Moving unary back to the expression level causes action table overflow

### Static Resolution Defeats Workarounds

Tree-sitter sometimes resolves ambiguities statically rather than using GLR, and picks the wrong path. For example, `if func(a, b) { body }` fails when all arguments are identifiers because the parser sees `(a, b)` as lambda parameters instead of call arguments. No combination of conflict declarations, precedence annotations, or restructuring fixes this -- tree-sitter's static resolution is final and not overridable.

## Measured Comparison

All values measured from grammars cloned in `reference-grammars/` using tree-sitter v0.26.5.

| Grammar | States | Gen Time | parser.c | States/Expr Alt |
|---------|-------:|---------:|---------:|----------------:|
| Go | 1,442 | 0.5s | 1.4 MB | 40 |
| Java | 1,385 | 1.1s | 2.4 MB | 24 |
| JavaScript | 1,870 | 1.1s | 2.7 MB | 18 |
| Rust | 3,825 | 2.7s | 6.2 MB | 39 |
| Odin | 3,955 | 4.8s | 7.9 MB | 104 |
| D | 8,061 | 17s | 22 MB | 40 |
| Swift | 9,028 | 4.0s | 17.3 MB | 68 |
| C++ | 11,551 | 34s | 23.7 MB | 180 |
| **Jai (this)** | **18,448** | **74s** | **49 MB** | **323** |

The "States/Expr Alt" ratio is the telling metric. Most grammars generate ~20-40 states per expression alternative. C++ reaches 180. Jai hits **323** -- the braceless body conflicts multiply state count far beyond what the grammar's complexity would otherwise produce.

## The Jai Ecosystem Has Converged on Handwritten Parsers

| Tool | Parser Type |
|------|------------|
| Jai compiler | Hand-rolled recursive descent (Jonathan Blow) |
| [Jails LSP](https://github.com/SogoCZE/Jails) | [Handwritten parser in Jai](https://github.com/SogoCZE/jai_parser) |
| GitHub Linguist | TextMate grammar ([onelivesleft/the-language](https://github.com/onelivesleft/the-language)) vendored via Jails repo |
| [SogoCZE/tree-sitter-jai](https://github.com/SogoCZE/tree-sitter-jai) | 3 commits, abandoned |
| [Pyromuffin/tree-sitter-jai](https://github.com/Pyromuffin/tree-sitter-jai) | 29 commits, stalled since 2022 |

The author of the Jails LSP (SogoCZE) started a tree-sitter grammar, abandoned it after 3 commits, and built a handwritten parser instead. This project is likely the furthest anyone has pushed a tree-sitter grammar for Jai, and it confirms the same conclusion: Jai's syntax requires contextual disambiguation (arbitrary lookahead at condition/body boundaries) that LR parsing cannot provide efficiently.

## Proven Dead Ends

If you're considering building a tree-sitter grammar for Jai, these approaches have been tested and confirmed non-viable:

| Approach | Why It Fails |
|----------|-------------|
| 2-3 level expression hierarchy | Eliminates GLR ambiguity needed for braceless bodies |
| `token(choice(...))` on repeated rules | Counterproductive -- increases action count |
| Private sub-rules for grouping | Zero impact -- parser expands transitively |
| Consolidation without `token()` | Counterproductive |
| Restricted postfix (D-style) | Breaks `identifier = expr` conflict resolution |
| `procedure_type` requiring `->` or modifier | Breaks bare proc types in struct fields |
| Parenthesized return type `-> (T1, T2)` | Irreconcilable conflict with `procedure_type` |
| Conflict declarations for multi-arg calls | Tree-sitter marks them "unnecessary", resolves statically wrong |

## Repository Structure

- **grammar.js** -- Tree-sitter grammar definition (860 lines)
- **src/scanner.c** -- External scanner for context-sensitive tokens (332 lines)
- **queries/highlights.scm** -- Syntax highlighting queries
- **test/highlight/** -- 9 highlight test files (148 assertions)
- **parser-status-report.md** -- Detailed metrics, cross-grammar comparison, and root cause analysis
- **session-log.md** -- Historical record of 9 development passes
- **reference-grammars/** -- 17 cloned tree-sitter grammars used for comparison

## Building

Requires tree-sitter CLI (tested with v0.26.5):

```bash
# Generate parser
tree-sitter generate    # ~74 seconds

# Run tests
tree-sitter test        # 9 highlight tests, 148 assertions

# Parse a file
tree-sitter parse path/to/file.jai
```

## License

MIT
