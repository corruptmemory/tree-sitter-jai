/**
 * @file Jai grammar for tree-sitter
 * @author Jim Powers <jim@casapowers.com>
 * @license MIT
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

/**
 * @param {RuleOrLiteral} rule
 */
function semicolonSep(rule) {
  return seq(rule, repeat(seq(';', rule)), optional(';'));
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
    $._literal,
    $._statement,
  ],

  inline: $ => [
    $._top_level_item,
    $._declaration_value,
    $._literal,
  ],

  conflicts: $ => [
    [$.named_argument, $.assignment_expression],
    [$.source_file, $.declaration],
    [$.pointer_type, $.unary_expression],
    [$.polymorphic_type],
    [$.import_expression],
    [$.import_directive],
    [$._declaration_name, $._expression],
    [$._statement, $.declaration],
    [$._expression_or_list, $.array_literal],
    [$._expression_or_list, $.expression_list],
    [$.capture_list, $.expression_list],
    // insert_directive: was [$._expression, $.insert_expression] before split
    [$.expression_list],
    [$.return_value_list, $.expression_list],
    [$.declaration],
    [$.declaration, $._expression],
    [$.declaration, $.array_literal],
    [$.expression_list, $.array_literal],
    [$._struct_member, $.declaration, $.struct_field],
    [$._enum_member, $.enum_value],
    [$.procedure_type],
    // Braceless body ambiguity: GLR needed because unary operators (+, -, *, etc.)
    // after the condition/iterable expression could extend the expression or start the body.
    // pointer_type added because * can now also be pointer_type (not just unary_expression).
    [$.for_statement, $.unary_expression, $.pointer_type, $.call_expression],
    [$.for_statement, $.unary_expression, $.pointer_type, $.field_expression],
    [$.for_statement, $.unary_expression, $.pointer_type, $.index_expression],
    [$.for_statement, $.unary_expression, $.pointer_type, $.struct_literal],
    // != disambiguation: despite tree-sitter reporting these as "unnecessary", they are
    // required for the lexer to correctly tokenize != (vs ! as unary NOT). Without these,
    // `x := a != b` fails with ERROR at the ! character in ALL expression contexts.
    [$.if_statement, $.unary_expression, $.binary_expression],
    [$.for_statement, $.unary_expression, $.binary_expression],
    [$.while_statement, $.unary_expression, $.binary_expression],
    [$.static_if, $.unary_expression, $.binary_expression],
    [$.if_statement, $.pointer_type, $.binary_expression],
    [$.for_statement, $.pointer_type, $.binary_expression],
    [$.while_statement, $.pointer_type, $.binary_expression],
    [$.static_if, $.pointer_type, $.binary_expression],
    [$._statement, $.for_statement],
    [$._statement, $.if_statement],
    [$._statement, $.while_statement],
    [$._statement, $.static_if],
    [$.parameter_list, $.argument_list],
    [$.parameter_list, $.argument_list, $.procedure_type],
    [$.parameter_list, $.procedure_type],
    [$.procedure_type, $.parenthesized_expression],
    [$.procedure_type, $.argument_list],
    [$.struct_literal],
    [$.array_literal],
    [$.argument_list, $.parenthesized_expression, $.procedure_type],
    [$._expression, $.field_initializer],
    [$._expression, $.lambda_expression],
    [$.procedure_definition],
    [$.binary_expression, $.unary_expression],
    [$.binary_expression, $.unary_expression, $.pointer_type],
    [$.using_statement, $._expression],
    // Type-construction rules now reference _expression, creating ambiguity with postfix ops
    [$.array_type, $.array_literal],
    [$.procedure_type, $.array_literal],
    [$.polymorphic_type, $.array_literal],
    [$.pointer_type, $.array_literal],
    [$.pointer_type, $.struct_literal],
    [$.array_type, $.struct_literal],
    [$.procedure_type, $.struct_literal],
    [$.polymorphic_type, $.struct_literal],
    [$.type_variant, $.array_literal],
    [$.type_variant, $.struct_literal],
    [$.align_directive, $.array_literal],
    [$.note],
    [$._declaration_name, $.named_return_target],
    [$.named_return_target, $._expression],
    [$.named_return_target, $.assignment_capture],
    [$._declaration_name, $.named_return_target, $._expression],
    [$._declaration_name, $.named_return_target, $.assignment_capture],
  ],

  word: $ => $.identifier,

  rules: {
    // =========================================================================
    // Source File
    // =========================================================================

    source_file: $ => repeat($._top_level_item),

    _top_level_item: $ => choice(
      $.declaration,
      $.import_directive,
      $.load_directive,
      $.scope_directive,
      $.static_if,
      $.assert_directive,
      $.placeholder_directive,
      $.module_parameters_directive,
      $.foreign_import_directive,
      $.add_context_directive,
      $.program_export_directive,
      $.run_directive,
      $.expression_statement,
      $.using_statement,
      $.note,
      ';',
    ),

    // =========================================================================
    // Declarations
    // =========================================================================

    declaration: $ => seq(
      repeat($.note),
      optional($.using_modifier),
      optional('#no_reset'),
      field('names', $._declaration_name_list),
      choice(
        // name := value (also handles name : = value with space)
        seq(choice(':=', seq(':', '=')), field('value', $._expression_or_list)),
        // name :: value (also handles name : : value with space)
        seq(choice('::', seq(':', ':')), field('value', $._declaration_value)),
        // name : type = value
        seq(':', field('type', $._expression), '=', field('value', $._expression_or_list)),
        // name : type : value
        seq(':', field('type', $._expression), ':', field('value', $._declaration_value)),
        // name : type = --- (uninitialized)
        seq(':', field('type', $._expression), '=', '---'),
        // name : type (default init) — optionally with #elsewhere/#foreign library
        seq(':', field('type', $._expression), optional(
          field('foreign', choice(
            prec(1, seq(alias($._foreign_keyword, '#foreign'), field('library', choice($.identifier, $.scoped_identifier)))),
            alias($._foreign_keyword, '#foreign'),
          )),
        )),
      ),
      repeat($.note),
    ),

    _declaration_name_list: $ => choice(
      $._declaration_name,
      alias($._multi_declaration_names, $.declaration_name_list),
    ),

    _multi_declaration_names: $ => seq(
      $._declaration_name,
      repeat1(seq(',', $._declaration_name)),
    ),

    _declaration_name: $ => choice(
      $.identifier,
      $.backslash_identifier,
      $.operator_name,
      $.backtick_identifier,
      $.discard,
      $.named_return_target,
    ),

    named_return_target: $ => seq(
      field('name', choice($.identifier, $.discard)),
      field('capture', choice('=', ':')),
    ),

    discard: _ => '_',

    operator_name: $ => seq(
      'operator',
      field('operator', choice(
        '+', '-', '*', '/', '%',
        '==', '!=', '<', '<=', '>', '>=',
        '&&', '||', '!',
        '+=', '-=', '*=', '/=', '%=',
        '&&=', '||=',
        '&=', '|=', '^=', '<<=', '>>=',
        '&', '|', '^', '~',
        '<<', '>>',
        '[]', '[]=', '*[]',
      )),
    ),

    _declaration_value: $ => choice(
      $.procedure_definition,
      $.struct_definition,
      $.enum_definition,
      $.union_definition,
      $.import_expression,
      seq($.using_modifier, $.enum_definition),
      $._expression,
    ),

    // =========================================================================
    // Struct Definition
    // =========================================================================

    struct_definition: $ => seq(
      'struct',
      optional(field('parameters', $.struct_parameters)),
      optional(field('modify', $.modify_block)),
      repeat($.struct_modifier),
      field('body', $.struct_body),
      repeat($.struct_modifier),
    ),

    struct_parameters: $ => seq(
      '(',
      commaSep($.struct_parameter),
      ')',
    ),

    struct_parameter: $ => choice(
      seq(
        optional('$'),
        field('name', $.identifier),
        ':',
        field('type', $._expression),
        optional(seq('=', field('default', $._expression))),
      ),
      // Inferred-type default: param := value
      seq(
        optional('$'),
        field('name', $.identifier),
        choice(':=', seq(':', '=')),
        field('default', $._expression),
      ),
    ),

    struct_modifier: $ => choice(
      '#type_info_none',
      '#type_info_procedures_are_void_pointers',
      '#type_info_no_size_complaint',
      '#no_padding',
      '#packed',
    ),

    struct_body: $ => seq(
      '{',
      repeat($._struct_member),
      '}',
    ),

    _struct_member: $ => choice(
      $.struct_field,
      $.struct_field_override,
      $.declaration,
      $.static_if,
      $.insert_directive,
      $.using_statement,
      $.place_directive,
      $.as_directive,
      $.align_directive,
      $.expression_statement,
      $.note,
      ';',
    ),

    align_directive: $ => seq('#align', $._expression),

    // NOTE: #overlay (field_ref) name: Type causes parse table overflow.
    // Cannot add to _struct_member without exceeding 65535 action limit.
    // Affects: modules/Float16.jai

    as_directive: $ => seq(
      '#as',
      $._struct_member,
    ),

    struct_field_override: $ => seq(
      field('target', choice($.identifier, $.scoped_identifier)),
      '=',
      field('value', $._expression),
      ';',
    ),

    struct_field: $ => prec(1, seq(
      repeat($.note),
      optional($.using_modifier),
      field('names', $._declaration_name_list),
      choice(
        seq(
          ':',
          field('type', $._expression),
          optional(choice(
            seq('=', field('default', $._expression)),
            seq('=', '---'),
          )),
        ),
        // Type-inferred default: name := value
        seq(':=', field('default', $._expression)),
      ),
    )),

    place_directive: $ => seq('#place', field('target', $.identifier), ';'),


    // =========================================================================
    // Enum Definition
    // =========================================================================

    enum_definition: $ => seq(
      choice('enum', 'enum_flags'),
      optional(field('backing_type', $._expression)),
      optional(repeat($.enum_modifier)),
      field('body', $.enum_body),
    ),

    enum_modifier: $ => choice(
      '#specified',
      '#complete',
    ),

    enum_body: $ => seq(
      '{',
      repeat($._enum_member),
      '}',
    ),

    _enum_member: $ => choice(
      $.enum_value,
      $.static_if,
      $.note,
      ';',
    ),

    enum_value: $ => seq(
      repeat($.note),
      field('name', $.identifier),
      optional(seq('::', field('value', $._expression))),
    ),

    // =========================================================================
    // Union Definition
    // =========================================================================

    union_definition: $ => seq(
      'union',
      // Parameterized union: union(name_length:u32=0) { ... }
      optional(field('parameters', $.struct_parameters)),
      // Tagged union: union tag_name: TagType { ... } (0.2.023+)
      optional(seq(
        field('tag_name', $.identifier),
        ':',
        field('tag_type', $._expression),
      )),
      field('body', $.struct_body),
    ),

    // =========================================================================
    // Procedure Definition
    // =========================================================================

    procedure_definition: $ => seq(
      optional('inline'),
      field('parameters', $.parameter_list),
      optional(field('return_type', $.return_type)),
      optional(field('modify', $.modify_block)),
      repeat($.procedure_modifier),
      choice(
        field('body', $.block),
        seq(
          field('foreign', choice(
            prec(1, seq(alias($._foreign_keyword, '#foreign'), field('library', choice($.identifier, $.scoped_identifier)), optional(field('link_name', $.string_literal)))),
            prec(1, seq(alias($._foreign_keyword, '#foreign'), field('link_name', $.string_literal))),
            alias($._foreign_keyword, '#foreign'),
          )),
          repeat($.procedure_modifier),
        ),
      ),
    ),

    parameter_list: $ => seq(
      '(',
      commaSep(choice($.parameter, $.using_parameter)),
      optional(seq(
        ',',
        optional(seq('..', optional($.parameter))),
      )),
      ')',
    ),

    parameter: $ => choice(
      seq(
        optional('#discard'),
        optional('$'),
        optional('$$'),
        field('name', choice($.identifier, $.discard)),
        ':',
        optional('..'),
        field('type', $._expression),
        optional(seq('=', field('default', $._expression))),
      ),
      // Inferred-type default: name := value (or $name := value)
      seq(
        optional('#discard'),
        optional('$'),
        optional('$$'),
        field('name', choice($.identifier, $.discard)),
        choice(':=', seq(':', '=')),
        field('default', $._expression),
      ),
    ),

    using_parameter: $ => seq(
      'using',
      optional(seq(',', choice(
        seq('except', '(', commaSep1($.identifier), ')'),
        seq('only', '(', commaSep1($.identifier), ')'),
      ))),
      optional('#as'),
      $.parameter,
    ),

    return_type: $ => seq(
      '->',
      choice(
        seq('(', $._return_type_list, ')'),
        $._return_type_list,
      ),
    ),

    _return_type_list: $ => commaSep1($._return_type_item),

    _return_type_item: $ => choice(
      // Named return: name: type [= default]
      prec(1, seq(
        field('name', $.identifier),
        ':',
        field('type', $._expression),
        optional(seq('=', field('default', $._expression))),
      )),
      // Named return with := shorthand
      prec(1, seq(
        field('name', $.identifier),
        choice(':=', seq(':', '=')),
        field('default', $._expression),
      )),
      // Unnamed return: type [#must]
      prec.right(seq(
        $._expression,
        optional('#must'),
      )),
    ),

    modify_block: $ => seq(
      '#modify',
      $.block,
    ),

    // Single token for #foreign/#elsewhere — used in procedure_definition
    _foreign_keyword: _ => token(choice('#foreign', '#elsewhere')),

    procedure_modifier: $ => choice(
      '#expand',
      '#c_call',
      '#symmetric',
      '#no_debug',
      '#no_abc',
      '#no_context',
      prec.right(seq('#deprecated', optional($.string_literal))),
      '#must',
      '#compiler',
      '#dump',
      '#compile_time',
      '#no_aoc',
      '#cpp_method',
      '#cpp_return_type_is_non_pod',
      '#no_alias',
      prec.right(seq('#intrinsic', optional($.string_literal))),
    ),

    // =========================================================================
    // Statements
    // =========================================================================

    _statement: $ => choice(
      $.declaration,
      $.expression_statement,
      $.assignment_statement,
      $.if_statement,
      $.if_case_statement,
      $.for_statement,
      $.while_statement,
      $.defer_statement,
      $.return_statement,
      $.break_statement,
      $.continue_statement,
      $.remove_statement,
      $.push_context_statement,
      $.using_statement,
      $.block,
      $.run_directive,
      $.static_if,
      $.assert_directive,
      $.import_directive,
      $.load_directive,
      $.scope_directive,
      $.foreign_import_directive,
      $.program_export_directive,
      $.add_context_directive,
      $.placeholder_directive,
      $.asm_block,
      $.insert_directive,
      $.overflow_check_block,
      $.bytes_directive,
      $.note,
      ';',
    ),

    block: $ => seq('{', repeat($._statement), '}'),

    expression_statement: $ => seq($._expression, ';'),

    assignment_statement: $ => seq(
      field('left', choice($._expression_or_list, $.capture_list)),
      field('operator', choice(
        '=', '+=', '-=', '*=', '/=', '%=',
        '&=', '|=', '^=', '<<=', '>>=',
        '&&=', '||=',
      )),
      field('right', $._expression_or_list),
      ';',
    ),

    // Named return capture list for multi-return assignments:
    //   found, name:, remainder = split_from_left(...)
    // At least one assignment_capture must be present; the rest can be expressions.
    // prec.dynamic(-1) so declaration and expression_list win when both interpretations
    // are valid (e.g., x, y, z := expr could be capture_list or declaration).
    capture_list: $ => prec.dynamic(-1, seq(
      choice($.assignment_capture, $._expression),
      repeat1(seq(',', choice($.assignment_capture, $._expression))),
    )),

    // Only ':' capture form — the '=' capture form (name=, ...) is handled
    // by named_return_target in declaration context (:= and ::).
    assignment_capture: $ => seq(
      field('name', choice($.identifier, $.discard)),
      ':',
    ),

    if_statement: $ => prec.right(prec.dynamic(1, seq(
      'if',
      field('condition', $._expression),
      choice(
        seq(
          field('consequence', $.block),
          optional(seq('else', field('alternative', choice($.block, $.if_statement, $.if_case_statement)))),
        ),
        seq(
          optional('then'),
          field('consequence', prec.dynamic(-1, choice(seq($.declaration, ';'), $._statement))),
          optional(seq('else', field('alternative', choice(seq($.declaration, ';'), $._statement, $.block, $.if_statement, $.if_case_statement)))),
        ),
      ),
    ))),

    if_case_statement: $ => prec(1, seq(
      'if',
      optional('#complete'),
      field('value', $._expression),
      '==',
      '{',
      repeat($.case_clause),
      '}',
    )),

    case_clause: $ => seq(
      'case',
      optional(field('value', $._expression)),
      ';',
      repeat(choice(
        $._statement,
        $.through_directive,
      )),
    ),

    through_directive: _ => '#through',

    for_statement: $ => prec.dynamic(1, seq(
      'for',
      optional(seq(':', field('iterator', $.identifier))),
      optional(choice(
        // Both conditional: *=expr, <=expr
        seq('*=', field('pointer_flag', $._expression), ',', '<=', field('reverse_flag', $._expression)),
        // Both conditional reversed order: <=expr, *=expr
        seq('<=', field('reverse_flag', $._expression), ',', '*=', field('pointer_flag', $._expression)),
        // Conditional pointer only
        seq('*=', field('pointer_flag', $._expression)),
        // Conditional reverse only
        seq('<=', field('reverse_flag', $._expression)),
        // Unconditional both (either order)
        seq(field('reverse', '<'), field('pointer', '*')),
        seq(field('pointer', '*'), field('reverse', '<')),
        // Unconditional reverse only
        field('reverse', '<'),
        // Unconditional pointer only
        field('pointer', '*'),
      )),
      optional(choice(
        seq(field('element', choice($.identifier, $.backtick_identifier)), ',', field('index', choice($.identifier, $.backtick_identifier)), ':'),
        seq(field('element', choice($.identifier, $.backtick_identifier)), ':'),
      )),
      field('iterable', $._expression),
      // Optional loop-body directives (between iterable and body)
      // Source: modules/Hash.jai — `for 0..size-1 #no_abc #no_aoc { }`
      repeat(choice('#no_abc', '#no_aoc')),
      field('body', choice($.block, prec.dynamic(-1, $._statement))),
    )),


    while_statement: $ => seq(
      'while',
      field('condition', choice(
        seq(field('name', $.identifier), ':=', $._expression),
        $._expression,
      )),
      field('body', choice($.block, prec.dynamic(-1, $._statement))),
    ),

    defer_statement: $ => seq(optional('`'), 'defer', $._statement),

    return_statement: $ => seq(
      optional('`'),
      'return',
      optional(choice(
        $.return_value_list,
        $.named_argument,
        $._expression_or_list,
      )),
      ';',
    ),

    return_value_list: $ => seq(
      choice($.named_argument, $._expression),
      repeat1(seq(',', choice($.named_argument, $._expression))),
    ),

    break_statement: $ => seq(
      optional('`'),
      'break',
      optional(field('label', $.identifier)),
      ';',
    ),

    continue_statement: $ => seq(
      optional('`'),
      'continue',
      optional(field('label', $.identifier)),
      ';',
    ),

    remove_statement: $ => seq(optional('`'), 'remove', optional($._expression), ';'),

    push_context_statement: $ => choice(
      seq(
        optional('`'),
        'push_context',
        optional(field('context', $._expression)),
        field('body', $.block),
      ),
      // push_context,defer_pop form — no block body, just expression + semicolon
      // Source: modules/Remap_Context.jai
      seq(
        optional('`'),
        'push_context',
        ',',
        'defer_pop',
        field('context', $._expression),
        ';',
      ),
    ),

    using_statement: $ => choice(
      seq($.using_modifier, $._expression, ';'),
      seq($.using_modifier, $.enum_definition),
    ),

    using_modifier: $ => seq(
      'using',
      optional(seq(',', choice(
        seq('except', $.using_filter_args),
        seq('only', $.using_filter_args),
        seq('map', '(', $.identifier, ')'),
      ))),
      optional('#as'),
    ),

    // Arguments for using,except and using,only
    // Note: bare identifier (using,except NAMES) and #run forms removed to save GLR conflicts
    // Array literal form (.["x", "y"]) uses simplified inline rule to avoid _expression conflicts
    using_filter_args: $ => choice(
      seq('(', commaSep1($.identifier), ')'),
      seq('.[', commaSep1($.string_literal), optional(','), ']'),
    ),

    // =========================================================================
    // Expressions
    // =========================================================================

    _expression: $ => choice(
      $.identifier,
      $.backslash_identifier,
      $.scoped_identifier,
      $._literal,
      $.unary_expression,
      $.binary_expression,
      $.cast_expression,
      $.autocast_expression,
      $.call_expression,
      $.field_expression,
      $.index_expression,
      $.dereference_expression,
      $.parenthesized_expression,
      $.ifx_expression,
      $.lambda_expression,
      $.struct_literal,
      $.array_literal,
      $.unary_dot_expression,
      $.range_expression,
      $.run_expression,
      $.code_expression,
      $.insert_expression,
      $.char_expression,
      $.here_string,
      $.intrinsic_call,
      $.import_expression,
      $.compile_time_constant,
      $.directive_call,
      $.bake_expression,
      $.procedure_of_call_expression,
      $.inline_expression,
      $.library_expression,
      $.procedure_type,
      $.type_variant,
      $.pointer_type,
      $.array_type,
      $.polymorphic_type,
      $.procedure_definition,
      $.enum_definition,
      $.backtick_identifier,
    ),

    _expression_or_list: $ => choice(
      $._expression,
      $.expression_list,
    ),

    expression_list: $ => seq(
      $._expression,
      repeat1(seq(',', $._expression)),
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

      return choice(...table.map(([precedence, operator]) =>
        prec.left(/** @type {number} */(precedence), seq(
          field('left', $._expression),
          field('operator', operator),
          field('right', $._expression),
        )),
      ));
    },

    unary_expression: $ => choice(
      // Non-arithmetic unary operators at full UNARY precedence
      prec(PREC.UNARY, seq(
        field('operator', choice('!', '~')),
        field('operand', $._expression),
      )),
      // Unary +/- at ADDITIVE precedence to create GLR ambiguity with binary +/-,
      // resolved by [$.binary_expression, $.unary_expression] conflict + prec.dynamic.
      // Without this, `if a + b > c { }` misparses as braceless if with unary + body.
      prec.right(PREC.ADDITIVE, seq(
        field('operator', choice('-', '+')),
        field('operand', $._expression),
      )),
      // Unary * at MULTIPLICATIVE to create GLR ambiguity with binary *.
      prec.right(PREC.MULTIPLICATIVE, seq(
        field('operator', '*'),
        field('operand', $._expression),
      )),
    ),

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

    assignment_expression: $ => prec.right(PREC.ASSIGN, seq(
      field('left', $._expression),
      field('operator', choice(
        '=', '+=', '-=', '*=', '/=', '%=',
        '&=', '|=', '^=', '<<=', '>>=',
        '&&=', '||=',
      )),
      field('right', $._expression),
    )),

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
      optional(seq(',,', commaSep1(choice($.named_argument, $._expression)))),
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
      field('field', choice($.identifier, $.backslash_identifier)),
    )),

    index_expression: $ => prec(PREC.POSTFIX, seq(
      field('object', $._expression),
      '[',
      field('index', $._expression),
      ']',
    )),

    dereference_expression: $ => choice(
      prec(PREC.FIELD, seq(
        field('operand', $._expression),
        '.*',
      )),
      // Prefix dereference: (.*) expr
      prec(PREC.UNARY, seq(
        '(', '.*', ')',
        field('operand', $._expression),
      )),
    ),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    ifx_expression: $ => prec.right(seq(
      choice('ifx', '#ifx'),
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
      optional(choice(
        seq('[', field('index', $._expression), ']'),
        seq('.', field('subfield', $.identifier)),
      )),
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

    unary_dot_expression: $ => seq(
      '.',
      field('name', $.identifier),
    ),

    spread_expression: $ => prec(PREC.UNARY, seq(
      '..',
      field('operand', $._expression),
    )),

    range_expression: $ => prec.left(PREC.RANGE, seq(
      field('start', $._expression),
      '..',
      field('end', $._expression),
    )),

    // =========================================================================
    // Type-construction rules (also valid as expressions)
    // =========================================================================

    // Same precedence as unary * to create GLR ambiguity for braceless bodies
    pointer_type: $ => prec.right(PREC.MULTIPLICATIVE, seq(
      '*',
      field('type', $._expression),
    )),

    array_type: $ => choice(
      // Fixed array: [N] Type
      seq('[', field('size', $._expression), ']', field('element', $._expression)),
      // Dynamic array: [..] Type
      seq('[', '..', ']', field('element', $._expression)),
      // Slice / array view: [] Type
      seq('[', ']', field('element', $._expression)),
    ),

    procedure_type: $ => choice(
      // Explicit #type prefix (may or may not have return type)
      seq(
        '#type',
        '(',
        commaSep(choice($.parameter, $._expression)),
        ')',
        optional(seq('->', $._expression)),
        repeat($.procedure_modifier),
      ),
      // Bare procedure type (-> optional; disambiguated by GLR)
      // prec.dynamic(-1) so call_expression wins over parameterized_type
      // when identifier(args) appears inside parentheses. Without this,
      // (func(a)) is parsed as procedure_type(parameterized_type) instead of
      // parenthesized_expression(call_expression). Go grammar uses same pattern.
      prec.dynamic(-1, seq(
        '(',
        commaSep(choice($.parameter, $._expression)),
        ')',
        optional(seq('->', $._expression)),
        repeat($.procedure_modifier),
      )),
    ),

    polymorphic_type: $ => seq(
      '$',
      field('name', $.identifier),
      optional(seq('/', field('constraint', choice(
        seq('interface', $._expression),
        $._expression,
      )))),
    ),

    type_variant: $ => seq(
      '#type',
      ',',
      field('variant', choice('distinct', 'isa')),
      field('type', $._expression),
    ),

    // parameterized_type: DELETED — merged into call_expression (Collapse Step 1)
    // parenthesized_type: DELETED — use parenthesized_expression (Collapse Step 1)

    // =========================================================================
    // Directives & Built-in Expressions
    // =========================================================================

    import_directive: $ => prec(1, seq(
      optional($.using_modifier),
      '#import',
      optional(seq(',', choice('file', 'dir', 'string'))),
      choice(
        seq(
          field('path', $.string_literal),
          optional(field('module_params', $.directive_params)),
          optional(field('program_params', $.directive_params)),
          ';',
        ),
        field('path', $.here_string),
      ),
    )),

    import_expression: $ => prec.right(seq(
      '#import',
      optional(seq(',', choice('file', 'dir', 'string'))),
      field('path', $.string_literal),
      optional(field('module_params', $.directive_params)),
      optional(field('program_params', $.directive_params)),
    )),

    directive_params: $ => seq(
      '(',
      commaSep(choice(
        seq(field('name', $.identifier), '=', field('value', $._expression)),
        $._expression,
      )),
      optional(','),
      ')',
    ),

    load_directive: $ => seq('#load', field('path', $.string_literal)),

    scope_directive: $ => choice('#scope_file', '#scope_module', '#scope_export'),

    run_expression: $ => prec.right(seq('#run', optional(seq(',', $.identifier)), choice(
      $.block,
      // #run -> ReturnType { body } (short-form procedure with no params)
      seq(field('return_type', $.return_type), field('body', $.block)),
      $._expression,
    ))),

    run_directive: $ => prec(1, seq('#run', optional(seq(',', $.identifier)), $.block)),

    static_if: $ => prec.right(choice(
      // Case form: #if value == { case .A; ... } [else ...]
      prec(1, seq(
        '#if',
        optional('#complete'),
        field('value', $._expression),
        '==',
        '{',
        repeat($.case_clause),
        '}',
        optional(seq('else', field('alternative', choice($.block, $.static_if, seq($.declaration, ';'), $._statement)))),
      )),
      // Regular form: #if condition consequence [else alternative]
      seq(
        '#if',
        field('condition', $._expression),
        choice(
          seq('then', field('consequence', $._statement)),
          field('consequence', choice($.block, seq($.declaration, ';'), $._statement)),
        ),
        optional(';'),  // consume trailing semicolon from braceless consequences (e.g. #load) before else
        optional(seq('else', field('alternative', choice($.block, $.static_if, seq($.declaration, ';'), $._statement)))),
      ),
    )),

    insert_expression: $ => prec.right(seq(
      '#insert',
      optional(choice(
        seq(',', 'scope', '(', ')'),
        $.insert_params,
      )),
      $._expression,
    )),

    // Block-terminated #insert forms (no trailing semicolon needed)
    insert_directive: $ => prec(1, seq(
      '#insert',
      optional(choice(
        seq(',', 'scope', '(', ')'),
        $.insert_params,
      )),
      choice(
        seq('->', field('return_type', $._expression), field('body', $.block)),
        $.procedure_definition,
      ),
    )),

    insert_params: $ => seq(
      '(',
      commaSep1(seq(
        field('name', choice($.identifier, 'break', 'continue', 'remove')),
        '=',
        field('value', choice(
          seq('break', optional($.identifier)),
          seq('continue', optional($.identifier)),
          seq('remove', $.identifier),
          seq('#assert', '(', $._expression, ')'),
          $.block,
          $._expression,
        )),
      )),
      ')',
    ),

    // #code [,modifier] body
    code_expression: $ => prec.right(seq('#code', optional(seq(',', $.identifier)), choice(
      $.block,
      $.declaration,
      // #code x = expr (assignment as code literal)
      prec(1, seq(field('left', $.identifier), '=', field('right', $._expression))),
      $._expression,
    ))),

    char_expression: $ => seq('#char', $.string_literal),

    here_string: $ => seq(
      '#string',
      repeat(seq(',', choice('cr', '\\%'))),
      $._here_string_body,
    ),

    assert_directive: $ => choice(
      prec(1, seq(
        '#assert',
        '(',
        field('condition', $._expression),
        optional(seq(',', field('message', $.string_literal))),
        ')',
      )),
      seq(
        '#assert',
        field('condition', $._expression),
        optional(field('message', $.string_literal)),
        ';',
      ),
    ),

    placeholder_directive: $ => seq('#placeholder', field('name', $.identifier)),

    module_parameters_directive: $ => seq(
      '#module_parameters',
      field('module_params', $.module_param_list),
      optional(field('program_params', $.module_param_list)),
      choice($.block, ';'),
    ),

    module_param_list: $ => seq(
      '(',
      commaSep(choice(
        // name: type = default
        seq(
          field('name', $.identifier),
          ':',
          field('type', $._expression),
          optional(seq('=', field('default', $._expression))),
        ),
        // name := default
        seq(
          field('name', $.identifier),
          ':=',
          field('default', $._expression),
        ),
        // bare identifier
        $._expression,
      )),
      optional(','),
      ')',
    ),

    foreign_import_directive: $ => seq(
      '#foreign_import',
      optional(seq(',', choice('system', 'header'))),
      field('path', $.string_literal),
    ),

    program_export_directive: $ => prec.right(1, seq('#program_export', optional($.string_literal))),

    add_context_directive: $ => seq(
      '#add_context',
      optional('#as'),
      optional('using'),
      field('name', $.identifier),
      choice(
        seq(':', field('type', $._expression), optional(seq('=', field('default', $._expression)))),
        seq(':=', field('default', $._expression)),
        seq('::', field('value', $._expression)),
      ),
      ';',
    ),

    intrinsic_call: $ => seq(
      field('function', choice('type_of', 'size_of', 'type_info', 'is_constant', 'initializer_of', '#procedure_name')),
      '(',
      optional(field('argument', $._expression)),
      ')',
    ),

    // EXPERIMENT 8: Use token() to make this ONE parser-level alternative
    compile_time_constant: _ => token(choice(
      '#this', '#caller_location', '#caller_code',
      '#filepath', '#file', '#line', '#compile_time',
      '#code,null', '#Context',
    )),
    directive_call: $ => seq(
      choice('#exists', '#location'),
      '(',
      optional(commaSep1($._expression)),
      ')',
    ),

    bake_expression: $ => seq(
      choice('#bake_arguments', '#bake_constants'),
      field('function', $.identifier),
      '(',
      commaSep(seq(field('name', $.identifier), '=', field('value', $._expression))),
      ')',
    ),

    procedure_of_call_expression: $ => prec(PREC.UNARY, seq(
      '#procedure_of_call',
      field('call', $.call_expression),
    )),

    inline_expression: $ => prec(PREC.UNARY, seq(
      choice('inline', 'no_inline'),
      field('expression', $.call_expression),
    )),

    asm_block: $ => seq(
      '#asm',
      optional(field('features', commaSep1($.identifier))),
      $._asm_body,
    ),

    overflow_check_block: $ => prec(-1, seq(
      choice('#no_aoc', '#no_abc'),
      $.block,
    )),

    bytes_directive: $ => seq('#bytes', $.array_literal, ';'),

    library_expression: $ => seq(
      '#library',
      repeat(seq(',', choice('system', 'no_dll', 'link_always', 'no_static_library'))),
      field('path', $.string_literal),
    ),

    // =========================================================================
    // Literals
    // =========================================================================

    _literal: $ => choice(
      $.integer_literal,
      $.float_literal,
      alias($._trailing_dot_float, $.float_literal),
      $.string_literal,
      $.boolean_literal,
      $.null_literal,
      $.void_literal,
    ),

    integer_literal: _ => token(choice(
      // Hex
      /0[xX][0-9a-fA-F][0-9a-fA-F_]*/,
      // Binary
      /0[bB][01][01_]*/,
      // Octal
      /0[oO][0-7][0-7_]*/,
      // Decimal
      /[0-9][0-9_]*/,
    )),

    float_literal: _ => token(choice(
      // Hex float (IEEE-754)
      /0[hH][0-9a-fA-F][0-9a-fA-F_]*/,
      // Standard float with decimal point
      /[0-9][0-9_]*\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?/,
      // Float with exponent, no decimal
      /[0-9][0-9_]*[eE][+-]?[0-9][0-9_]*/,
      // Decimal point leading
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
    // Comments
    // =========================================================================

    line_comment: _ => token(seq('//', /[^\n]*/)),

    // block_comment is handled by external scanner

    // =========================================================================
    // Notes (Attributes)
    // =========================================================================

    // Notes (@identifier, @"string", @selector(name:)) — metadata annotations.
    // The optional parenthesized arguments handle @selector(name:) for Objective-C bindings.
    // prec(1) to prefer consuming '(' as note arguments rather than leaving it for next rule.
    note: $ => seq('@', choice(
      seq($.identifier, optional(prec(1, seq('(', $.note_arguments, ')')))),
      $.string_literal,
    )),

    // Arguments inside @note(...) — supports Objective-C selector syntax like
    // @selector(windowWillClose:) and @selector(windowDidResize:toSize:)
    note_arguments: _ => /[^)]*/,

    // =========================================================================
    // Identifiers
    // =========================================================================

    identifier: _ => /[a-zA-Z_][a-zA-Z0-9_]*/,

    backtick_identifier: $ => seq('`', $.identifier),

    scoped_identifier: $ => prec(PREC.FIELD, seq(
      field('scope', choice($.identifier, $.scoped_identifier)),
      '.',
      field('name', choice($.identifier, $.backslash_identifier)),
    )),
  },
});
