# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

tree-sitter-jai is a [tree-sitter](https://tree-sitter.github.io) grammar for the Jai programming language. It generates an incremental parser used for syntax highlighting, code navigation, and structured editing in editors and tools.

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
- Known state explosion: `struct_definition` or `enum_definition` in `_expression`/`_type` contexts
- **Parse table limit**: Max 65535 state IDs. Current grammar at STATE_COUNT=40,044 with 42 GLR conflicts (108MB parser.c).
  - **Expression alternative reduction** (Phase 3): Consolidated `_expression` from 49→39 alternatives. The `token(choice(...))` technique reduced generation time from ~6 min to ~4.5 min (25% improvement). See "Expression Consolidation" section below.
  - **Conflict reduction** (Phase 3): Removed 9 conflicts (52→43) by reverting comma-less for modifiers (-5) and simplifying using_filter_args to parenthesized-only (-4). This reduced parser.c from 117MB to 103MB (12%).
  - **Phase 3.4 additions** (+3,309 states): Added `<<<`/`>>>` rotate operators, `push_context,defer_pop`, `#no_abc`/`#no_aoc` loop-body directives.
  - **Still blocked** (exceed 65535 action limit or require conflict changes): `<<` prefix dereference (78,534 actions), `#overlay` struct directive (67,759 actions), `#align` field suffix (78,465 actions), `operator_name` in `scoped_identifier`, `$T/.[types]` polymorphic constraint, backslash in identifiers, anonymous struct/enum in type positions.

## Architecture

- **grammar.js** — The entire language grammar definition using tree-sitter's JavaScript DSL (ESM). This is the primary source file. All parser rules, precedence levels, conflicts, and token definitions live here.
- **src/scanner.c** — External scanner for context-sensitive tokens:
  1. **BLOCK_COMMENT**: Nested `/* */` with depth tracking
  2. **HERE_STRING_BODY**: `#string DELIM...DELIM` here-strings with delimiter matching; supports indented delimiters and `,modifier` flags
  3. **ASM_BODY**: `#asm { ... }` inline assembly blocks consumed as opaque tokens (brace-matched, respects comments and strings)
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
[$._statement, $.for_statement],
```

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

Handles three token types:
1. **BLOCK_COMMENT**: Tracks nesting depth so `/* /* nested */ */` parses correctly.
2. **HERE_STRING_BODY**: After `#string` + optional `,modifier` in grammar.js, the scanner reads the delimiter, then scans until it finds the same delimiter at the start of a line (allowing indentation). Returns `false` if it sees `,` (letting the grammar consume the modifier first).
3. **ASM_BODY**: After `#asm [features]` in grammar.js, the scanner consumes `{ ... }` as an opaque token, tracking brace depth and respecting comments/strings inside.

## Jai Language Reference

The Jai compiler distribution at `~/jai/jai/` contains the authoritative language reference:
- **how_to/** — 80 `.jai` files across subdirectories covering all language features. Primary test corpus. Must be tested **recursively** (`find ... -name "*.jai"`), not just top-level.
- **examples/** — 9 real-world example programs
- **modules/** — 551 standard library module files with production Jai code

## Testing Status

- **Test corpus**: 294 tests passing (10 skipped) across 11 files: advanced_features, control_flow, declarations, directives, enums, expressions, milestones, modules_and_imports, procedures, structs, types
- **Highlight tests**: 4 files — basics.jai (38), advanced.jai (27), milestones.jai (57), comprehensive.jai (261) — **383 assertions total**
- **how_to files**: **56/56** parsing clean — 100%
- **Standard library modules**: **65.2%** parsing clean (359/551)
  - Improved from 57% (314/551) via: rotate operators (`<<<`/`>>>`), `push_context,defer_pop`, `#no_abc`/`#no_aoc` loop directives
  - Top error patterns (unfixable by file count): anonymous union/struct inline (~24), `#elsewhere` (~14), backslash identifiers (~12), `#overlay` (action overflow, ~12), `<<` prefix dereference (action overflow), `#align` field suffix (action overflow)

## Development Workflow Protocol

**Follow the attack strategy in `attack-strategy.md`.** The phases are:

1. **Deep Jai Knowledge** (Step 1) — Build comprehensive Jai language skill from distribution source, cheatsheet, and compendium. Every construct must be documented.
2. **Deep Tree-Sitter Knowledge** (Step 2) — Study tree-sitter docs, reference grammars, known issues. Build skill and CLAUDE.md.
3. **Apply Knowledge to Grammar** (Step 3) — Has 4 sub-steps:
   1. **Speculative tests first** — Write comprehensive corpus tests derived from Jai skill knowledge. Mark failing ones `:skip`. Do NOT pipe Jai source files until this is done.
   2. **Deep think on restructuring** — Analyze grammar bottlenecks with full knowledge base.
   3. **Get tests passing** — Fix grammar to pass skipped tests, or document as unfixable.
   4. **Feed sample Jai source** — Parse how_to/ and modules/ files.

**Critical feedback loop**: If Step 3.4 (feeding Jai source) reveals syntax constructs NOT already in the test suite, this is a **clear signal that Step 1 was incomplete**. STOP parser work immediately. Go back to Deep Jai Knowledge, understand how/why the construct was missed, re-examine all source material, expand the cheatsheet and compendium, then return to Step 3.

The speculative test suite must be comprehensive enough that real Jai source introduces NO surprises.

## Known Limitations

- **Anonymous struct/enum in type argument position**: `Blentity(struct {...})` causes parser state explosion. Cannot add `struct_definition` or `union_definition` to `_expression` or `_type` contexts.
- **Parser generation time**: ~6 minutes for full generation due to 108MB parser.c (40,044 states)
- **Parse table action limit**: Max 65,535 actions per state. Current: 40,044 states with 42 GLR conflicts.
- **`<<` prefix dereference**: `<<ptr` equivalent to `ptr.*`. Adding as unary operator causes 78,534 actions (exceeds 65,535 limit). Cannot implement without fundamental restructuring.
- **`#overlay` struct directive**: Aliases field over another's memory. Adding to `_struct_member` causes 67,759 actions overflow.
- **`#align N` field suffix**: Adding as struct_field suffix causes 78,465 actions overflow plus unresolvable conflicts with `declaration` rule.
- **`$T/.[types]` polymorphic constraint**: Array literal syntax for type constraint. Causes conflicts with spread operator.
- **Backslash identifiers**: `name\_escaped` syntax requires external scanner changes to handle `\` within identifier tokens.
- **Operator name as expression value**: `operator+` as an expression (not just in declarations) needs grammar restructuring.
- **Parenthesized expression/type ambiguity**: `cast(type) (parenthesized_expr)` can misparse `(...)` as a type instead of expression in nested contexts.
- **Braceless if condition boundary**: `if a + b > c { }` may misparse — parser commits to condition=`a` at `+` token, treating `+b > c { }` as braceless body.
- **using,except bare identifier form**: `using,except NAMES` (bare identifier) removed to save 4 GLR conflicts. Only parenthesized form `using,except(x,y,z)` supported.

## Key Jai Syntax Summary

### Declarations
- `name := value` — variable with type inference
- `name :: value` — constant (procedures, structs, enums, compile-time values)
- `name : Type = value` — typed variable
- `name : Type` — default-initialized
- `name : Type = ---` — uninitialized

### Procedures
```jai
name :: (params) -> ReturnType { body }
name :: (x: $T) -> T { }                    // polymorphic
name :: () -> result: int, ok: bool { }      // named returns
name :: () -> string, success: bool { }      // mixed named/unnamed returns
name :: () -> result: *Entity = null, status := SUCCESS { }  // returns with defaults
name :: () #expand { }                       // macro
name :: () #c_call { }                       // C calling convention
name :: () #no_aoc { }                       // no automatic output capture
name :: () #cpp_method #foreign lib;         // C++ method
name :: () #no_alias { }                     // no pointer aliasing
name :: () #intrinsic;                       // compiler intrinsic
name :: () #foreign;                         // foreign without library
```

### For Loop Modifiers
```jai
for array { }                                // basic
for < array { }                              // reverse (unconditional)
for * array { }                              // pointer (unconditional)
for < * array { }                            // both (either order)
for * < array { }                            // both (either order)
for <=reversed array { }                     // conditional reverse (baked bool)
for *=cast(bool)(flags & .PTR), <=cast(bool)(flags & .REV)  array { }  // both conditional
for `it, `it_index: array { }              // backticked iterator bindings
```

### Using Modifiers
```jai
using x;                                     // promote fields to scope
using,except(a, b) x;                       // exclude specific fields
using,except NAMES x;                        // exclude via identifier reference
using,except .["x","y"] x;                  // exclude via array literal
using,except #run fn() x;                   // exclude via compile-time expression
using,only(a, b) x;                          // include only specific fields
using,map(transform_fn) x;                  // transform field names
using #as base: Entity;                      // implicit cast (in struct fields)
using,except(x,y,z) q: Quaternion;          // in parameter position (simplified)
```

### Directives
```jai
#asm AVX, AVX2 { ... }                      // inline assembly (opaque body)
#insert(break=break label) body;             // insert with params
#insert -> ReturnType { body }               // insert short form
#code decl;                                  // code literal (accepts declarations)
#code,typed expr;                            // code with modifier
#run,stallable expr;                         // run with modifier
#Context                                     // context type
#module_parameters(NAME := default) () { }   // module params with defaults
#import,string "code";                       // import from string literal
#program_export                              // export procedure to executable
#program_export "entry"                      // export with name
using enum u16 { ... }                       // anonymous using enum
(.*) cast(*s64) data;                        // prefix dereference
cast,force(Type) expr;                       // unsafe cast
x <<< 3;                                     // rotate left
x >>> 3;                                     // rotate right
`push_context,defer_pop context;             // push context with deferred pop (in #expand macros)
for 0..size-1 #no_abc #no_aoc { }            // loop-body directives (no array bounds check, no auto output capture)
#library,system,no_dll "lib";                // library with multiple modifiers
#if OS == { case .WIN; ... } else #if ...    // static if case form with else chain
+x                                           // unary plus
success &&= check();                         // compound logical assignment
operator ! :: (a: T) -> bool { }             // operator overload (! supported)
#line                                         // current source line number
#compile_time                                 // boolean: true at compile time
#exists(context.foo)                          // check if symbol exists
#deprecated "message"                         // procedure deprecation with message
#discard param: Type                          // discardable parameter modifier
#if cond  #load "a.jai"; else  #load "b.jai"; // braceless static if/else
#library,system,link_always "lib";            // library with link_always modifier
#add_context name: Type;                      // add to implicit context
#add_context name := value;                   // add context with type inference
#add_context #as using base: Context_Base;    // add context with #as and using
#import "X"(A = 1, B = 2,);                  // trailing comma in import params OK
#module_parameters(A := 1, B := 2,);          // trailing comma in module params OK
```

## Session Log

### 2026-02-14 — Phase 3.4: Module Source Feeding & Knowledge Feedback Loop

**Methodology applied**: Per attack-strategy.md, when module parsing revealed 10 novel constructs not in the test suite, we stopped parser work and returned to Phase 1 (Deep Jai Knowledge). Each construct was: (1) located in Jai distribution source, (2) verified to compile with `jai-linux`, (3) added to cheatsheet and compendium, (4) covered with corpus tests, (5) then grammar was updated where feasible.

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
- `#elsewhere` (~14 files) — undocumented directive
- Backslash identifiers (~12 files) — needs external scanner
- `#overlay` (~12 files) — action overflow
- `<<` prefix dereference — action overflow
- `$T/.[types]` polymorphic constraint — conflict with spread operator
- `operator-` as expression value — needs grammar restructuring

**Skill materials updated**:
- `~/.claude/skills/jai-language/references/cheatsheet.md` — Added rotate operators, prefix dereference, #overlay, #align, anonymous types, loop-body directives, push_context,defer_pop, polymorphic constraints, backslash identifiers, operator as value
- `~/.claude/skills/jai-language/compendium/13_advanced_operators.jai` — New, compilation-verified
- `~/.claude/skills/jai-language/compendium/14_struct_directives.jai` — New, compilation-verified
- `~/.claude/skills/tree-sitter-grammar/references/cheatsheet.md` — Added action overflow documentation
