/**
 * @file Jai grammar for tree-sitter
 * @author Jim Powers <jim@casapowers.com>
 * @license MIT
 *
 * Ground-up rebuild: bare-bones skeleton.
 * Build order: literals → expressions → declarations → statements → procedures → types → directives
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
    $._declaration_value,
  ],

  conflicts: $ => [
    [$._statement, $.declaration],
    [$._declaration_name, $._expression],
    [$._statement, $.if_statement],
    [$.named_argument, $.assignment_statement],
    // parameter_list (name: type) vs argument_list (expr) after (
    [$.parameter_list, $.argument_list],
    [$.procedure_definition],
    [$.declaration],
    [$.declaration, $._expression],
    [$._struct_member, $.declaration, $.struct_field],
    [$.struct_field_override, $.assignment_statement],
    [$._declaration_name, $.struct_field],
    [$._enum_member, $.enum_value],
    [$._declaration_name, $.enum_value],
    // field_initializer (name = value) vs named_argument
    [$.field_initializer, $.named_argument],
    // struct_literal needs GLR for optional type prefix
    [$.struct_literal],
    // array_literal needs GLR for optional type prefix
    [$.array_literal],
    // polymorphic_type optional constraint
    [$.polymorphic_type],
    // declaration type vs array_literal/struct_literal continuation
    [$.declaration, $.array_literal],
    [$.declaration, $.struct_literal],
    [$.polymorphic_type, $.array_literal],
    [$.polymorphic_type, $.struct_literal],
    // Binary * vs unary * (braceless bodies, ifx/if condition boundary)
    [$.binary_expression, $.unary_expression],
    // Braceless body: for/while/if condition boundary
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
    // call_expression(argument_list) vs parenthesized_expression vs procedure_type
    [$.argument_list, $.parenthesized_expression, $.procedure_type],
    // procedure_type bare form conflicts
    [$.procedure_type],
    [$.parameter_list, $.argument_list, $.procedure_type],
    [$.parameter_list, $.procedure_type],
    [$.procedure_type, $.argument_list],
    [$.procedure_type, $.parenthesized_expression],
    // array_type element vs array_literal/struct_literal continuation
    [$.array_type, $.array_literal],
    [$.array_type, $.struct_literal],
    [$.procedure_type, $.array_literal],
    [$.procedure_type, $.struct_literal],
    // procedure_modifier: #deprecated with optional string
    [$.procedure_modifier],
    // type_variant ending expression vs literal continuation
    [$.type_variant, $.array_literal],
    [$.type_variant, $.struct_literal],
    // cast_expression value vs literal continuation
    [$.cast_expression, $.array_literal],
    [$.cast_expression, $.struct_literal],
    // static_if like if_statement
    [$._statement, $.static_if],
    // run_directive vs run_expression
    [$.run_directive, $.run_expression],
    // insert_directive optional params
    [$.insert_directive],
    // code_expression optional body
    [$.code_expression],
    // add_context_directive :: form
    [$._expression, $.add_context_directive],
    // bake_expression: call_expression as argument vs continuing expression
    [$._expression, $.bake_expression],
    [$._expression, $.procedure_of_call],
    // inline_expression ending expression vs literal continuation
    [$.inline_expression, $.array_literal],
    [$.inline_expression, $.struct_literal],
    // insert_params vs parameter_list/argument_list
    [$.insert_params, $.parameter_list],
    [$.insert_params, $.argument_list],
    [$.insert_params, $.parameter_list, $.argument_list],
    [$.insert_params, $.procedure_type],
    [$.insert_params, $.parameter_list, $.procedure_type],
    [$.insert_params, $.argument_list, $.procedure_type],
    [$.insert_params, $.parameter_list, $.argument_list, $.procedure_type],
    [$.insert_params, $.parenthesized_expression, $.procedure_type],
    // lambda (ids) => expr vs parenthesized_expression and parameter_list
    [$.lambda_expression, $.parameter_list],
    [$._expression, $.lambda_expression],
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
      $.expression_statement,
      $.declaration,
      $.block,
      $.if_statement,
      $.for_statement,
      $.while_statement,
      $.return_statement,
      $.assignment_statement,
      $.break_statement,
      $.continue_statement,
      $.remove_statement,
      // Directives
      $.import_directive,
      $.load_directive,
      $.scope_directive,
      $.run_directive,
      $.static_if,
      $.assert_directive,
      $.foreign_import_directive,
      $.insert_directive,
      $.asm_block,
      $.using_statement,
      $.defer_statement,
      $.push_context_statement,
      $.placeholder_directive,
      $.add_context_directive,
      $.module_parameters_directive,
      $.program_export_directive,
      $.case_statement,
      $.through_directive,
    ),

    through_directive: _ => prec.right(seq('#through', optional(';'))),

    expression_statement: $ => seq($._expression, ';'),

    block: $ => seq('{', repeat($._statement), '}'),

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

    case_statement: $ => seq(
      'case',
      optional($._expression),
      ';',
    ),

    for_statement: $ => prec.dynamic(1, seq(
      'for',
      optional(seq(
        optional(choice('<', '*', '<*')),
        field('binding', seq(
          optional(seq(field('name', $.identifier), optional(seq(',', field('index', $.identifier))), ':')),
        )),
        optional(seq(':', field('iterator', $.identifier))),
      )),
      field('iterable', $._expression),
      field('body', choice(
        $.block,
        prec.dynamic(-1, $._statement),
      )),
    )),

    while_statement: $ => prec.dynamic(1, seq(
      'while',
      optional(seq(field('name', $.identifier), ':=')),
      field('condition', $._expression),
      field('body', choice(
        $.block,
        prec.dynamic(-1, $._statement),
      )),
    )),

    return_statement: $ => seq(
      optional('`'),
      'return',
      optional(commaSep1($._expression)),
      ';',
    ),

    assignment_statement: $ => seq(
      field('left', commaSep1($._expression)),
      field('operator', choice(
        '=',
        '+=', '-=', '*=', '/=', '%=',
        '&=', '|=', '^=', '<<=', '>>=',
        '&&=', '||=',
      )),
      field('right', commaSep1($._expression)),
      ';',
    ),

    break_statement: $ => seq(optional('`'), 'break', optional($._expression), ';'),
    continue_statement: $ => seq(optional('`'), 'continue', ';'),
    remove_statement: $ => seq('remove', optional($._expression), ';'),

    using_statement: $ => seq('using', $._expression, ';'),
    defer_statement: $ => seq('defer', $._statement),
    push_context_statement: $ => seq('push_context', optional($._expression), field('body', $.block)),

    // =========================================================================
    // Declarations
    // =========================================================================

    _declaration_name: $ => choice(
      $.identifier,
      $.discard,
      $.operator_name,
    ),

    operator_name: $ => seq(
      'operator',
      field('operator', choice(
        '+', '-', '*', '/', '%',
        '==', '!=', '<', '<=', '>', '>=',
        '[]', '[]=',
        '<<', '>>',
        '+=', '-=', '*=', '/=', '%=',
        '&=', '|=', '^=', '<<=', '>>=',
        token('*[]'),
      )),
    ),

    _declaration_name_list: $ => choice(
      $._declaration_name,
      seq($._declaration_name, repeat1(seq(',', $._declaration_name))),
    ),

    declaration: $ => seq(
      repeat($.note),
      optional('using'),
      optional('#no_reset'),
      field('names', $._declaration_name_list),
      choice(
        // name := value  (or value1, value2 for multi-return)
        seq(choice(':=', seq(':', '=')), field('value', commaSep1($._expression))),
        // name :: value (constants, procedures, types)
        seq(choice('::', seq(':', ':')), field('value', $._declaration_value)),
        // name : type = value  (or value1, value2)
        seq(':', field('type', $._expression), '=', field('value', commaSep1($._expression))),
        // name : type : value
        seq(':', field('type', $._expression), ':', field('value', $._declaration_value)),
        // name : type = --- (uninitialized)
        seq(':', field('type', $._expression), '=', '---'),
        // name : type (default init)
        seq(':', field('type', $._expression)),
      ),
      optional(';'),
    ),

    _declaration_value: $ => choice(
      $.procedure_definition,
      $.struct_definition,
      $.enum_definition,
      $.union_definition,
      $._expression,
    ),

    discard: _ => '_',

    // =========================================================================
    // Expressions
    // =========================================================================

    _expression: $ => choice(
      $.identifier,
      $.backslash_identifier,
      $.scoped_identifier,
      $.integer_literal,
      $.float_literal,
      alias($._trailing_dot_float, $.float_literal),
      $.string_literal,
      $.boolean_literal,
      $.null_literal,
      $.void_literal,
      $.binary_expression,
      $.unary_expression,
      $.call_expression,
      $.field_expression,
      $.index_expression,
      $.parenthesized_expression,
      $.unary_dot_expression,
      $.procedure_definition,
      // Type construction
      $.array_type,
      $.procedure_type,
      $.type_variant,
      // Advanced expressions
      $.cast_expression,
      $.autocast_expression,
      $.dereference_expression,
      $.polymorphic_type,
      $.range_expression,
      $.struct_literal,
      $.array_literal,
      $.ifx_expression,
      $.lambda_expression,
      // Directive expressions
      $.run_expression,
      $.code_expression,
      $.char_expression,
      $.here_string,
      $.import_expression,
      $.compile_time_constant,
      $.directive_call,
      $.intrinsic_call,
      $.library_expression,
      $.bake_expression,
      $.inline_expression,
      $.backtick_identifier,
      $.procedure_of_call,
    ),

    backtick_identifier: $ => seq('`', $.identifier),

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
      // Standard unary: !, ~, -
      prec(PREC.UNARY, seq(
        field('operator', choice('!', '~')),
        field('operand', $._expression),
      )),
      // Unary + and - at ADDITIVE precedence (braceless body support later)
      prec.right(PREC.ADDITIVE, seq(
        field('operator', choice('-', '+')),
        field('operand', $._expression),
      )),
      // Unary * at MULTIPLICATIVE (dereference / pointer)
      prec.right(PREC.MULTIPLICATIVE, seq(
        field('operator', '*'),
        field('operand', $._expression),
      )),
    ),

    call_expression: $ => prec(PREC.CALL, seq(
      field('function', $._expression),
      field('arguments', $.argument_list),
    )),

    argument_list: $ => seq(
      '(',
      commaSep(choice(
        $.named_argument,
        $.spread_expression,
        $._expression,
      )),
      optional(','),
      ')',
    ),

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
      '[',
      field('index', $._expression),
      ']',
    )),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    scoped_identifier: $ => prec(PREC.FIELD, seq(
      field('scope', $.identifier),
      '.',
      field('name', $.identifier),
    )),

    unary_dot_expression: $ => seq(
      '.',
      field('field', $.identifier),
    ),

    // Type construction & advanced expressions

    cast_expression: $ => prec(PREC.CAST, seq(
      'cast',
      optional(seq(',', choice('no_check', 'trunc', 'force', 'no_check,trunc'))),
      '(',
      field('type', $._expression),
      choice(
        seq(')', field('value', $._expression)),
        seq(',', field('value', $._expression), ')'),
      ),
    )),

    autocast_expression: $ => prec(PREC.CAST, seq(
      'xx',
      optional(seq(',', choice('no_check', 'trunc', 'force'))),
      field('value', $._expression),
    )),

    dereference_expression: $ => prec(PREC.FIELD, seq(
      field('operand', $._expression),
      '.*',
    )),

    polymorphic_type: $ => seq(
      '$',
      field('name', $.identifier),
      optional(seq('/', field('constraint', $._expression))),
    ),

    range_expression: $ => prec.left(PREC.RANGE, seq(
      field('start', $._expression),
      '..',
      field('end', $._expression),
    )),

    ifx_expression: $ => prec.right(seq(
      'ifx',
      field('condition', $._expression),
      optional(choice(
        seq('then', field('then', choice($.block, $._expression))),
        field('then', $.block),
        field('then', prec.dynamic(-1, $._expression)),
      )),
      optional(seq('else', field('else', choice($.block, $._expression)))),
    )),

    lambda_expression: $ => prec.right(choice(
      seq(field('parameter', $.identifier), '=>', field('body', choice($.block, $._expression))),
      seq('(', commaSep1(field('parameter', $.identifier)), ')', '=>', field('body', choice($.block, $._expression))),
    )),

    struct_literal: $ => prec(PREC.POSTFIX, seq(
      optional(field('type', $._expression)),
      '.{',
      commaSep(choice(
        $.field_initializer,
        $._expression,
      )),
      optional(','),
      '}',
    )),

    field_initializer: $ => seq(
      field('name', $.identifier),
      '=',
      field('value', $._expression),
    ),

    array_literal: $ => seq(
      optional(field('type', $._expression)),
      '.[',
      commaSep($._expression),
      optional(','),
      ']',
    ),

    spread_expression: $ => prec(PREC.UNARY, seq(
      '..',
      field('operand', $._expression),
    )),

    // =========================================================================
    // Directives — Statement-level
    // =========================================================================

    import_directive: $ => seq(
      '#import',
      optional(seq(',', choice('file', 'dir', 'string'))),
      field('path', choice($.string_literal, $.here_string)),
      optional(field('params', $.directive_params)),
      ';',
    ),

    import_expression: $ => prec.right(seq(
      '#import',
      optional(seq(',', choice('file', 'dir', 'string'))),
      field('path', choice($.string_literal, $.here_string)),
      optional(field('params', $.directive_params)),
    )),

    directive_params: $ => seq(
      '(',
      commaSep(choice($.named_argument, $._expression)),
      ')',
    ),

    load_directive: $ => seq('#load', field('path', $.string_literal), ';'),

    scope_directive: _ => prec.right(seq(choice('#scope_file', '#scope_module', '#scope_export'), optional(';'))),

    run_directive: $ => seq(
      '#run',
      optional(seq(',', choice('stallable'))),
      choice(
        field('body', $.block),
        seq(field('value', $._expression), ';'),
      ),
    ),

    run_expression: $ => prec.right(seq(
      '#run',
      optional(seq(',', choice('stallable'))),
      choice(
        field('body', $.block),
        field('value', $._expression),
      ),
    )),

    static_if: $ => prec.right(seq(
      '#if',
      optional('#complete'),
      field('condition', $._expression),
      field('consequence', choice(
        // Case form: #if value == { case .X; ...; }
        prec(1, seq('==', $.block)),
        $.block,
        seq('then', $._statement),
      )),
      optional(seq('else', field('alternative', choice(
        $.block,
        $.static_if,
        $._statement,
      )))),
    )),

    assert_directive: $ => seq(
      '#assert',
      field('condition', $._expression),
      optional(seq(',', field('message', $.string_literal))),
      ';',
    ),

    foreign_import_directive: $ => seq(
      '#foreign_import',
      optional(seq(',', choice('system', 'header'))),
      field('path', $.string_literal),
      ';',
    ),

    insert_directive: $ => prec.right(seq(
      '#insert',
      optional($.insert_params),
      choice(
        seq('->', field('type', $._expression), field('body', $.block)),
        field('body', $.block),
        seq(field('value', $._expression), ';'),
      ),
    )),

    insert_params: $ => seq(
      '(',
      commaSep(choice($.named_argument, $._expression)),
      ')',
    ),

    asm_block: $ => seq(
      '#asm',
      commaSep($.identifier),
      $._asm_body,
    ),

    placeholder_directive: $ => prec.right(seq('#placeholder', $.identifier, optional(';'))),

    add_context_directive: $ => seq(
      '#add_context',
      optional('#as'),
      optional('using'),
      field('name', $.identifier),
      choice(
        seq(':', field('type', $._expression), optional(seq('=', field('default', $._expression))), ';'),
        seq(choice(':=', seq(':', '=')), field('value', $._expression), ';'),
        seq(choice('::', seq(':', ':')), field('value', $._declaration_value), ';'),
      ),
    ),

    module_parameters_directive: $ => seq(
      '#module_parameters',
      '(',
      commaSep($.parameter),
      ')',
      optional(seq('(', commaSep($.parameter), ')')),
      choice($.block, ';'),
    ),

    program_export_directive: $ => prec.right(seq(
      '#program_export',
      optional($.string_literal),
    )),

    // =========================================================================
    // Directives — Expression-level
    // =========================================================================

    code_expression: $ => prec.right(seq(
      '#code',
      optional(seq(',', 'null')),
      optional(choice(
        field('body', $.block),
        field('value', $._expression),
      )),
    )),

    char_expression: $ => seq('#char', field('value', $.string_literal)),

    here_string: $ => seq(
      '#string',
      optional(seq(',', choice('cr', '\\%'))),
      $._here_string_body,
    ),

    compile_time_constant: _ => token(choice(
      '#this',
      '#caller_location',
      '#caller_code',
      '#filepath',
      '#file',
      '#line',
      '#compile_time',
      '#code,null',
      '#Context',
    )),

    directive_call: $ => seq(
      choice('#exists', '#location'),
      '(',
      commaSep($._expression),
      ')',
    ),

    // #procedure_of_call takes a call expression (not general expr list)
    procedure_of_call: $ => seq(
      '#procedure_of_call',
      field('target', $.call_expression),
    ),

    intrinsic_call: $ => seq(
      field('function', choice('type_of', 'size_of', 'type_info', 'is_constant', 'initializer_of', '#procedure_name')),
      '(',
      optional($._expression),
      ')',
    ),

    library_expression: $ => seq(
      '#library',
      optional(seq(',', choice('system', 'no_dll', 'link_always', 'no_static_library'))),
      field('path', $.string_literal),
    ),

    bake_expression: $ => seq(
      choice('#bake_arguments', '#bake_constants'),
      field('target', $.call_expression),
    ),

    inline_expression: $ => seq(
      choice('inline', 'no_inline'),
      field('value', $._expression),
    ),

    // =========================================================================
    // Type Construction
    // =========================================================================

    array_type: $ => choice(
      // Fixed: [N] Type
      seq('[', field('size', $._expression), ']', field('element', $._expression)),
      // Dynamic: [..] Type
      seq('[', '..', ']', field('element', $._expression)),
      // Slice: [] Type
      seq('[', ']', field('element', $._expression)),
    ),

    procedure_type: $ => choice(
      // Explicit: #type (params) -> ret modifiers
      seq(
        '#type',
        '(',
        commaSep(choice($.parameter, $._expression)),
        ')',
        optional(seq('->', commaSep1($._expression))),
        repeat($.procedure_modifier),
      ),
      // Bare: (params) -> ret modifiers (disambiguated by GLR)
      prec.dynamic(-1, seq(
        '(',
        commaSep(choice($.parameter, $._expression)),
        ')',
        optional(seq('->', commaSep1($._expression))),
        repeat($.procedure_modifier),
      )),
    ),

    type_variant: $ => seq(
      '#type', ',',
      field('variant', choice('distinct', 'isa')),
      field('type', $._expression),
    ),

    // =========================================================================
    // Procedures
    // =========================================================================

    procedure_definition: $ => seq(
      optional(choice('inline', 'no_inline')),
      field('parameters', $.parameter_list),
      optional(field('return_type', $.return_type)),
      repeat($.procedure_modifier),
      optional(field('modify', seq('#modify', $.block))),
      choice(
        field('body', $.block),
        // Foreign procedure: #foreign [library] ["link_name"]
        seq(
          field('foreign', choice(
            prec(1, seq('#foreign', field('library', $.identifier), optional(field('link_name', $.string_literal)))),
            prec(1, seq('#foreign', field('link_name', $.string_literal))),
            '#foreign',
          )),
        ),
      ),
    ),

    parameter_list: $ => seq(
      '(',
      commaSep($.parameter),
      optional(','),
      ')',
    ),

    parameter: $ => choice(
      // name: type [= default]
      seq(
        optional('using'),
        optional(choice('$', '$$')),
        field('name', choice($.identifier, $.discard)),
        ':',
        optional('..'),
        field('type', $._expression),
        optional(seq('=', field('default', $._expression))),
      ),
      // name := default (inferred type)
      seq(
        optional('using'),
        optional(choice('$', '$$')),
        field('name', choice($.identifier, $.discard)),
        choice(':=', seq(':', '=')),
        field('default', $._expression),
      ),
    ),

    return_type: $ => seq(
      '->',
      commaSep1($._return_type_item),
    ),

    _return_type_item: $ => choice(
      // Named return: name: type
      prec(1, seq(
        field('name', $.identifier),
        ':',
        field('type', $._expression),
      )),
      // Unnamed return: type [#must]
      prec.right(seq(
        $._expression,
        optional('#must'),
      )),
    ),

    procedure_modifier: $ => choice(
      '#expand',
      '#c_call',
      '#symmetric',
      '#no_debug',
      '#no_abc',
      '#no_context',
      '#must',
      '#compiler',
      '#no_aoc',
      '#no_alias',
      '#compile_time',
      '#cpp_method',
      '#cpp_return_type_is_non_pod',
      '#dump',
      seq('#deprecated', optional($.string_literal)),
      seq('#intrinsic', optional($.string_literal)),
    ),

    // =========================================================================
    // Struct / Enum / Union
    // =========================================================================

    struct_definition: $ => seq(
      'struct',
      optional(field('parameters', seq('(', commaSep($.parameter), ')'))),
      repeat($.struct_modifier),
      optional(field('modify', seq('#modify', $.block))),
      field('body', $.struct_body),
      repeat($.struct_modifier),
    ),

    struct_modifier: _ => choice(
      '#packed', '#type_info_none', '#no_padding',
      '#type_info_procedures_are_void_pointers',
      '#type_info_no_size_complaint',
    ),

    struct_body: $ => seq('{', repeat($._struct_member), '}'),

    _struct_member: $ => choice(
      $.struct_field,
      $.struct_field_override,
      $.declaration,
    ),

    struct_field: $ => seq(
      optional(choice('using', seq('using', '#as'), seq('#as', 'using'))),
      field('names', commaSep1($.identifier)),
      ':',
      field('type', $._expression),
      optional(choice(
        seq('=', field('default', $._expression)),
        seq('=', '---'),
      )),
      ';',
    ),

    struct_field_override: $ => seq(
      field('field', $._expression),
      '=',
      field('value', $._expression),
      ';',
    ),

    enum_definition: $ => seq(
      choice('enum', 'enum_flags'),
      optional(field('backing_type', $._expression)),
      repeat($.enum_modifier),
      field('body', $.enum_body),
    ),

    enum_modifier: _ => choice('#specified', '#complete'),

    enum_body: $ => seq('{', repeat($._enum_member), '}'),

    _enum_member: $ => choice(
      $.enum_value,
      $.declaration,
    ),

    enum_value: $ => seq(
      field('name', $.identifier),
      optional(seq('::', field('value', $._expression))),
      ';',
    ),

    union_definition: $ => seq(
      'union',
      optional(seq(
        field('tag_name', $.identifier),
        ':',
        field('tag_type', $._expression),
      )),
      field('body', $.struct_body),
    ),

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
    // Notes (Attributes)
    // =========================================================================

    note: $ => seq(
      '@',
      choice(
        field('name', $.identifier),
        field('name', $.string_literal),
      ),
      optional(seq('(', optional(/[^)]*/), ')')),
    ),

    // =========================================================================
    // Identifiers
    // =========================================================================

    identifier: _ => /[a-zA-Z_][a-zA-Z0-9_]*/,

    // =========================================================================
    // Comments
    // =========================================================================

    line_comment: _ => token(seq('//', /[^\n]*/)),
    // block_comment handled by external scanner
  },
});
