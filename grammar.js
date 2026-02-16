/**
 * @file Jai grammar for tree-sitter (editor-targeted rebuild)
 * @author Jim Powers <jim@casapowers.com>
 * @license MIT
 *
 * Minimum grammar that serves highlighting needs.
 * Design: reference/target-highlights.scm is the spec.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * @param {RuleOrLiteral} rule
 */
function commaSep(rule) {
  return optional(commaSep1(rule));
}

/**
 * @param {RuleOrLiteral} rule
 */
function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)));
}

const PREC = {
  ASSIGN: 1,
  RANGE: 2,
  LOGICAL_OR: 3,
  LOGICAL_AND: 4,
  BITOR: 5,
  BITXOR: 6,
  BITAND: 7,
  EQUALITY: 8,
  COMPARATIVE: 9,
  SHIFT: 10,
  ADDITIVE: 11,
  MULTIPLICATIVE: 12,
  UNARY: 13,
  CAST: 14,
  POSTFIX: 15,
  CALL: 16,
  FIELD: 17,
};

export default grammar({
  name: 'jai',

  extras: $ => [
    /\s/,
    $.line_comment,
    $.block_comment,
  ],

  externals: $ => [
    $.block_comment,
    $._here_string_body,
    $._asm_body,
    $._error_sentinel,
    $.backslash_identifier,
    $._trailing_dot_float,
  ],

  supertypes: $ => [
    $._expression,
    $._statement,
  ],

  inline: $ => [
    $._top_level_item,
  ],

  conflicts: $ => [
    [$._statement, $.if_statement],
    [$._statement, $.static_if],
    [$.struct_field, $.declaration],
    [$._declaration_name_list, $.struct_field],
    [$.enum_value, $.declaration],
    [$._enum_member, $.enum_value],
    [$._declaration_name_list, $.enum_value],
    [$.struct_literal],
    [$.array_literal],
    [$.run_directive, $.run_expression],
    [$.insert_directive, $.insert_expression],
    // multi-value assignment: a, b = expr vs declaration name list: a, b : type
    [$._declaration_name_list, $.assignment_statement],
    [$._declaration_name_list, $._expression],
    // enum_definition in both _declaration_value and _expression
    [$._declaration_value, $._expression],
    // #code declaration: semicolon belongs to declaration
    [$.declaration],
    [$.field_initializer, $.assignment_statement],
    [$.field_initializer, $.named_argument],
    [$.field_initializer, $._expression],
    [$.code_expression],
    // Braceless body: binary * vs unary * (and +/-) at condition boundary
    [$.binary_expression, $.unary_expression],
    // Braceless body: call vs parenthesized/lambda at condition boundary
    [$.argument_list, $.parenthesized_expression],
    [$.argument_list, $.lambda_expression],
    // Call expression at condition/iterable boundary (multi-arg calls)
    [$.if_statement, $.call_expression],
    [$.for_statement, $.call_expression],
    [$.while_statement, $.call_expression],
    [$.static_if, $.call_expression],
    // Braceless body: condition/iterable boundary
    [$._statement, $.for_statement],
    [$._statement, $.while_statement],
    // != disambiguation (required for correct tokenization)
    [$.if_statement, $.unary_expression, $.binary_expression],
    [$.for_statement, $.unary_expression, $.binary_expression],
    [$.while_statement, $.unary_expression, $.binary_expression],
    [$.static_if, $.unary_expression, $.binary_expression],
    // Braceless body: postfix operations on condition/iterable boundary
    [$.for_statement, $.unary_expression, $.call_expression],
    [$.for_statement, $.unary_expression, $.field_expression],
    [$.for_statement, $.unary_expression, $.index_expression],
    [$.for_statement, $.unary_expression, $.struct_literal],
    [$.for_statement, $.unary_expression, $.array_literal],
    [$.for_statement, $.unary_expression, $.dereference_expression],
    [$.while_statement, $.unary_expression, $.call_expression],
    [$.while_statement, $.unary_expression, $.field_expression],
    [$.while_statement, $.unary_expression, $.index_expression],
    [$.while_statement, $.unary_expression, $.struct_literal],
    [$.if_statement, $.unary_expression, $.call_expression],
    [$.if_statement, $.unary_expression, $.field_expression],
    [$.if_statement, $.unary_expression, $.index_expression],
    [$.if_statement, $.unary_expression, $.struct_literal],
    [$.static_if, $.unary_expression, $.call_expression],
    [$.static_if, $.unary_expression, $.field_expression],
    [$.static_if, $.unary_expression, $.index_expression],
    [$.static_if, $.unary_expression, $.struct_literal],
    // array_type [N] T vs other bracket uses
    [$.array_type, $.array_literal],
    [$.array_type, $.struct_literal],
    // polymorphic_type optional constraint
    [$.polymorphic_type],
    // for loop: name list vs iterable expression / declaration
    [$.for_statement, $.assignment_statement],
    [$.for_statement, $._declaration_name_list],
    // #foreign optionally consumes library expression
    [$.procedure_definition],
    // struct field override vs other identifier = patterns
    [$.struct_field_override, $.struct_field],
    // struct field using,except(ids) vs parenthesized_expression
    [$.struct_field, $._expression],
    // procedure_type in type positions vs parenthesized_expression
    [$.procedure_type, $.parenthesized_expression],
    [$._type_expression, $.parenthesized_expression],
    [$._type_expression, $.procedure_type],
    [$._type_expression, $.procedure_type, $.parenthesized_expression],
    // parameter name vs bare type expression inside procedure_type params
    [$.parameter, $._expression],
    [$._return_type, $.procedure_type],
    [$.named_return, $._expression],
    [$._return_type, $.parenthesized_expression],
    [$.named_return, $.parameter],
  ],

  word: $ => $.identifier,

  rules: {
    // =========================================================================
    // Source File
    // =========================================================================

    source_file: $ => repeat($._top_level_item),

    _top_level_item: $ => $._statement,

    // =========================================================================
    // Statements
    // =========================================================================

    _statement: $ => choice(
      $.declaration,
      $.assignment_statement,
      $.if_statement,
      $.for_statement,
      $.while_statement,
      $.return_statement,
      $.break_statement,
      $.continue_statement,
      $.remove_statement,
      $.case_statement,
      $.defer_statement,
      $.using_statement,
      $.push_context_statement,
      $.import_directive,
      $.scope_directive,
      $.add_context_directive,
      $.static_if,
      $.run_directive,
      $.assert_directive,
      $.insert_directive,
      $.module_parameters_directive,
      $.placeholder_directive,
      $.through_directive,
      $.asm_block,
      $.expression_statement,
      $.block,
    ),

    declaration: $ => seq(
      repeat($.note),
      optional('using'),
      optional('#no_reset'),
      field('names', $._declaration_name_list),
      choice(
        // name := value  OR  name : = value (spaced form, inferred type)
        seq(choice(':=', seq(':', '=')), commaSep1(field('value', $._expression))),
        // name :: value  OR  name : : value (spaced form, constant)
        seq(choice('::', seq(':', ':')), field('value', $._declaration_value)),
        // name : type = value
        seq(':', field('type', $._type_expression), '=', commaSep1(field('value', $._expression))),
        // name : type : value
        seq(':', field('type', $._type_expression), ':', field('value', $._declaration_value)),
        // name : type = --- (uninitialized)
        seq(':', field('type', $._type_expression), '=', '---'),
        // name : type (default init)
        seq(':', field('type', $._type_expression)),
      ),
      optional(';'),
    ),

    _declaration_name_list: $ => commaSep1(choice($.identifier, $.discard, $.operator_name, $.backtick_identifier)),

    operator_name: $ => seq(
      'operator',
      field('operator', token(choice(
        '+', '-', '*', '/', '%',
        '==', '!=', '<', '<=', '>', '>=',
        '[]', '[]=', '*[]', '*[]=',
        '+=', '-=', '*=', '/=',
      ))),
    ),

    _declaration_value: $ => choice(
      $.procedure_definition,
      $.struct_definition,
      $.enum_definition,
      $.union_definition,
      $.import_expression,
      $._expression,
    ),

    import_expression: $ => prec.right(seq(
      choice('#import', '#load'),
      optional(seq(',', field('modifier', $.identifier))),
      field('path', choice($.string_literal, $.here_string)),
      optional(field('params', seq('(', commaSep($.named_argument), ')'))),
      optional(field('params', seq('(', commaSep($.named_argument), ')'))),
    )),

    // =========================================================================
    // Procedures
    // =========================================================================

    procedure_definition: $ => seq(
      optional(choice('inline', 'no_inline')),
      field('parameters', $.parameter_list),
      optional(seq('->', field('return_type', $._return_type))),
      optional(repeat($.procedure_modifier)),
      optional(seq('#modify', field('modify_body', $.block))),
      choice(
        field('body', $.block),
        seq('#foreign', optional(seq(field('library', $._expression), optional(field('link_name', $.string_literal))))),
        '#intrinsic',
      ),
    ),

    parameter_list: $ => seq('(', commaSep($.parameter), optional(','), ')'),

    parameter: $ => choice(
      // Full form: name : type = default
      seq(
        optional('using'),
        optional(choice('$', '$$')),
        field('name', $.identifier),
        ':',
        optional('..'),
        field('type', $._type_expression),
        optional(seq('=', field('default', $._expression))),
      ),
      // Inferred type: name := default
      seq(
        optional('using'),
        optional(choice('$', '$$')),
        field('name', $.identifier),
        ':=',
        field('default', $._expression),
      ),
    ),

    _return_type: $ =>
      prec.left(commaSep1(choice($.named_return, $._type_expression))),

    named_return: $ => seq(
      field('name', $.identifier),
      ':',
      field('type', $._type_expression),
    ),

    procedure_modifier: _ => choice(
      '#expand', '#c_call', '#no_context', '#symmetric',
      '#no_debug', '#deprecated', '#must', '#compiler',
      '#cpp_method', '#cpp_return_type_is_non_pod', '#no_alias',
      '#dump', '#elsewhere', '#compile_time',
    ),

    // =========================================================================
    // Struct / Enum / Union
    // =========================================================================

    struct_definition: $ => seq(
      'struct',
      optional(field('parameters', $.parameter_list)),
      optional(repeat($.struct_modifier)),
      optional(seq('#modify', field('modify_body', $.block))),
      field('body', $.struct_body),
    ),

    struct_modifier: _ => choice('#packed', '#no_padding', '#type_info_none',
      '#type_info_procedures_are_void_pointers', '#type_info_no_size_complaint'),

    struct_body: $ => seq('{', repeat($._struct_member), '}'),

    _struct_member: $ => choice(
      $.struct_field,
      $.struct_field_override,
      $.declaration,
      $.using_statement,
      $.static_if,
      $.insert_directive,
    ),

    struct_field_override: $ => seq(
      field('target', $._expression),
      '=',
      field('value', $._expression),
      ';',
    ),

    struct_field: $ => prec.dynamic(1, seq(
      optional(choice(
        'using',
        seq('using', ',', choice('except', 'only'), choice(
          seq('(', commaSep1($.identifier), ')'),
          $.array_literal,
        )),
        seq('#as', 'using'),
        seq('using', '#as'),
      )),
      field('names', commaSep1($.identifier)),
      ':',
      field('type', $._type_expression),
      optional(seq('=', field('default', $._expression))),
      ';',
    )),

    enum_definition: $ => seq(
      choice('enum', 'enum_flags'),
      optional(field('backing_type', $._expression)),
      optional(repeat($.enum_modifier)),
      field('body', $.enum_body),
    ),

    enum_modifier: _ => choice('#specified', '#complete'),

    enum_body: $ => seq('{', repeat($._enum_member), '}'),

    _enum_member: $ => choice(
      $.enum_value,
      $.declaration,
      $.static_if,
    ),

    enum_value: $ => prec.dynamic(1, seq(
      field('name', $.identifier),
      optional(seq('::', field('value', $._expression))),
      ';',
    )),

    union_definition: $ => seq(
      'union',
      optional(field('parameters', $.parameter_list)),
      field('body', $.struct_body),
    ),

    discard: _ => '_',

    assignment_statement: $ => prec.right(PREC.ASSIGN, seq(
      commaSep1(field('left', $._expression)),
      field('operator', choice('=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '&&=', '||=')),
      commaSep1(field('right', $._expression)),
      ';',
    )),

    expression_statement: $ => seq($._expression, ';'),

    block: $ => seq('{', repeat($._statement), '}'),

    // =========================================================================
    // Control Flow
    // =========================================================================

    if_statement: $ => prec.right(prec.dynamic(1, seq(
      'if',
      optional('#complete'),
      field('condition', $._expression),
      field('consequence', choice(
        // Case form: if value == { case .X; ...; case .Y; ...; }
        prec(1, seq('==', $.block)),
        $.block,
        seq('then', $._statement),
        prec.dynamic(-1, $._statement),
      )),
      optional(seq('else', field('alternative', choice(
        $.block,
        $.if_statement,
        $.static_if,
        $._statement,
      )))),
    ))),

    for_statement: $ => prec.dynamic(1, seq(
      'for',
      optional(seq(':', field('iterator', $.identifier))),
      optional(choice('<', '*', '<*')),
      optional(seq(commaSep1(choice($.identifier, $.discard)), ':')),
      field('iterable', $._expression),
      field('body', choice($.block, prec.dynamic(-1, $._statement))),
    )),

    while_statement: $ => prec.dynamic(1, seq(
      'while',
      optional(seq(field('name', $.identifier), ':=')),
      field('condition', $._expression),
      field('body', choice($.block, prec.dynamic(-1, $._statement))),
    )),

    return_statement: $ => seq(optional('`'), 'return', optional(commaSep1($._expression)), ';'),

    break_statement: $ => seq(optional('`'), 'break', optional($.identifier), ';'),
    continue_statement: $ => seq(optional('`'), 'continue', optional($.identifier), ';'),
    remove_statement: $ => seq(optional('`'), 'remove', optional($._expression), ';'),

    case_statement: $ => seq('case', optional($._expression), ';'),

    defer_statement: $ => seq(optional('`'), 'defer', $._statement),

    using_statement: $ => seq('using', $._expression, optional(';')),

    push_context_statement: $ => seq(
      'push_context', optional($._expression),
      $.block,
    ),

    // =========================================================================
    // Directives
    // =========================================================================

    import_directive: $ => seq(
      choice('#import', '#load'),
      optional(seq(',', field('modifier', $.identifier))),
      field('path', choice($.string_literal, $.here_string)),
      optional(field('params', seq('(', commaSep($.named_argument), ')'))),
      optional(field('params', seq('(', commaSep($.named_argument), ')'))),
      ';',
    ),

    scope_directive: _ => prec.right(seq(
      choice('#scope_file', '#scope_module', '#scope_export'),
      optional(';'),
    )),

    add_context_directive: $ => seq(
      '#add_context',
      field('name', $.identifier),
      ':',
      field('type', $._type_expression),
      optional(seq('=', field('default', $._expression))),
      ';',
    ),

    static_if: $ => prec.right(prec.dynamic(1, seq(
      '#if',
      optional('#complete'),
      field('condition', $._expression),
      field('consequence', choice(
        prec(1, seq('==', $.block)),
        $.block,
        seq('then', $._statement),
        prec.dynamic(-1, $._statement),
      )),
      optional(seq('else', field('alternative', choice(
        $.block,
        $.static_if,
        $._statement,
      )))),
    ))),

    run_directive: $ => choice(
      seq('#run', $._expression, ';'),
      seq('#run', $.block),
    ),

    assert_directive: $ => seq('#assert', $._expression, optional($.string_literal), ';'),

    insert_directive: $ => prec(1, seq(
      '#insert',
      optional(choice(
        seq(',', $.identifier, optional(seq('(', ')'))),
        $._insert_params,
      )),
      $._expression,
      ';',
    )),

    _insert_params: $ => seq('(', commaSep1(seq(
      choice('break', 'continue', 'remove'),
      '=',
      choice('break', 'continue', 'remove'),
      optional($.identifier),
    )), ')'),

    module_parameters_directive: $ => seq(
      '#module_parameters', '(', commaSep($.parameter), optional(','), ')', ';',
    ),

    placeholder_directive: $ => seq('#placeholder', field('name', $.identifier), ';'),

    through_directive: _ => seq('#through', ';'),

    asm_block: $ => seq('#asm', optional(commaSep1($.identifier)), $._asm_body),

    // =========================================================================
    // Expressions
    // =========================================================================

    _expression: $ => choice(
      $.identifier,
      $.backslash_identifier,
      $.backtick_identifier,
      $.integer_literal,
      $.float_literal,
      alias($._trailing_dot_float, $.float_literal),
      $.string_literal,
      $.boolean_literal,
      $.null_literal,
      $.void_literal,
      $.binary_expression,
      $.unary_expression,
      $.parenthesized_expression,
      $.ifx_expression,
      $.lambda_expression,
      $.call_expression,
      $.field_expression,
      $.index_expression,
      $.cast_expression,
      $.autocast_expression,
      $.dereference_expression,
      $.range_expression,
      $.struct_literal,
      $.array_literal,
      $.array_type,
      $.polymorphic_type,
      $.unary_dot_expression,
      $.char_expression,
      $.run_expression,
      $.code_expression,
      $.here_string,
      $.inline_expression,
      $.compile_time_constant,
      $.type_directive,
      $.library_expression,
      $.bake_expression,
      $.procedure_of_call_expression,
      $.insert_expression,
      $.enum_definition,
    ),

    // procedure_type is NOT in _expression (conflicts with procedure_definition).
    // Instead, it's added to specific type positions via _type_expression.
    _type_expression: $ => choice($._expression, $.procedure_type),

    procedure_type: $ => prec.dynamic(-1, prec.right(seq(
      '(',
      commaSep(choice($.parameter, $._expression)),
      optional(','),
      ')',
      optional(seq('->', field('return_type', $._return_type))),
      optional(repeat($.procedure_modifier)),
    ))),

    ifx_expression: $ => prec.right(seq(
      choice('ifx', '#ifx'), field('condition', $._expression),
      choice(
        seq('then', field('consequence', $._expression), optional(seq('else', field('alternative', $._expression)))),
        seq(field('consequence', $.block), optional(seq('else', field('alternative', choice($.block, $._expression))))),
        seq('else', field('alternative', $._expression)),
      ),
    )),

    lambda_expression: $ => prec.right(PREC.ASSIGN, seq(
      field('parameters', choice(
        $.identifier,
        seq('(', $.identifier, repeat1(seq(',', $.identifier)), optional(','), ')'),
      )),
      '=>',
      field('body', choice($.block, $._expression)),
    )),

    call_expression: $ => prec(PREC.CALL, seq(
      field('function', $._expression),
      field('arguments', $.argument_list),
    )),

    // Argument list allowing ,, (empty positional slots) and ..spread
    // prec(PREC.CALL) ensures argument_list wins over lambda_expression parameters
    // when (id, id) is ambiguous (e.g., in braceless if conditions)
    argument_list: $ => prec(PREC.CALL, seq(
      '(',
      optional(seq(
        optional(choice($.named_argument, $.spread_expression, $._expression)),
        repeat(seq(',', optional(choice($.named_argument, $.spread_expression, $._expression)))),
      )),
      ')',
    )),

    spread_expression: $ => prec(PREC.UNARY, seq('..', field('expression', $._expression))),

    named_argument: $ => seq(
      field('name', $.identifier),
      '=',
      field('value', choice($.spread_expression, $._expression)),
    ),

    field_expression: $ => prec(PREC.FIELD, seq(
      field('object', $._expression),
      '.',
      field('field', $.identifier),
    )),

    index_expression: $ => prec(PREC.POSTFIX, seq(
      field('object', $._expression),
      '[', field('index', $._expression), ']',
    )),

    cast_expression: $ => prec(PREC.CAST, seq(
      'cast',
      optional(seq(',', choice('no_check', 'trunc', 'force'))),
      '(', field('type', $._type_expression), ')',
      field('operand', $._expression),
    )),

    autocast_expression: $ => prec(PREC.CAST, seq(
      'xx',
      optional(seq(',', choice('no_check', 'trunc', 'force'))),
      field('operand', $._expression),
    )),

    dereference_expression: $ => prec(PREC.POSTFIX, seq(
      field('object', $._expression), '.*',
    )),

    range_expression: $ => prec.left(PREC.RANGE, seq(
      field('start', $._expression),
      '..',
      field('end', $._expression),
    )),

    struct_literal: $ => prec(PREC.POSTFIX, seq(
      optional(field('type', $._expression)),
      '.{',
      commaSep(choice($.field_initializer, $._expression)),
      optional(','),
      '}',
    )),

    field_initializer: $ => seq(
      field('name', $.identifier),
      repeat(choice(seq('.', $.identifier), seq('[', $._expression, ']'))),
      '=',
      field('value', $._expression),
    ),

    array_literal: $ => prec(PREC.POSTFIX, seq(
      optional(field('type', $._expression)),
      '.[',
      commaSep($._expression),
      optional(','),
      ']',
    )),

    // Array type: [N] T, [..] T, [] T
    array_type: $ => choice(
      seq('[', field('size', $._expression), ']', field('element', $._expression)),
      seq('[', '..', ']', field('element', $._expression)),
      seq('[', ']', field('element', $._expression)),
    ),

    // Polymorphic type: $T, $$T, $T/Type, $T/interface Type
    polymorphic_type: $ => seq(
      choice('$', '$$'),
      field('name', $.identifier),
      optional(prec(PREC.CAST, seq('/', optional('interface'), field('constraint', $._expression)))),
    ),

    // Unary dot: .MEMBER (enum shorthand)
    unary_dot_expression: $ => seq('.', field('field', $.identifier)),

    // #char "x" (character literal)
    char_expression: $ => seq('#char', field('value', $.string_literal)),

    run_expression: $ => prec.right(seq('#run', $._expression)),

    code_expression: $ => prec.right(seq('#code', choice($.block, $.declaration, $._expression))),

    here_string: $ => seq('#string', optional(seq(',', choice($.identifier, '\\%'))), $._here_string_body),

    inline_expression: $ => prec(PREC.UNARY, seq(
      choice('inline', 'no_inline'),
      field('expression', $._expression),
    )),

    compile_time_constant: _ => token(choice(
      '#caller_location', '#compile_time', '#line', '#filepath',
      '#procedure_name', '#Context', '#this', '#caller_code',
      '#file', '#code,null', '#location',
    )),

    procedure_of_call_expression: $ => prec.right(seq('#procedure_of_call', $._expression)),

    insert_expression: $ => prec.right(seq(
      '#insert',
      optional(choice(
        seq(',', $.identifier, optional(seq('(', ')'))),
        $._insert_params,
      )),
      $._expression,
    )),

    type_directive: $ => prec.right(choice(
      seq('#type', $._type_expression),
      seq('#type', ',', choice('distinct', 'isa'), $._type_expression),
    )),

    library_expression: $ => seq(
      '#library',
      optional(seq(',', choice('system', 'no_static_library'))),
      field('name', $.string_literal),
    ),

    bake_expression: $ => prec.right(seq(
      choice('#bake_arguments', '#bake_constants'),
      field('expression', $._expression),
    )),

    // =========================================================================
    // Notes (Attributes)
    // =========================================================================

    note: $ => seq(
      '@',
      choice($.identifier, $.string_literal),
    ),


    binary_expression: $ => {
      const table = [
        [PREC.LOGICAL_OR, '||'],
        [PREC.LOGICAL_AND, '&&'],
        [PREC.BITOR, '|'],
        [PREC.BITXOR, '^'],
        [PREC.BITAND, '&'],
        [PREC.EQUALITY, choice('==', '!=')],
        [PREC.COMPARATIVE, choice('<', '<=', '>', '>=')],
        [PREC.SHIFT, choice('<<', '>>', '<<<', '>>>')],
        [PREC.ADDITIVE, choice('+', '-')],
        [PREC.MULTIPLICATIVE, choice('*', '/', '%')],
      ];
      return choice(...table.map(([prec_level, op]) =>
        prec.left(prec_level, seq(
          field('left', $._expression),
          field('operator', op),
          field('right', $._expression),
        )),
      ));
    },

    unary_expression: $ => choice(
      prec(PREC.UNARY, seq(
        field('operator', choice('!', '~')),
        field('operand', $._expression),
      )),
      prec.right(PREC.ADDITIVE, seq(
        field('operator', choice('-', '+')),
        field('operand', $._expression),
      )),
      prec.right(PREC.MULTIPLICATIVE, seq(
        field('operator', '*'),
        field('operand', $._expression),
      )),
    ),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    // =========================================================================
    // Literals
    // =========================================================================

    integer_literal: _ => token(choice(
      /0[xX][0-9a-fA-F][0-9a-fA-F_]*/,
      /0[bB][01][01_]*/,
      /0[oO][0-7][0-7_]*/,
      /[0-9][0-9_]*/,
    )),

    float_literal: _ => token(choice(
      /0[hH][0-9a-fA-F][0-9a-fA-F_]*/,
      /[0-9][0-9_]*\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?/,
      /[0-9][0-9_]*[eE][+-]?[0-9][0-9_]*/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?/,
    )),

    string_literal: $ => seq(
      '"',
      repeat(choice(
        $.escape_sequence,
        alias(token.immediate(prec(1, /[^"\\\n]+/)), $.string_content),
      )),
      '"',
    ),

    escape_sequence: _ => token.immediate(choice(
      /\\[nrt0e\\"\/%]/,
      /\\x[0-9a-fA-F]{2}/,
      /\\[d][0-9]{1,3}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
    )),

    boolean_literal: _ => choice('true', 'false'),
    null_literal: _ => 'null',
    void_literal: _ => 'void',

    // =========================================================================
    // Identifiers & Comments
    // =========================================================================

    identifier: _ => /[a-zA-Z_][a-zA-Z0-9_]*/,

    backtick_identifier: $ => seq('`', $.identifier),

    line_comment: _ => token(seq('//', /[^\n]*/)),
    // block_comment handled by external scanner
  },
});
