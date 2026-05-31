# Deep Think: Grammar Restructuring Analysis

> **Historical snapshot (the-collapse era).** This analysis describes the original ~64K-parse-table, 52-conflict grammar as it stood on 2026-02-14 — *not* the concluded grammar. The project later rebuilt editor-first and concluded at 18,448 states / 77 conflicts / 69-of-80 how_to. The "Current State" figures below are point-in-time and retained for the conflict taxonomy and reduction reasoning. See [README.md](./README.md) and [parser-status-report.md](./parser-status-report.md) for the final state.

> Date: 2026-02-14
> Context: Phase 3, Step 2 of attack strategy
> Goal: Identify strategies to reduce state count and free up budget for blocked features

## Current State

| Metric | Value | Reference (healthy) |
|--------|-------|-------------------|
| Grammar lines | 1315 | Go: 983, Odin: 960, Rust: 1600 |
| GLR conflicts | 52 | Go: 8, Rust: 10, Zig: 6 |
| Parse table | ~64K / 65535 max | Under limit but barely |
| Generation time | ~6 min | Go: ~2s, Rust: ~10s, D: ~15s |
| Parser.c size | 117MB / 2.2M lines | Abnormally large |

**Critical observation**: 52 GLR conflicts is 5-8x more than comparable grammars. This is the primary driver of state explosion. Each conflict multiplies the parse space.

## Conflict Taxonomy (52 total)

### Category 1: Braceless Body Ambiguity (13 conflicts)
```
[$.for_statement, $.unary_expression, $.call_expression]
[$.for_statement, $.unary_expression, $.field_expression]
[$.for_statement, $.unary_expression, $.index_expression]
[$.for_statement, $.unary_expression, $.struct_literal]
[$._statement, $.for_statement]
[$._statement, $.if_statement]
[$._statement, $.while_statement]
[$._statement, $.static_if]
[$.for_statement, $.binary_expression]           // NEW: comma-less for modifiers
[$.for_statement, $.binary_expression, $.call_expression]    // NEW
[$.for_statement, $.binary_expression, $.field_expression]   // NEW
[$.for_statement, $.binary_expression, $.index_expression]   // NEW
[$.for_statement, $.binary_expression, $.struct_literal]     // NEW
```

**Root cause**: `for iterable stmt` — parser can't tell where expression ends and body begins.
**Reducible?** The 5 NEW conflicts (binary_expression) come from the comma-less conditional modifier change. These could be reverted (saving 5 conflicts for the cost of 1 module file).
**The 8 original conflicts are fundamental** — braceless bodies are core Jai syntax.

### Category 2: Expression/Type Overlap (7 conflicts)
```
[$._expression, $._type]
[$._type, $.lambda_expression]
[$._expression, $.lambda_expression, $._type]
[$._expression, $.parameterized_type]
[$._expression, $.field_initializer]
[$.binary_expression, $.unary_expression]
[$.procedure_definition]
```

**Root cause**: Identifiers, pointers, etc. appear in both type and expression positions.
**Reducible?** Probably not without fundamentally restructuring the type/expression relationship.

### Category 3: Procedure Type Ambiguity (5 conflicts)
```
[$.procedure_type]
[$.parameter_list, $.argument_list]
[$.parameter_list, $.argument_list, $.procedure_type]
[$.parameter_list, $.procedure_type]
[$.procedure_type, $.parenthesized_type]
[$.procedure_type, $.argument_list]
```

**Root cause**: `(params) -> ReturnType` is ambiguous with function calls and parenthesized types.
**Reducible?** Could require `#type` prefix for bare procedure types, but this breaks `given_hash_function: (Key_Type) -> u32` pattern used extensively in real Jai code. **Not practical.**

### Category 4: Declaration/Statement Ambiguity (8 conflicts)
```
[$.source_file, $.declaration]
[$._declaration_name, $._expression]
[$._statement, $.declaration]
[$.return_value_list, $.expression_list]
[$.declaration]
[$.declaration, $._expression]
[$._struct_member, $.declaration, $.struct_field]
[$._enum_member, $.enum_value]
```

**Root cause**: Jai's `:` is overloaded (type annotation, declaration separator).
**Reducible?** Fundamental to Jai's design. Cannot reduce.

### Category 5: List/Literal Ambiguity (5 conflicts)
```
[$._expression_or_list, $.array_literal]
[$._expression_or_list, $.expression_list]
[$.expression_list]
[$.declaration, $.array_literal]
[$.expression_list, $.array_literal]
```

**Root cause**: Comma-separated expressions overlap with array literals.
**Reducible?** Could potentially eliminate `_expression_or_list` and handle differently.

### Category 6: Structural Literals (3 conflicts)
```
[$.struct_literal]
[$.array_literal]
[$.argument_list, $.parenthesized_expression]
```

**Root cause**: `.{` and `.[` can start with or without a type prefix.
**Reducible?** Probably not.

### Category 7: Import (3 conflicts)
```
[$.import_expression]
[$.import_directive, $.import_expression]
[$.import_directive]
```

**Root cause**: `#import` exists as both directive and expression.
**Reducible?** Could merge into single rule with context-dependent handling. Potential saving: 1-2 conflicts.

### Category 8: Using Filter (4 conflicts)
```
[$.using_filter_args, $._expression]
[$.using_filter_args, $.lambda_expression, $._type]
[$.using_filter_args, $._expression, $.lambda_expression, $._type]
[$.using_filter_args, $.lambda_expression]
```

**Root cause**: `using_filter_args` accepts `_expression` (via run_expression and array_literal).
**Reducible?** YES. These 4 conflicts exist because `using_filter_args` includes `$._expression`-adjacent rules. Simplifying to only `(id, id)` form would eliminate all 4.

### Category 9: Other (4 conflicts)
```
[$.named_argument, $.assignment_expression]
[$.polymorphic_type]
[$.module_parameters_directive]
```

**Root cause**: Named arguments look like assignments; polymorphic types are ambiguous.
**Reducible?** Probably not.

## Reduction Strategy

### Quick Win 1: Revert comma-less for modifiers (-5 conflicts)
The 5 new `[$.for_statement, $.binary_expression, ...]` conflicts were just added for 1 module file (Bucket_Array.jai). Not worth 5 conflicts.
**Impact**: -5 conflicts, lose 1 module file

### Quick Win 2: Simplify using_filter_args (-4 conflicts)
Remove `array_literal`, `run_expression`, and `identifier` as standalone options from `using_filter_args`. Keep only the `(id, id, ...)` parenthesized form.
**Impact**: -4 conflicts, lose `using,except NAMES`, `using,except .["x","y"]`, `using,except #run fn()` forms (rarely used in practice)

### Quick Win 3: Merge import_directive and import_expression (-2 conflicts)
Use a single `import_expression` rule and handle directive vs expression based on context.
**Impact**: -2 conflicts, no functionality loss

### Total Quick Wins: -11 conflicts (52 → 41)

### Medium-Term: Inline more rules
Add to `inline:`:
- `$._literal` — 6 alternatives, never needs to be a visible node
- `$._struct_member` — intermediate rule, could be inlined
- `$._enum_member` — intermediate rule

### Long-Term: Expression diet
The `_expression` rule has 40+ alternatives. Some rare ones could be moved out:
- `$.library_expression` — only used in `#library` contexts
- `$.procedure_definition` — already in `_declaration_value`, does it need to be in `_expression`?
- Move introspection expressions (`type_of_expression`, `size_of_expression`, etc.) to a shared sub-rule

## State Budget Analysis

If we could reduce from ~64K to ~60K states (saving ~4K):
- That's roughly 6% headroom
- Might be enough for 1-2 previously blocked features

**Priority features to attempt with freed budget:**
1. Trailing comma in argument_list (was 68749, only 3214 over limit)
2. `#foreign` + procedure_modifier after (was 66092, only 557 over)

Both of these were VERY close to fitting. Even modest state reduction could unlock them.

## Recommended Action Plan

1. **Write comprehensive tests first** (Step 1 — in progress)
2. **Revert comma-less for modifiers** (save 5 conflicts)
3. **Simplify using_filter_args** (save 4 conflicts)
4. **Regenerate and measure** state count delta
5. **If budget freed, attempt** `#foreign` + procedure_modifier (was only 557 over)
6. **Iterate** with inline additions if more budget needed
