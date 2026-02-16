; Highlight queries for Jai (tree-sitter-jai)
; Editor-first design: highlights.scm is the spec, grammar is its implementation.
; Nodes and captures are added progressively as the grammar grows.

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
(here_string) @string

; ============================================================================
; General identifier fallback (must come BEFORE all specific patterns)
; ============================================================================

(identifier) @variable
(backslash_identifier) @variable

; ============================================================================
; Declarations
; ============================================================================

; Constant declarations (::)
(declaration
  names: (identifier) @constant
  "::")

; Function declarations (override @constant for procedures)
(declaration
  names: (identifier) @function
  value: (procedure_definition))

; Struct/enum/union definitions (override @constant for type definitions)
(declaration
  names: (identifier) @type.definition
  value: (struct_definition))
(declaration
  names: (identifier) @type.definition
  value: (enum_definition))
(declaration
  names: (identifier) @type.definition
  value: (union_definition))

; Type annotations
(declaration
  type: (identifier) @type)

; Parameter types
(parameter
  type: (identifier) @type)

; Return types
(procedure_definition
  return_type: (identifier) @type)

; Cast types
(cast_expression
  type: (identifier) @type)

; Parameter names
(parameter
  name: (identifier) @variable.parameter)

; Struct field names (unfieldled to match ALL names in multi-name fields)
(struct_field
  (identifier) @property)

; Struct field types (overrides @property for the type identifier)
(struct_field
  type: (identifier) @type)

; Enum value names
(enum_value
  name: (identifier) @constant)

; Enum backing type
(enum_definition
  backing_type: (identifier) @type)

; ============================================================================
; Calls & Fields
; ============================================================================

; Field access (general — must come BEFORE call queries so calls override)
(field_expression
  field: (identifier) @property)

; Field initializers in struct literals
(field_initializer
  name: (identifier) @property)

; Call expressions (more specific — overrides @property for call targets)
(call_expression
  function: (identifier) @function.call)
(call_expression
  function: (field_expression
    object: (identifier) @module
    field: (identifier) @function.call))

; Discard
(discard) @comment

; ============================================================================
; Keywords
; ============================================================================

[
  "if"
  "else"
  "ifx"
  "then"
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
  "case"
  "cast"
  "xx"
  "inline"
  "no_inline"
  "operator"
] @keyword

; Operator overload declarations (AFTER keywords so @function overrides @keyword)
(declaration
  names: (operator_name) @function
  value: (procedure_definition))
(operator_name
  operator: _ @operator)

; ============================================================================
; Operators
; ============================================================================

; Binary operators
(binary_expression
  operator: _ @operator)

; Unary operators
(unary_expression
  operator: _ @operator)

; Assignment operators
(assignment_statement
  operator: _ @operator)

; Dereference
(dereference_expression
  ".*" @operator)

; Range
".." @operator

; ============================================================================
; Punctuation
; ============================================================================

["(" ")"] @punctuation.bracket
["{" "}"] @punctuation.bracket
["[" "]"] @punctuation.bracket
[".{" ".["] @punctuation.bracket

[";"] @punctuation.delimiter
[","] @punctuation.delimiter
[":"] @punctuation.delimiter
["::"] @punctuation.delimiter
[":="] @punctuation.delimiter
["->"] @punctuation.delimiter

; ============================================================================
; Directives (compiler directives — matched as literal strings)
; ============================================================================

; ============================================================================
; Notes (Attributes)
; ============================================================================

(note
  "@" @attribute
  (identifier) @attribute)
(note
  "@" @attribute
  (string_literal) @attribute)

; Import/Load
["#import" "#load"] @keyword.import

; Scope directives
["#scope_file" "#scope_module" "#scope_export"] @keyword.directive

; All other directives
[
  "#run"
  "#if"
  "#assert"
  "#insert"
  "#code"
  "#string"
  "#expand"
  "#c_call"
  "#no_context"
  "#symmetric"
  "#no_debug"
  "#deprecated"
  "#must"
  "#compiler"
  "#foreign"
  "#intrinsic"
  "#cpp_method"
  "#cpp_return_type_is_non_pod"
  "#no_alias"
  "#packed"
  "#no_padding"
  "#type_info_none"
  "#type_info_procedures_are_void_pointers"
  "#type_info_no_size_complaint"
  "#specified"
  "#complete"
  "#type"
] @keyword.directive

; Compile-time constants (these are whole named nodes)
(compile_time_constant) @keyword.directive
