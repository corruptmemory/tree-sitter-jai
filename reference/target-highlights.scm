; ==========================================================================
; TARGET highlights.scm — the "spec" for what the grammar must produce
; ==========================================================================
;
; This file defines the MINIMUM set of captures needed for good Jai syntax
; highlighting across Emacs, Neovim, Zed, and Helix. It drives the grammar
; design: if a named node or field isn't referenced here, the grammar
; doesn't need it for highlighting purposes.
;
; Priority: tree-sitter uses "last match wins" — general patterns first,
; specific overrides later.
;
; GRAMMAR CONTRACT: Each section notes what grammar nodes/fields it requires.

; ==========================================================================
; Comments
; ==========================================================================
; Requires: line_comment, block_comment (external scanner)

(line_comment) @comment
(block_comment) @comment

; ==========================================================================
; Literals
; ==========================================================================
; Requires: string_literal (with escape_sequence child), here_string (scanner),
;           integer_literal, float_literal (+ trailing_dot_float alias)

(integer_literal) @number
(float_literal) @number
(string_literal) @string
(escape_sequence) @string.escape
(here_string) @string

; ==========================================================================
; General identifier fallback (MUST come before all specific patterns)
; ==========================================================================
; Requires: identifier, backslash_identifier (scanner)

(identifier) @variable
(backslash_identifier) @variable

; ==========================================================================
; Constant literals
; ==========================================================================
; Requires: boolean_literal, null_literal, void_literal as named nodes
; (These are cheap — just aliased tokens. Keep them.)

(boolean_literal) @constant.builtin
(null_literal) @constant.builtin
(void_literal) @constant.builtin

; ==========================================================================
; Types — identified by POSITION, not by node type
; ==========================================================================
; Requires: field('type', ...) in declaration, struct_field, parameter,
;           cast_expression. field('element', ...) in array_type.
;           return_type containing identifiers. polymorphic_type with
;           field('name', ...). enum_definition with field('backing_type', ...).

(declaration type: (identifier) @type)
(struct_field type: (identifier) @type)
(parameter type: (identifier) @type)
(cast_expression type: (identifier) @type)
(array_type element: (identifier) @type)
(return_type (identifier) @type)
(polymorphic_type
  "$" @operator
  name: (identifier) @type)
(enum_definition
  backing_type: (identifier) @type)

; ==========================================================================
; Definitions — identified by declaration + value type
; ==========================================================================
; Requires: declaration with field('names') and field('value'),
;           procedure_definition, struct_definition, enum_definition,
;           union_definition as values in _declaration_value.
;           operator_name rule.
;
; Order matters: constant < function < type.definition (last wins)

; Constants (name :: value)
(declaration
  names: (identifier) @constant
  "::")

; Procedures (name :: (params) -> ret { body })
(declaration
  names: (identifier) @function
  value: (procedure_definition))

; Operator overloads
(declaration
  names: (operator_name) @function
  value: (procedure_definition))
(operator_name
  "operator" @keyword)
(operator_name
  operator: _ @operator)

; Type definitions (name :: struct/enum/union { ... })
(declaration
  names: (identifier) @type.definition
  value: (struct_definition))
(declaration
  names: (identifier) @type.definition
  value: (enum_definition))
(declaration
  names: (identifier) @type.definition
  value: (union_definition))

; ==========================================================================
; Function calls
; ==========================================================================
; Requires: call_expression with field('function', ...)
;           scoped_identifier with field('name', ...)

(call_expression
  function: (identifier) @function.call)
(call_expression
  function: (scoped_identifier
    name: (identifier) @function.call))

; Intrinsic calls — just regular calls where the function name is a keyword.
; If grammar parses type_of(x) as call_expression, this "just works":
;
; (call_expression
;   function: (identifier) @keyword
;   (#any-of? @keyword "type_of" "size_of" "type_info"
;                       "is_constant" "initializer_of"))
;
; Alternatively, if the grammar has a dedicated intrinsic_call node:
;   (intrinsic_call function: _ @keyword)
;
; Either approach works. The dedicated node costs 1 _expression alternative.
; The call_expression approach costs 0 but needs the grammar to accept
; these as regular identifiers (which they are in Jai).

; ==========================================================================
; Properties (struct fields and field access)
; ==========================================================================
; Requires: struct_field with field('names', ...),
;           field_expression with field('field', ...),
;           field_initializer with field('name', ...),
;           enum_value with field('name', ...)

(struct_field
  names: (identifier) @property)
(field_initializer
  name: (identifier) @property)
(field_expression
  field: (identifier) @property)
(enum_value
  name: (identifier) @constant)

; ==========================================================================
; Parameters
; ==========================================================================
; Requires: parameter with field('name', ...)

(parameter
  name: (identifier) @variable.parameter)

; ==========================================================================
; Scoped identifiers (Module.name)
; ==========================================================================
; Requires: scoped_identifier with field('scope', ...)

(scoped_identifier
  scope: (identifier) @module)

; ==========================================================================
; Discard
; ==========================================================================
; Requires: discard node (just "_")

(discard) @comment

; ==========================================================================
; Attributes (@notes)
; ==========================================================================
; Requires: note rule containing "@" + identifier or string_literal

(note
  "@" @attribute
  (identifier) @attribute)
(note
  "@" @attribute
  (string_literal) @attribute)

; ==========================================================================
; Keywords — matched by literal anonymous token strings
; ==========================================================================
; Requires: these appear as ANONYMOUS STRINGS in grammar rules.
; e.g., 'if' in if_statement, 'struct' in struct_definition, etc.
; NO named rules needed — tree-sitter matches the literal token text.

[
  "if" "then" "else" "ifx"
  "for" "while" "break" "continue" "remove"
  "return"
  "struct" "enum" "enum_flags" "union"
  "using" "defer" "push_context"
  "cast" "xx" "inline" "no_inline"
  "case" "operator"
] @keyword

; ==========================================================================
; Directives — matched by literal #word token strings
; ==========================================================================
; Requires: these appear as ANONYMOUS STRINGS somewhere in the grammar.
; They do NOT need separate named rules. The grammar just needs to
; consume them as part of whatever structural rule they belong to.
;
; Key insight: Sublime does ALL directives with `#\w*` → one color.
; We can list them explicitly for robustness, but they're all one color.

; Import-family (editors may distinguish with @keyword.import)
["#import" "#load" "#foreign_import"] @keyword.import

; Everything else: one color
[
  ; Control / metaprogramming
  "#run" "#if" "#assert" "#insert" "#code" "#string" "#asm"
  "#scope_file" "#scope_module" "#scope_export"
  "#through" "#complete" "#char"

  ; Procedure modifiers
  "#expand" "#c_call" "#symmetric" "#no_debug" "#no_abc"
  "#no_context" "#must" "#compiler" "#dump" "#modify"
  "#foreign" "#type" "#no_alias" "#compile_time"
  "#cpp_method" "#cpp_return_type_is_non_pod"
  "#deprecated" "#intrinsic" "#no_aoc"

  ; Struct/enum modifiers
  "#packed" "#no_padding" "#type_info_none" "#specified"
  "#type_info_procedures_are_void_pointers"
  "#type_info_no_size_complaint"
  "#overlay" "#align"

  ; Other
  "#library" "#no_reset" "#placeholder" "#module_parameters"
  "#add_context" "#as" "#place" "#program_export"
  "#bake_arguments" "#bake_constants" "#elsewhere"
  "#this" "#caller_location" "#caller_code"
  "#filepath" "#file" "#line"
  "#exists" "#location" "#procedure_of_call" "#procedure_name"
] @keyword.directive

; ==========================================================================
; Operators — anonymous tokens
; ==========================================================================
; Requires: these as anonymous strings in binary_expression,
;           unary_expression, assignment_statement, etc.

[
  "+" "-" "*" "/" "%"
  "==" "!=" "<" "<=" ">" ">="
  "&&" "||"
  "&" "|" "^" "~"
  "<<" ">>" "<<<" ">>>"
] @operator

[
  "=" "+=" "-=" "*=" "/=" "%="
  "&=" "|=" "^=" "<<=" ">>="
  "&&=" "||="
] @operator

(unary_expression operator: _ @operator)
(dereference_expression ".*" @operator)
"*" @operator
".." @operator

; ==========================================================================
; Punctuation
; ==========================================================================

["(" ")" "{" "}" "[" "]"] @punctuation.bracket
[".{" ".["] @punctuation.bracket

["," ";" ":" "::" ":=" "->" "."] @punctuation.delimiter
