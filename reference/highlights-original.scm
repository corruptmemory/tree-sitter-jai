; Highlight queries for Jai (tree-sitter-jai)
; Designed for use with Emacs jai-ts-mode and other tree-sitter consumers.

; ============================================================================
; Comments
; ============================================================================

(line_comment) @comment
(block_comment) @comment

; ============================================================================
; Literals
; ============================================================================

(integer_literal) @number
(float_literal) @number.float
(string_literal) @string
(escape_sequence) @string.escape
(boolean_literal) @constant.builtin
(null_literal) @constant.builtin
(void_literal) @constant.builtin
(char_expression
  "#char" @keyword
  (string_literal) @character)
(here_string) @string

; ============================================================================
; General identifier fallback (must come BEFORE all specific patterns)
; ============================================================================

(identifier) @variable
(backslash_identifier) @variable

; ============================================================================
; Types
; ============================================================================

; Type annotations after colon in declarations and struct fields
(declaration
  type: (identifier) @type)
(struct_field
  type: (identifier) @type)
(parameter
  type: (identifier) @type)
(array_type
  element: (identifier) @type)
(pointer_type
  type: (identifier) @type)
(return_type
  (identifier) @type)

; Polymorphic types
(polymorphic_type
  "$" @operator
  name: (identifier) @type)

; Parameterized types
(parameterized_type
  name: (identifier) @type)

; Enum backing type
(enum_definition
  backing_type: (identifier) @type)

; Cast target
(cast_expression
  type: (identifier) @type)

; Intrinsic calls (type_of, size_of, etc.)
(intrinsic_call
  function: _ @keyword)

; ============================================================================
; Variables, Constants, Functions (ordered by priority — last match wins)
; ============================================================================

; Constant declarations (::)
(declaration
  names: (identifier) @constant
  "::")

; Function/procedure declarations (override @constant for procedures)
(declaration
  names: (identifier) @function
  value: (procedure_definition))

; Operator overload declarations
(declaration
  names: (operator_name) @function
  value: (procedure_definition))
(operator_name
  "operator" @keyword)
(operator_name
  operator: _ @operator)

; Struct/enum/union definitions get type highlight (override @constant and @function)
(declaration
  names: (identifier) @type.definition
  value: (struct_definition))
(declaration
  names: (identifier) @type.definition
  value: (enum_definition))
(declaration
  names: (identifier) @type.definition
  value: (union_definition))

; Call expressions
(call_expression
  function: (identifier) @function.call)
(call_expression
  function: (scoped_identifier
    name: (identifier) @function.call))

; Discard
(discard) @comment

; Backtick identifier
(backtick_identifier
  "`" @operator
  (identifier) @variable.special)

; ============================================================================
; Struct Fields
; ============================================================================

(struct_field
  names: (identifier) @property)
(field_initializer
  name: (identifier) @property)
(field_expression
  field: (identifier) @property)
(enum_value
  name: (identifier) @constant)

; ============================================================================
; Parameters
; ============================================================================

(parameter
  name: (identifier) @variable.parameter)
(struct_parameter
  name: (identifier) @variable.parameter)

; ============================================================================
; Keywords
; ============================================================================

[
  "if"
  "then"
  "else"
  "ifx"
] @keyword.conditional

[
  "for"
  "while"
  "break"
  "continue"
  "remove"
] @keyword.repeat

[
  "return"
] @keyword.return

[
  "struct"
  "enum"
  "enum_flags"
  "union"
] @keyword.type

[
  "using"
  "defer"
  "push_context"
  "defer_pop"
  "cast"
  "xx"
  "inline"
  "no_inline"
  "case"
] @keyword

; ============================================================================
; Operators
; ============================================================================

; Binary operators
[
  "+"  "-"  "*"  "/"  "%"
  "==" "!=" "<"  "<=" ">"  ">="
  "&&" "||"
  "&"  "|"  "^"  "~"
  "<<" ">>" "<<<" ">>>"
] @operator

; Assignment operators
[
  "="
  "+=" "-=" "*=" "/=" "%="
  "&=" "|=" "^=" "<<=" ">>="
  "&&=" "||="
] @operator

; Unary operators in expressions
(unary_expression
  operator: _ @operator)

; Address-of
"*" @operator

; Range
".." @operator

; Dereference
(dereference_expression
  ".*" @operator)

; ============================================================================
; Punctuation
; ============================================================================

["(" ")"] @punctuation.bracket
["{" "}"] @punctuation.bracket
["[" "]"] @punctuation.bracket

[";"] @punctuation.delimiter
[","] @punctuation.delimiter
[":"] @punctuation.delimiter
["::"] @punctuation.delimiter
[":="] @punctuation.delimiter
["->"] @punctuation.delimiter

; Dot accessor tokens
[".{" ".["] @punctuation.bracket
"." @punctuation.delimiter

; ============================================================================
; Directives (compiler directives)
; ============================================================================

; Import/Load
[
  "#import"
  "#load"
  "#foreign_import"
] @keyword.import

; Compile-time execution
[
  "#run"
  "#if"
  "#ifx"
  "#assert"
  "#insert"
  "#code"
  "#string"
  "#asm"
] @keyword.directive

; Scope control
[
  "#scope_file"
  "#scope_module"
  "#scope_export"
] @keyword.directive

; Procedure/struct modifiers
[
  "#expand"
  "#c_call"
  "#symmetric"
  "#no_debug"
  "#no_abc"
  "#no_context"
  "#deprecated"
  "#must"
  "#compiler"
  "#dump"
  "#modify"
  "#foreign"
  "#library"
  "#type"
  "#complete"
  "#specified"
  "#no_padding"
  "#packed"
  "#type_info_none"
  "#type_info_procedures_are_void_pointers"
  "#no_aoc"
  "#cpp_method"
  "#cpp_return_type_is_non_pod"
  "#no_alias"
  "#intrinsic"
] @keyword.directive

; Other directives
[
  "#location"
  "#procedure_of_call"
  "#no_reset"
  "#placeholder"
  "#module_parameters"
  "#add_context"
  "#as"
  "#place"
  "#char"
  "#bake_arguments"
  "#bake_constants"
  "#program_export"
  "#discard"
  "#exists"
  "#type_info_no_size_complaint"
] @keyword.directive

; Named directive nodes (these are entire named nodes, not anonymous tokens)
(through_directive) @keyword.directive
(compile_time_constant) @keyword.directive

; Context type override (must come after general compile_time_constant rule)
((compile_time_constant) @type.builtin
 (#eq? @type.builtin "#Context"))

(directive_call) @keyword.directive
(program_export_directive) @keyword.directive

; ============================================================================
; Notes (Attributes)
; ============================================================================

(note
  "@" @attribute
  (identifier) @attribute)
(note
  "@" @attribute
  (string_literal) @attribute)

; ============================================================================
; Scoped identifiers (module access)
; ============================================================================

(scoped_identifier
  scope: (identifier) @module)
