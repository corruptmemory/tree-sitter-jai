# Highlight Group Targets

Design specification for "The Collapse" — restructuring tree-sitter-jai for maximum
file coverage with minimum parser complexity, targeting the highlighting use case.

## Design Principle

Build the cheapest AST that supports the highlighting queries we need.
Every named node type must justify its existence by enabling a *visually distinct*
highlight that couldn't be achieved with a simpler rule.

## Target Highlight Groups

These are the groups we want to produce, ordered by visual impact.
Each group lists: what it highlights, how the grammar must support it,
and what can be collapsed without losing highlighting quality.

---

### 1. `@comment` — Comments

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| `// line comment` | `line_comment` node | External scanner for nesting not needed for line comments |
| `/* block comment */` | `block_comment` node | External scanner needed for nesting |

**Current**: 2 nodes (line_comment, block_comment). **Keep as-is.**

---

### 2. `@string` / `@string.escape` / `@character` — Strings

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| `"string"` | `string_literal` with `string_content` | `token.immediate(prec(1, ...))` for `//` fix |
| `\n`, `\t`, etc. | `escape_sequence` child | Keep — visually distinct |
| `#string DELIM...DELIM` | `here_string` node | External scanner for delimiter matching |
| `#char "x"` | Can collapse into directive expression | Character is just `#char` + string |

**Current**: string_literal, escape_sequence, here_string, char_expression (4 nodes).
**Collapse**: `char_expression` → just highlight `#char` as `@keyword` and its string as `@character` via query. No separate grammar node needed — it's `#char` followed by a string_literal. **3 nodes.**

---

### 3. `@number` — Numeric Literals

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| `42`, `0xFF`, `0b1010` | `integer_literal` | Single regex |
| `3.14`, `1.0e5` | `float_literal` | Includes trailing-dot via scanner |

**Current**: integer_literal, float_literal (2 nodes). Most themes don't distinguish `@number` from `@number.float`.
**Collapse opportunity**: Merge into single `number_literal`. **But**: tree-sitter convention uses both, and they're cheap (just regex tokens). **Keep 2 nodes** — negligible cost.

---

### 4. `@keyword` — Keywords and Control Flow

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| `if`, `else`, `for`, `while`, `return`, etc. | Anonymous string tokens | **FREE** — no state cost |
| `struct`, `enum`, `union`, `enum_flags` | Anonymous string tokens | FREE |
| `using`, `defer`, `push_context`, `cast`, `xx` | Anonymous string tokens | FREE |
| `case`, `break`, `continue`, `remove` | Anonymous string tokens | FREE |
| `inline`, `no_inline`, `operator`, `interface` | Anonymous string tokens | FREE |

**Current**: Split across `@keyword.conditional`, `@keyword.repeat`, `@keyword.return`, `@keyword.type`, `@keyword`.
**Assessment**: Most editor themes render all keyword sub-groups identically. The split costs nothing in grammar complexity (they're anonymous tokens) but adds query complexity.
**Keep the query-level split** since it's free in grammar terms. The grammar just needs these as anonymous strings in the right rule positions.

---

### 5. `@keyword.directive` — Compiler Directives

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| `#import`, `#load` | Need to be parseable for import semantics | Keep as named nodes |
| `#run`, `#if`, `#code`, `#insert`, `#assert` | Compile-time execution directives | Could share a node |
| `#scope_file`, `#scope_module`, `#scope_export` | Scope markers | Standalone statements |
| `#expand`, `#c_call`, `#no_context`, etc. | Procedure/struct modifiers | Just keyword tokens |
| `#foreign`, `#elsewhere` | Foreign binding | Needs some structure |
| `#overlay`, `#align`, `#place` | Struct directives | Currently BLOCKED |
| ~20 other directives | Various | All highlight identically |

**Current**: ~40 individually-named directive tokens across multiple rules + separate statement/expression rules.
**MAJOR COLLAPSE OPPORTUNITY**: From the highlighting perspective, ALL directives are `@keyword.directive`. The grammar doesn't need to distinguish `#scope_file` from `#scope_module` from `#scope_export` — they all highlight the same.

**Proposed collapse**:
- `import_directive` — keep (needs `#import "path"` structure for tooling)
- `load_directive` — keep (same reason)
- `compiler_directive` — NEW catch-all for everything else. Matches `#word` + optional arguments. The highlight query just marks the `#word` token as `@keyword.directive`.
- Procedure/struct modifiers: keep as anonymous keyword tokens where they appear in rules, but DON'T create separate named rules for each one.

**This is potentially the single biggest state reduction.** Currently each directive that appears in `_statement` or `_expression` adds a full alternative. A single `compiler_directive` node that accepts `#word` + loose argument matching would replace 10-15 alternatives.

---

### 6. `@function` / `@function.call` — Functions

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| Function declarations: `name :: (params) { }` | `declaration` with procedure value | Need `field('names', ...)` + detect procedure |
| Function calls: `name(args)` | `call_expression` with `function:` field | Essential — visually important |
| Method calls: `obj.method(args)` | `call_expression` with field_expression target | Same call_expression rule |

**Current**: Separate `procedure_definition` node with full parameter/return parsing.
**Assessment**: `call_expression` is worth its ~8,000 state cost — it's the single most impactful semantic highlight. `procedure_definition` is needed to distinguish function declarations from constant declarations.
**Keep both** but simplify `procedure_definition` internals (see Parameters below).

---

### 7. `@type` / `@type.definition` — Types

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| Type annotations: `x: MyType` | `field('type', ...)` on declarations | **KEY INSIGHT**: JaiTools colors ALL identifiers after `:` as types. This is cheap and effective. |
| Type definitions: `MyStruct :: struct { }` | Declaration with struct/enum/union value | Need to detect struct/enum/union value |
| Built-in types: `int`, `u8`, `float`, `string` | Can use `#any-of?` query predicate | No grammar node needed — just query |
| Parameterized types: `Table(Key, Value)` | `parameterized_type` | Currently causes GLR conflicts with call_expression |
| Pointer types: `*Type` | `pointer_type` | Cheap |
| Array types: `[N]Type` | `array_type` | Cheap |
| Polymorphic types: `$T` | `polymorphic_type` | Cheap, nice highlight |

**Current**: Separate `_type` rule with ~10 alternatives creating `[$._expression, $._type]` conflicts.
**COLLAPSE OPPORTUNITY**: The `_type` vs `_expression` distinction is the #2 driver of complexity. JaiTools solves this entirely at the query level: "identifier after `:` → type". We could:
1. **Eliminate `_type` as a separate rule** — everything is an `_expression`
2. Use `field('type', ...)` in declarations/parameters to mark the position
3. Highlight query: `(declaration type: (identifier) @type)` — same visual result
4. `pointer_type` and `array_type` stay as expression-level rules (they're cheap)
5. `parameterized_type` MERGES with `call_expression` — they're syntactically identical (`Name(args)`). The query distinguishes by context.

**Impact**: Eliminating `_type` as a separate rule removes the `[$._expression, $._type]` conflict entirely, plus removes ~10 alternatives from `_type` that created state fan-out. This alone could cut states dramatically.

---

### 8. `@variable` / `@variable.parameter` — Variables and Parameters

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| General identifiers | `(identifier) @variable` as fallback | Need `identifier` node |
| Parameters: `fn(name: Type)` | `parameter` with `name:` field | Worth keeping for visual distinction |
| `it`, `it_index` | Can use `#any-of?` query predicate | No grammar node needed |

**Current**: Full `parameter_list` with detailed parameter parsing.
**Simplification**: Parameters need `name: Type` structure. But the Type part can be an expression (see #7 above). Simplify parameter to `identifier ':' expression`.

---

### 9. `@constant` / `@constant.builtin` — Constants

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| Constant declarations: `NAME :: value` | Declaration with `::` | Already in grammar |
| `true`, `false`, `null` | Can be keywords OR use `#any-of?` | Cheap either way |
| ALL_CAPS heuristic | `#match?` query predicate | zed-jai approach — no grammar cost |
| `---` (uninitialized) | Anonymous token | FREE |

**Current**: Separate `boolean_literal`, `null_literal`, `void_literal` nodes.
**Collapse**: All three → `constant_builtin` using `token(choice('true', 'false', 'null'))`. Or even just anonymous tokens matched by query `#any-of?`. **3→1 node (or 0 if query-only).**

---

### 10. `@property` — Fields

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| Field access: `obj.field` | `field_expression` with `field:` field | ~8,000 states currently |
| Struct field declarations | `struct_field` with `names:` field | Needed for struct bodies |
| Field initializers: `.{name = val}` | `field_initializer` with `name:` field | Nice to have |

**Current**: field_expression, struct_field, field_initializer (3 nodes).
**Assessment**: `field_expression` is high-value (`.field` is visually important) but expensive (~8,000 states). In a collapsed grammar, this stays. struct_field and field_initializer are cheap. **Keep all 3.**

---

### 11. `@attribute` — Notes/Annotations

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| `@name` | `note` node | Cheap, visually distinct |
| `@name(args)` | `note` with optional arguments | Already extended in Pass 8 |

**Current**: `note` node. **Keep as-is.** Cheap and effective.

---

### 12. `@module` — Module Prefixes

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| `Module.function()` | `scoped_identifier` with `scope:` field | Moderate cost |

**Current**: `scoped_identifier` node.
**Assessment**: Nice but not essential. Could be replaced with a query on `field_expression` where the field is a call. **Keep if cheap, cut if costly.**

---

### 13. `@operator` — Operators

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| `+`, `-`, `*`, `/`, `==`, etc. | Anonymous tokens | FREE |
| `..` range | Anonymous token | FREE |
| `.*` dereference | Anonymous token | FREE |

**Current**: Anonymous tokens matched by query. **Already optimal.** No named nodes needed.

---

### 14. `@punctuation` — Brackets and Delimiters

| What | Grammar Requirement | Notes |
|------|-------------------|-------|
| `()`, `{}`, `[]`, `.{`, `.[` | Anonymous tokens | FREE |
| `;`, `,`, `:`, `::`, `:=`, `->`, `.` | Anonymous tokens | FREE |

**Current**: Anonymous tokens matched by query. **Already optimal.**

---

## The Collapse Map

### Nodes to KEEP (essential for distinct highlights)

| Node | Highlight | Justification |
|------|-----------|---------------|
| `identifier` | `@variable` (fallback) | Foundation of all naming |
| `string_literal` + `escape_sequence` | `@string` / `@string.escape` | Visually critical |
| `here_string` | `@string` | External scanner, unique token |
| `integer_literal` + `float_literal` | `@number` | Visually critical |
| `line_comment` + `block_comment` | `@comment` | Foundation |
| `call_expression` | `@function.call` | Highest-value semantic highlight |
| `field_expression` | `@property` on `.field` | High-value semantic highlight |
| `declaration` | `@function`, `@type.definition`, `@constant` | Context-dependent naming |
| `parameter` | `@variable.parameter` | Worth the cost |
| `note` | `@attribute` | Cheap, distinct |
| `binary_expression` | Structural (operators) | Essential for parsing |
| `unary_expression` | Structural (operators) | Essential for parsing |
| `index_expression` | Structural | Essential for `a[i]` |
| `block` | Structural (indentation) | Essential |
| `struct_field` | `@property` | Cheap in struct bodies |

### Nodes to COLLAPSE (multiple → one)

| Current Nodes | Collapse Into | Savings Estimate |
|--------------|--------------|------------------|
| `intrinsic_call`, `directive_call`, `compile_time_constant` | `compiler_directive` | -2 expression alternatives |
| `struct_literal`, `array_literal` | `compound_literal` | -1 expression alternative, ~8K states |
| `boolean_literal`, `null_literal`, `void_literal` | anonymous tokens + query `#any-of?` | -3 expression alternatives |
| `import_expression` (as expression) | merge into `compiler_directive` | -1 expression alternative |
| `run_expression` | merge into `compiler_directive` | -1 expression alternative |
| `autocast_expression`, `cast_expression` | `cast_expression` (unified) | -1 expression alternative |
| `type_variant`, `procedure_type` | eliminate from `_expression` OR keep as part of `_type` collapse | -2 expression alternatives |
| `dereference_expression` | fold into `field_expression` (`.* ` is just a special field) | -1 expression alternative, ~8K states |
| `spread_expression` | restrict to argument_list only (already done) | 0 change |
| `ifx_expression` | could fold into `if_statement` variant | -1 expression alternative |
| `lambda_expression` | keep (structurally distinct) | 0 |
| `insert_expression` | merge into `compiler_directive` | -1 expression alternative |

### Rules to ELIMINATE or SIMPLIFY

| Current Rule | Action | Rationale |
|-------------|--------|-----------|
| `_type` (as separate rule) | **ELIMINATE** — fold into `_expression` | Removes `[$._expression, $._type]` conflict entirely |
| `parameterized_type` | **MERGE with call_expression** | Syntactically identical; distinguish via query context |
| Per-directive statement rules | **REPLACE with `compiler_directive`** | Single catch-all for `#word` + arguments |
| `_declaration_value` | **SIMPLIFY** — reduce alternatives | Many values are just expressions |

### Estimated Impact

**Current grammar**: 40 expression alternatives → 39,362 states

**After collapse**: ~20-25 expression alternatives → estimated 15,000-20,000 states

Key reductions:
- Eliminate `_type` as separate rule: removes ~10 alternatives + 1 major conflict
- Merge compound literals (struct+array → 1): removes 1 alternative, ~8K states
- Merge directives into catch-all: removes ~5 expression alternatives
- Remove boolean/null/void from expressions: removes 3 alternatives
- Merge dereference into field_expression: removes 1 alternative, ~8K states

**Expected outcome**:
- States: ~15,000-20,000 (vs 39,362 current, vs 11,551 for C++)
- Action entries: ~30,000-40,000 (vs 65,133 current — headroom for `#overlay`, `#align`, etc.)
- Generation time: ~2-3 minutes (vs 4:47 current)
- File coverage: 90-95%+ (anonymous structs parseable, `#overlay`/`#align` fit in budget)
- Highlight quality: 90-95% of current (lose some sub-group distinctions nobody sees)

## Collapse Priority Order

1. **Eliminate `_type` as separate rule** — highest impact, removes major conflict source
2. **Merge boolean/null/void into anonymous tokens** — free win, -3 alternatives
3. **Merge directive expressions into `compiler_directive`** — -5 alternatives
4. **Merge `struct_literal` + `array_literal` → `compound_literal`** — -1 alt, ~8K states
5. **Merge `dereference_expression` into `field_expression`** — -1 alt, ~8K states
6. **Merge `parameterized_type` into `call_expression`** — removes GLR conflict
7. **Add `compiler_directive` catch-all for struct members** — unlocks `#overlay`, `#align`
8. **Add anonymous struct/union as `_struct_member`** — unlocks 65+ files
9. **Simplify procedure/parameter internals** — reduce sub-rule count

## Highlighting Quality Comparison (After Collapse)

| Feature | Current | After Collapse | Visual Difference |
|---------|---------|---------------|-------------------|
| Keywords (5 sub-groups) | 5 `@keyword.*` | Same (free) | None |
| Directives (4 sub-groups) | 4 groups | 1 `@keyword.directive` | None in most themes |
| Function declarations | `@function` | `@function` | None |
| Function calls | `@function.call` | `@function.call` | None |
| Types after `:` | `@type` via field | `@type` via field | None |
| Type definitions | `@type.definition` | `@type.definition` | None |
| Parameters | `@variable.parameter` | `@variable.parameter` | None |
| Properties (`.field`) | `@property` | `@property` | None |
| String escapes | `@string.escape` | `@string.escape` | None |
| Notes (`@attr`) | `@attribute` | `@attribute` | None |
| Module prefixes | `@module` | `@module` or cut | Minor if cut |
| `int`/`float` vs `@number.float` | Split | May merge | None in most themes |
| `true`/`false` vs other constants | `@constant.builtin` | `@constant.builtin` via query | None |
| Polymorphic `$T` | `@type` | `@type` (if kept) | None |
| Struct vs array literal prefix | Both `@type` | Both `@type` | None |
| `#char` | `@keyword` | `@keyword` | None |
| **File coverage** | **80.1%** | **90-95%+** | **MAJOR improvement** |
