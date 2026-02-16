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
    [$.field_initializer, $.assignment_statement],
    [$.code_expression],
    // Braceless body: binary * vs unary * (and +/-) at condition boundary
    [$.binary_expression, $.unary_expression],
    // Braceless body: call vs parenthesized at condition boundary
    [$.argument_list, $.parenthesized_expression],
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
      $.static_if,
      $.run_directive,
      $.assert_directive,
      $.insert_directive,
      $.expression_statement,
      $.block,
    ),

    declaration: $ => seq(
      repeat($.note),
      field('names', $._declaration_name_list),
      choice(
        // name := value
        seq(':=', field('value', $._expression)),
        // name :: value (constants, procedures, types)
        seq('::', field('value', $._declaration_value)),
        // name : type = value
        seq(':', field('type', $._expression), '=', field('value', $._expression)),
        // name : type : value
        seq(':', field('type', $._expression), ':', field('value', $._declaration_value)),
        // name : type = --- (uninitialized)
        seq(':', field('type', $._expression), '=', '---'),
        // name : type (default init)
        seq(':', field('type', $._expression)),
      ),
      optional(';'),
    ),

    _declaration_name_list: $ => commaSep1(choice($.identifier, $.discard, $.operator_name)),

    operator_name: $ => seq(
      'operator',
      field('operator', token(choice('+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>=', '[]'))),
    ),

    _declaration_value: $ => choice(
      $.procedure_definition,
      $.struct_definition,
      $.enum_definition,
      $.union_definition,
      $._expression,
    ),

    // =========================================================================
    // Procedures
    // =========================================================================

    procedure_definition: $ => seq(
      field('parameters', $.parameter_list),
      optional(seq('->', field('return_type', $._return_type))),
      optional(repeat($.procedure_modifier)),
      field('body', $.block),
    ),

    parameter_list: $ => seq('(', commaSep($.parameter), ')'),

    parameter: $ => seq(
      optional('using'),
      field('name', $.identifier),
      ':',
      field('type', $._expression),
      optional(seq('=', field('default', $._expression))),
    ),

    _return_type: $ => choice(
      $._expression,
      prec(1, seq('(', commaSep1($._expression), ')')),
    ),

    procedure_modifier: _ => choice(
      '#expand', '#c_call', '#no_context', '#symmetric',
      '#no_debug', '#deprecated', '#must', '#compiler',
      '#foreign', '#intrinsic', '#cpp_method',
      '#cpp_return_type_is_non_pod', '#no_alias',
    ),

    // =========================================================================
    // Struct / Enum / Union
    // =========================================================================

    struct_definition: $ => seq(
      'struct',
      optional(field('parameters', $.parameter_list)),
      optional(repeat($.struct_modifier)),
      field('body', $.struct_body),
    ),

    struct_modifier: _ => choice('#packed', '#no_padding', '#type_info_none',
      '#type_info_procedures_are_void_pointers', '#type_info_no_size_complaint'),

    struct_body: $ => seq('{', repeat($._struct_member), '}'),

    _struct_member: $ => choice(
      $.struct_field,
      $.declaration,
      $.using_statement,
    ),

    struct_field: $ => prec.dynamic(1, seq(
      optional('using'),
      field('names', commaSep1($.identifier)),
      ':',
      field('type', $._expression),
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
      field('left', $._expression),
      field('operator', choice('=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '&&=', '||=')),
      field('right', $._expression),
      ';',
    )),

    expression_statement: $ => seq($._expression, ';'),

    block: $ => seq('{', repeat($._statement), '}'),

    // =========================================================================
    // Control Flow
    // =========================================================================

    if_statement: $ => prec.right(prec.dynamic(1, seq(
      'if', field('condition', $._expression),
      field('consequence', choice($.block, seq('then', $._statement), prec.dynamic(-1, $._statement))),
      optional(seq('else', field('alternative', choice($.block, $._statement)))),
    ))),

    for_statement: $ => prec.dynamic(1, seq(
      'for', optional(field('iterable', $._expression)),
      field('body', choice($.block, prec.dynamic(-1, $._statement))),
    )),

    while_statement: $ => prec.dynamic(1, seq(
      'while', field('condition', $._expression),
      field('body', choice($.block, prec.dynamic(-1, $._statement))),
    )),

    return_statement: $ => seq('return', optional($._expression), ';'),

    break_statement: $ => seq('break', optional($.identifier), ';'),
    continue_statement: $ => seq('continue', optional($.identifier), ';'),
    remove_statement: $ => seq('remove', optional($._expression), ';'),

    case_statement: $ => seq('case', optional($._expression), ';'),

    defer_statement: $ => seq('defer', $._statement),

    using_statement: $ => seq('using', $._expression, ';'),

    push_context_statement: $ => seq(
      'push_context', optional($._expression),
      $.block,
    ),

    // =========================================================================
    // Directives
    // =========================================================================

    import_directive: $ => seq(
      choice('#import', '#load'),
      field('path', $.string_literal),
      optional(seq(',', field('modifier', $.identifier))),
      ';',
    ),

    scope_directive: _ => seq(
      choice('#scope_file', '#scope_module', '#scope_export'), ';',
    ),

    static_if: $ => prec.right(seq(
      '#if', field('condition', $._expression),
      field('consequence', choice($.block, seq('then', $._statement))),
      optional(seq('else', field('alternative', choice($.block, $._statement)))),
    )),

    run_directive: $ => seq('#run', $._expression, ';'),

    assert_directive: $ => seq('#assert', $._expression, ';'),

    insert_directive: $ => seq('#insert', $._expression, ';'),

    // =========================================================================
    // Expressions
    // =========================================================================

    _expression: $ => choice(
      $.identifier,
      $.backslash_identifier,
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
      $.call_expression,
      $.field_expression,
      $.index_expression,
      $.cast_expression,
      $.autocast_expression,
      $.dereference_expression,
      $.range_expression,
      $.struct_literal,
      $.array_literal,
      $.run_expression,
      $.code_expression,
      $.here_string,
      $.inline_expression,
      $.compile_time_constant,
      $.type_directive,
    ),

    ifx_expression: $ => prec.right(seq(
      'ifx', field('condition', $._expression),
      'then', field('consequence', $._expression),
      'else', field('alternative', $._expression),
    )),

    call_expression: $ => prec(PREC.CALL, seq(
      field('function', $._expression),
      field('arguments', $.argument_list),
    )),

    argument_list: $ => seq('(', commaSep($._expression), ')'),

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
      '(', field('type', $._expression), ')',
      field('operand', $._expression),
    )),

    autocast_expression: $ => prec(PREC.CAST, seq(
      'xx', field('operand', $._expression),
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

    run_expression: $ => prec.right(seq('#run', $._expression)),

    code_expression: $ => seq('#code', optional($.block)),

    here_string: $ => seq('#string', optional(seq(',', $.identifier)), $._here_string_body),

    inline_expression: $ => prec(PREC.UNARY, seq(
      choice('inline', 'no_inline'),
      field('expression', $._expression),
    )),

    compile_time_constant: _ => token(choice(
      '#caller_location', '#compile_time', '#line', '#filepath',
      '#procedure_name', '#Context',
    )),

    type_directive: $ => prec.right(seq('#type', $._expression)),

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

    line_comment: _ => token(seq('//', /[^\n]*/)),
    // block_comment handled by external scanner
  },
});
