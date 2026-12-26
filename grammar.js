// @ts-check

// The CLI injects the DSL before loading this CommonJS grammar.
const { grammar, alias, choice, field, optional, prec, repeat, repeat1, seq, sym, token } =
  /** @type {typeof globalThis & import('@willbooster/web-tree-sitter/dsl').DSL} */ (globalThis);

/** @typedef {import('@willbooster/web-tree-sitter/dsl').RuleOrLiteral} RuleOrLiteral */
/** @typedef {import('@willbooster/web-tree-sitter/dsl').GrammarSymbols<'value_argument' | 'expression' | '_when_condition' | 'block' | 'statement'>} GrammarSymbols */

const PREC = {
  LOGICAL_OR: 2,
  LOGICAL_AND: 3,
  EQUAL: 4,
  RELATIONAL: 5,
  IN: 6,
  ELVIS: 7,
  INFIX: 8,
  RANGE: 9,
  ADD: 10,
  MULTIPLY: 11,
  AS: 12,
  PREFIX: 13,
  CALL: 14,
  POSTFIX: 14,
};

// Outside strings, character literals, comments and backquoted names, Kotlin allows no other non-ASCII characters than
// letters and digits, so listing those would only grow the lexer. The scanner's `is_identifier_start` and
// `is_identifier_part` accept the same characters.
const PLAIN_NAME = /[a-zA-Z_\u{AA}-\u{10FFFF}][a-zA-Z_0-9\u{AA}-\u{10FFFF}]*/u;

// oxlint-disable-next-line unicorn/prefer-module -- This package is CommonJS, so tree-sitter loads grammar.js as CommonJS.
module.exports = grammar({
  name: 'kotlin',

  conflicts: ($) => [
    [$.modified_type, $.nullable_type],
    [$._named_destructuring_entry, $.annotated_expression],
    [$.type, $.nullable_type],
    [$._context_entry, $.parenthesized_type],
    [$.modified_type, $._receiver_type],
    [$._positional_destructuring_entry, $.annotated_expression],
    [$.annotated_expression, $.when_subject],
    [$.variable_declaration, $.annotated_expression],
    [$.variable_declaration, $.modifiers, $.annotated_expression],
    [$._positional_destructuring_entry, $.primary_expression],
    [$._named_destructuring_entry, $.primary_expression],
    [$._named_destructuring_entry, $._simple_user_type],
    [$._mutable_positional_entry, $._immutable_positional_entry],
    [$._mutable_named_entry, $._immutable_named_entry],
    [$.if_expression, $.parenthesized_expression],
    [$.class_body, $.enum_class_body],

    [$.user_type],
    [$.parameter, $._simple_user_type],
    [$.parameter_modifiers],
    [$.type, $._receiver_type],

    [$.modifiers, $.annotated_expression],

    [$.delegation_specifier, $.type_modifiers],
    [$.parameter_modifiers, $.type_modifiers],
    [$.function_modifier, $._reserved_identifier],
    [$.type_modifiers, $._reserved_identifier],
    [$.variable_declaration, $.type_modifiers],
    [$.variable_declaration],

    [$.class_modifier, $._reserved_identifier],
    [$.platform_modifier, $._reserved_identifier],
    [$.property_modifier, $._reserved_identifier],
    [$.inheritance_modifier, $._reserved_identifier],
    [$.visibility_modifier, $._reserved_identifier],
    [$.member_modifier, $._reserved_identifier],
    [$.parameter_modifier, $._reserved_identifier],

    [$.context_parameters, $._reserved_identifier],
    [$._modifier_context_parameters, $._reserved_identifier],
    [$.context_parameters, $._modifier_context_parameters, $._reserved_identifier],
    [$._context_entry, $._modifier_context_parameters],
    [$._modifier_context_parameters],
    [$.secondary_constructor, $._reserved_identifier],
    [$.enum_entry, $.modifiers],
    [$.constructor_invocation, $._unescaped_annotation],
  ],

  extras: ($) => [/\s/, $.line_comment, sym('block_comment')],

  externals: () => [
    sym('_destructuring_type_start'),
    sym('_semi'),
    sym('block_comment'),
    // also lexed by the scanner, since the generated lexer stops at a NUL character
    sym('line_comment'),
    sym('_not_is'),
    sym('_in'),
    sym('_q_dot'),
    sym('_multiline_string_content'),
    sym('_multi_dollar_string_start'),
    sym('_multi_dollar_multiline_string_start'),
    sym('_multi_dollar_string_content'),
    sym('_multi_dollar_interpolation_start'),
    sym('_multi_dollar_string_end'),
    // used to check if we can parse a comment
    '$',
    // used to check if a modifier alone on its line belongs to a declaration on the next line
    'val',
    // never scanned: it tells the scanner where a primary constructor may start
    sym('_primary_constructor_position'),
    // empty: they enclose a delegation expression in a class header (see `explicit_delegation`)
    sym('_delegation_start'),
    sym('_delegation_end'),
    // empty: they tell the scanner when a statement list, the entries of a `when`, or the member list of a class body
    // opens in braces, and when any closes (see `frames` in the scanner)
    sym('_open_statements'),
    sym('_open_entries'),
    sym('_open_members'),
    sym('_close_braces'),
    sym('_top_level_statement_end'),
    // empty: it ends a context list of types among modifiers, except directly in a statement list (see `modifiers`)
    sym('_context_end'),
    // The word right after the `$` of a string template: a hard keyword other than `this` (see `_template_name`), `this`,
    // or a name. Unlike `PLAIN_NAME`, it ends before a character such as the `€` of `"$price€"`.
    sym('_keyword_reference'),
    sym('_this_reference'),
    sym('_plain_template_name'),
    // never scanned: see `_template_name`
    sym('_keyword_reference_end'),
    sym('_separated_member_start'),
    sym('_unseparated_member_start'),
    sym('_infix_position'),
    sym('_companion_name_position'),
    sym('_try_continuation_position'),
    sym('_import_end'),
    sym('_import_continue'),
    // never scanned: it tells the scanner that a value may follow `return` (see `return_expression`)
    sym('_return_value_position'),
    // valid nowhere, so that an unterminated block comment, which runs to the end of the input, is an error
    sym('_unterminated_block_comment'),
    // a semicolon or nothing before an accessor of a property, which only the scanner tells from a call or an infix function
    sym('_accessor_separator'),
    // never scanned: it tells the scanner that a `(` on the next line does not start a statement
    sym('_next_line_parenthesis'),
    // never scanned: it tells the scanner that a backing field may follow (see `property_declaration`)
    sym('_backing_field_position'),
    '?',
    // the `<` of `type_arguments` and of `super<T>`
    sym('_type_arguments_start'),
    sym('_not_in'),
    // never scanned: it tells the scanner that a trailing lambda may follow on the next line (see `call_expression`)
    sym('_next_line_lambda_position'),
  ],

  // The scanner returns it only before the brace that it found at `_delegation_start`.
  mergeableExternals: () => [sym('_delegation_end')],

  inline: ($) => [$._statements, $._identifier, $._control_structure_body, $._non_function_type],

  precedences: ($) => [
    [$.block, $.lambda_literal],
    [$.function_type, $.nullable_type],
    [$.function_type, $.non_nullable_type],
  ],

  supertypes: ($) => [
    $.class_member_declaration,
    $.declaration,
    $.expression,
    $.primary_expression,
    $.type,
    $.statement,
  ],

  word: ($) => $.identifier,

  // Kotlin's hard keywords are never names. `true`, `false`, `null`, and `typeof` are hard keywords too, but this
  // grammar has no tokens for them, so they still parse as names.
  reserved: {
    global: () => [
      'as',
      'break',
      'class',
      'continue',
      'do',
      'else',
      'for',
      'fun',
      'if',
      'in',
      'interface',
      'is',
      'object',
      'package',
      'return',
      'super',
      'this',
      'throw',
      'try',
      'typealias',
      'val',
      'var',
      'when',
      'while',
    ],
  },

  rules: {
    source_file: ($) =>
      seq(
        optional($.shebang),
        repeat($.file_annotation),
        optional($.package_header),
        repeat($.import),
        // The scanner clears its brace frames after each top-level statement, so that a brace that error recovery
        // consumed affects no later statement.
        repeat(seq($.statement, sym('_semi'), sym('_top_level_statement_end')))
      ),

    file_annotation: ($) =>
      seq(
        '@',
        'file',
        ':',
        choice(seq('[', repeat1($._unescaped_annotation), ']'), $._unescaped_annotation),
        optional(sym('_semi'))
      ),

    package_header: ($) => seq('package', $.qualified_identifier, optional(';')),

    import: ($) =>
      seq(
        'import',
        alias($._import_qualified_identifier, $.qualified_identifier),
        sym('_import_end'),
        optional(choice(seq('.', '*'), seq('as', $.identifier))),
        optional(';')
      ),

    declaration: ($) =>
      choice($.class_declaration, $.object_declaration, $.function_declaration, $.property_declaration, $.type_alias),

    class_declaration: ($) =>
      prec.right(
        seq(
          optional($.modifiers),
          choice('class', seq(optional(seq('fun', optional(sym('_unseparated_member_start')))), 'interface')),
          optional(sym('_unseparated_member_start')),
          field('name', $.identifier),
          optional($.type_parameters),
          optional(seq(optional(sym('_primary_constructor_position')), $.primary_constructor)),
          optional(seq(':', $.delegation_specifiers)),
          optional($.type_constraints),
          optional(choice($.class_body, $.enum_class_body))
        )
      ),

    object_declaration: ($) =>
      prec.right(
        seq(
          optional($.modifiers),
          'object',
          optional(sym('_unseparated_member_start')),
          field('name', $.identifier),
          optional(seq(':', $.delegation_specifiers)),
          optional($.class_body)
        )
      ),

    property_declaration: ($) =>
      prec.right(
        seq(
          optional($.modifiers),
          choice('val', 'var'),
          optional(sym('_separated_member_start')),
          optional($.type_parameters),
          optional(seq(optional($.type_modifiers), $._receiver_type, '.')),
          choice($.variable_declaration, $.multi_variable_declaration),
          optional($.type_constraints),
          optional(
            choice(
              seq('=', $.expression),
              $.property_delegate,
              seq(optional(sym('_backing_field_position')), $.backing_field)
            )
          ),
          repeat(seq(sym('_accessor_separator'), choice($.getter, $.setter)))
        )
      ),

    type_alias: ($) =>
      prec.right(
        seq(
          optional($.modifiers),
          'typealias',
          optional(sym('_separated_member_start')),
          field('type', $.identifier),
          optional($.type_parameters),
          '=',
          $.type
        )
      ),

    companion_object: ($) =>
      seq(
        optional($.modifiers),
        'companion',
        'object',
        optional(sym('_unseparated_member_start')),
        optional(seq(optional(sym('_companion_name_position')), field('name', $.identifier))),
        optional(seq(':', $.delegation_specifiers)),
        optional($.class_body)
      ),

    companion_block: ($) => seq('companion', $.class_body),

    anonymous_initializer: ($) => seq('init', optional(sym('_unseparated_member_start')), $.block),

    secondary_constructor: ($) =>
      seq(
        optional($.modifiers),
        'constructor',
        optional(sym('_unseparated_member_start')),
        $.function_value_parameters,
        optional(seq(':', $.constructor_delegation_call)),
        optional($.block)
      ),

    constructor_delegation_call: ($) => seq(choice('this', 'super'), $.value_arguments),

    type_parameters: ($) => seq('<', commaSep1($.type_parameter), optional(','), '>'),

    type_parameter: ($) => seq(optional($.type_parameter_modifiers), $.identifier, optional(seq(':', $.type))),

    primary_constructor: ($) => seq(optional(seq(optional($.modifiers), 'constructor')), $.class_parameters),

    class_parameters: ($) => seq('(', optionalCommaSep1($.class_parameter), ')'),

    class_parameter: ($) =>
      seq(
        optional(alias($._class_parameter_modifiers, $.modifiers)),
        optional(choice('val', 'var')),
        $._identifier,
        ':',
        $.type,
        optional(seq('=', $.expression))
      ),

    _class_parameter_modifiers: ($) =>
      repeat1(
        choice(
          $.annotation,
          $.visibility_modifier,
          $.inheritance_modifier,
          $.member_modifier,
          $.parameter_modifier,
          $.platform_modifier
        )
      ),

    type_constraints: ($) => prec.right(seq('where', commaSep1($.type_constraint))),

    type_constraint: ($) => prec.right(seq($.identifier, ':', $.type)),

    constructor_invocation: ($) => seq($.user_type, $.value_arguments),

    function_declaration: ($) =>
      prec.right(
        1,
        seq(
          optional($.modifiers),
          'fun',
          optional(sym('_unseparated_member_start')),
          optional($.type_parameters),
          optional(seq(optional($.type_modifiers), $._receiver_type, '.')),
          field('name', $._identifier),
          $.function_value_parameters,
          optional(seq(':', $.type)),
          optional($.type_constraints),
          optional($.function_body)
        )
      ),

    function_value_parameters: ($) =>
      seq(
        '(',
        optionalCommaSep1(seq(optional($.parameter_modifiers), $.parameter, optional(seq('=', $.expression)))),
        ')'
      ),

    // Only the parameters of an anonymous function may omit their type, but the compiler rejects the others anyway.
    parameter: ($) => seq($._identifier, optional(seq(':', $.type))),

    _typed_parameter: ($) => seq($._identifier, ':', $.type),

    delegation_specifiers: ($) => commaSep1($.delegation_specifier),

    delegation_specifier: ($) =>
      prec.right(
        seq(
          repeat($.annotation),
          choice(
            $.constructor_invocation,
            $.explicit_delegation,
            $.type,
            // never parsed: it only marks this position for the scanner, with fewer parse states than an optional marker in
            // `constructor_invocation`, which annotations share
            seq($.user_type, sym('_next_line_parenthesis'))
          )
        )
      ),

    variable_declaration: ($) => prec(1, seq(repeat($.annotation), $._identifier, optional(seq(':', $.type)))),

    multi_variable_declaration: ($) => $._multi_variable_declaration,

    _multi_variable_declaration: ($) =>
      choice(
        seq('(', optionalCommaSep1(alias($._named_destructuring_entry, $.variable_declaration)), ')'),
        seq('[', commaSep1(alias($._positional_destructuring_entry, $.variable_declaration)), optional(','), ']')
      ),

    _positional_destructuring_entry: ($) => seq(repeat($.annotation), $._identifier, optional(seq(':', $.type))),

    _named_destructuring_entry: ($) =>
      seq(repeat($.annotation), $._identifier, optional(seq(':', $.type)), optional(seq('=', $._identifier))),

    destructuring_declaration: ($) =>
      seq(
        optional($.modifiers),
        alias($._mutable_destructuring, $.multi_variable_declaration),
        optional(seq('=', $.expression))
      ),

    _mutable_destructuring: ($) =>
      choice(
        seq('(', commaSep1(alias($._mutable_named_entry, $.variable_declaration)), optional(','), ')'),
        seq('[', commaSep1(alias($._mutable_positional_entry, $.variable_declaration)), optional(','), ']')
      ),

    _mutable_named_entry: ($) =>
      seq(choice('val', 'var'), $._identifier, optional(seq(':', $.type)), optional(seq('=', $._identifier))),

    _mutable_positional_entry: ($) => seq(choice('val', 'var'), $._identifier, optional(seq(':', $.type))),

    _immutable_destructuring: ($) =>
      choice(
        seq('(', commaSep1(alias($._immutable_named_entry, $.variable_declaration)), optional(','), ')'),
        seq('[', commaSep1(alias($._immutable_positional_entry, $.variable_declaration)), optional(','), ']')
      ),

    _immutable_named_entry: ($) =>
      seq('val', $._identifier, optional(seq(':', $.type)), optional(seq('=', $._identifier))),

    _immutable_positional_entry: ($) => seq('val', $._identifier, optional(seq(':', $.type))),

    property_delegate: ($) => seq('by', $.expression),

    backing_field: ($) => prec.right(seq('field', optional(seq(':', $.type)), optional(seq('=', $.expression)))),

    // As in Kotlin, a `{` after the delegation expression starts the class body, never a trailing lambda, also after the
    // last operand of an operator (`B by a ?: b { … }`): the scanner ends the expression before it.
    explicit_delegation: ($) =>
      seq($.type, 'by', sym('_delegation_start'), $.expression, optional(sym('_delegation_end'))),

    getter: ($) => prec.right(seq(optional($.modifiers), 'get', optional(seq($._getter_parameters, $.function_body)))),

    setter: ($) => prec.right(seq(optional($.modifiers), 'set', optional(seq($._setter_parameters, $.function_body)))),

    _getter_parameters: ($) => seq(optional(sym('_next_line_parenthesis')), '(', ')', optional(seq(':', $.type))),

    _setter_parameters: ($) =>
      seq(
        optional(sym('_next_line_parenthesis')),
        '(',
        optional($.parameter_modifiers),
        $.identifier,
        optional(seq(':', $.type)),
        optional(seq('=', $.expression)),
        optional(','),
        ')',
        optional(seq(':', $.type))
      ),

    function_body: ($) => choice($.block, prec.right(seq('=', $.expression))),

    block: ($) => seq('{', sym('_open_statements'), optional($._statements), '}', sym('_close_braces')),

    for_statement: ($) =>
      prec.right(
        seq(
          'for',
          '(',
          repeat($.annotation),
          choice(
            $.variable_declaration,
            $.multi_variable_declaration,
            alias($._immutable_destructuring, $.multi_variable_declaration)
          ),
          'in',
          $.expression,
          ')',
          choice(field('body', $._control_structure_body), ';')
        )
      ),

    while_statement: ($) =>
      prec.right(
        seq('while', '(', field('condition', $.expression), ')', choice(field('body', $._control_structure_body), ';'))
      ),

    do_while_statement: ($) =>
      prec.right(
        seq(
          'do',
          optional(choice(field('body', $._control_structure_body), ';')),
          'while',
          '(',
          field('condition', $.expression),
          ')'
        )
      ),

    class_body: ($) =>
      seq('{', sym('_open_members'), repeat($._class_member_with_separator), '}', sym('_close_braces')),

    _class_member_with_separator: ($) => seq($.class_member_declaration, sym('_semi')),

    class_member_declaration: ($) =>
      choice($.declaration, $.companion_object, $.companion_block, $.anonymous_initializer, $.secondary_constructor),

    _annotations: ($) => repeat1($.annotation),

    enum_class_body: ($) =>
      seq(
        '{',
        sym('_open_members'),
        optionalCommaSep1($.enum_entry),
        optional(seq(';', repeat($._class_member_with_separator))),
        '}',
        sym('_close_braces')
      ),

    // Only annotations can modify an enum entry, and with the full modifier list a `context` after an annotation would
    // start a context parameter list instead of naming the entry.
    enum_entry: ($) =>
      seq(
        optional(alias($._annotations, $.modifiers)),
        $._identifier,
        optional($.value_arguments),
        optional($.class_body)
      ),

    value_arguments: ($) => valueArguments($, '('),

    value_argument: ($) => prec(1, seq(optional(seq($._identifier, '=')), choice($.expression, $.spread_expression))),

    _statements: ($) => seq($.statement, repeat(seq(sym('_semi'), $.statement)), optional(sym('_semi'))),

    statement: ($) => choice($.declaration, $.destructuring_declaration, $.expression),

    // Modifiers before a declaration may also read as an annotated expression statement (`@A (b)`) or, for modifier
    // keywords that `_reserved_identifier` accepts, as names, and both readings parse, so the one in which they modify
    // the declaration takes dynamic precedence, as in Kotlin.
    modifiers: ($) =>
      prec.dynamic(
        1,
        prec.right(
          repeat1(
            choice(
              $.annotation,
              $.class_modifier,
              $.member_modifier,
              $.function_modifier,
              $.property_modifier,
              $.visibility_modifier,
              $.inheritance_modifier,
              $.parameter_modifier,
              $.platform_modifier,
              alias($._modifier_context_parameters, $.context_parameters)
            )
          )
        )
      ),

    class_modifier: () => choice('enum', 'sealed', 'annotation', 'data', 'inner', 'value'),

    function_modifier: () => prec.right(choice('tailrec', 'operator', 'infix', 'inline', 'external', 'suspend')),

    property_modifier: () => 'const',

    visibility_modifier: () => choice('public', 'private', 'protected', 'internal'),

    inheritance_modifier: () => choice('abstract', 'final', 'open'),

    member_modifier: () => choice('override', 'lateinit'),

    parameter_modifiers: ($) => repeat1(choice($.annotation, $.parameter_modifier)),

    parameter_modifier: () => choice('vararg', 'noinline', 'crossinline'),

    reification_modifier: () => 'reified',

    platform_modifier: () => choice('expect', 'actual'),

    type_modifiers: ($) => prec.right(repeat1(choice($.annotation, 'suspend'))),

    annotation: ($) =>
      choice(
        seq('@', optional($.use_site_target), $._unescaped_annotation),
        seq('@', optional($.use_site_target), '[', repeat1($._unescaped_annotation), ']')
      ),

    use_site_target: () =>
      seq(choice('all', 'field', 'property', 'get', 'set', 'receiver', 'param', 'setparam', 'delegate'), ':'),

    // As in Kotlin, a `(` right after an annotation's name always starts its arguments; lexing it as a separate immediate
    // token keeps an annotated parenthesized expression from being read there. After whitespace, Kotlin's reading
    // depends on the context, so both readings remain.
    _unescaped_annotation: ($) =>
      choice($.constructor_invocation, alias($._annotation_invocation, $.constructor_invocation), $.user_type),

    _annotation_invocation: ($) => seq($.user_type, alias($._annotation_arguments, $.value_arguments)),

    _annotation_arguments: ($) => valueArguments($, alias(token.immediate('('), '(')),

    type: ($) => choice($._non_function_type, $.function_type, $.modified_type),

    modified_type: ($) => seq($.type_modifiers, choice($._non_function_type, $.function_type)),

    _non_function_type: ($) => choice($.user_type, $.nullable_type, $.non_nullable_type, $.parenthesized_type),

    user_type: ($) => sep1($._simple_user_type, '.'),

    _simple_user_type: ($) => prec.right(seq($._identifier, optional($.type_arguments))),

    nullable_type: ($) => seq($._non_function_type, '?'),

    non_nullable_type: ($) => seq($.user_type, '&', $.user_type),

    _receiver_type: ($) => choice($.user_type, $.parenthesized_type, $.nullable_type),

    // `a<B>(c)` also reads as comparisons (`a < B > (c)`). As in Kotlin, a `<` starts type arguments where they can be
    // read to their `>`, which the scanner tells.
    type_arguments: ($) =>
      seq(alias(sym('_type_arguments_start'), '<'), commaSep1($.type_projection), optional(','), '>'),

    type_projection: ($) => choice(seq(repeat($.variance_modifier), $.type), '*'),

    function_type: ($) =>
      seq(
        optional($.context_parameters),
        optional(seq($._receiver_type, '.')),
        $.function_type_parameters,
        '->',
        $.type
      ),

    // Context parameters (`context(scope: Scope)`, Kotlin 2.2) and the older context receivers (`context(Scope)`).
    context_parameters: ($) => seq('context', $._type_list),

    _context_entry: ($) => choice(seq(optional($.parameter_modifiers), alias($._typed_parameter, $.parameter)), $.type),

    // Directly in a statement list, Kotlin reads `context(…)` with only types as a call, e.g. before a local declaration
    // on the next line, so the scanner ends such a list among modifiers only elsewhere. A list with a named parameter
    // cannot be a call.
    _modifier_context_parameters: ($) =>
      seq(
        'context',
        '(',
        choice(
          seq(commaSep1($.type), optional(','), ')', sym('_context_end')),
          seq(
            repeat(seq($.type, ',')),
            seq(optional($.parameter_modifiers), alias($._typed_parameter, $.parameter)),
            repeat(seq(',', $._context_entry)),
            optional(','),
            ')'
          )
        )
      ),

    function_type_parameters: ($) => $._type_list,

    _type_list: ($) => seq('(', optionalCommaSep1($._context_entry), ')'),

    parenthesized_type: ($) => seq('(', $.type, ')'),

    assignment: ($) =>
      prec.right(
        seq(
          field('left', $.expression),
          field('operator', choice('=', '+=', '-=', '*=', '/=', '%=')),
          field('right', $.expression)
        )
      ),

    expression: ($) =>
      choice(
        $.primary_expression,
        $.index_expression,
        $.return_expression,
        $.throw_expression,
        $.continue_expression,
        $.break_expression,
        $.assignment,
        $.for_statement,
        $.while_statement,
        $.do_while_statement
      ),

    primary_expression: ($) =>
      choice(
        $._identifier,
        $.string_literal,
        $.multiline_string_literal,
        $.character_literal,
        $.number_literal,
        $.float_literal,
        $.object_literal,
        $.collection_literal,
        $.navigation_expression,
        $.binary_expression,
        $.unary_expression,
        $.annotated_expression,
        $.labeled_expression,
        $.call_expression,
        $.in_expression,
        $.is_expression,
        $.as_expression,
        $.infix_expression,
        $.range_expression,
        $.if_expression,
        $.parenthesized_expression,
        $.this_expression,
        $.super_expression,
        $.when_expression,
        $.try_expression,
        $.callable_reference,
        $.lambda_literal,
        $.anonymous_function
      ),

    unary_expression: ($) =>
      choice(
        prec.right(
          PREC.PREFIX,
          seq(field('operator', choice('++', '--', '+', '-', '!')), field('argument', $.expression))
        ),
        prec.left(PREC.POSTFIX, seq(field('argument', $.expression), field('operator', choice('++', '--', '!!'))))
      ),

    annotated_expression: ($) => prec.right(seq($.annotation, $.expression)),

    labeled_expression: ($) => prec.right(seq($.label, $.expression)),

    binary_expression: ($) => {
      /** @type {[string, number][]} */
      const table = [
        ['+', PREC.ADD],
        ['-', PREC.ADD],
        ['*', PREC.MULTIPLY],
        ['/', PREC.MULTIPLY],
        ['%', PREC.MULTIPLY],
        ['||', PREC.LOGICAL_OR],
        ['&&', PREC.LOGICAL_AND],
        ['!=', PREC.EQUAL],
        ['!==', PREC.EQUAL],
        ['==', PREC.EQUAL],
        ['===', PREC.EQUAL],
        ['>', PREC.RELATIONAL],
        ['>=', PREC.RELATIONAL],
        ['<=', PREC.RELATIONAL],
        ['<', PREC.RELATIONAL],
        ['?:', PREC.ELVIS],
      ];

      return choice(
        ...table.map(([operator, precedence]) => {
          return prec.left(
            precedence,
            seq(field('left', $.expression), field('operator', operator), field('right', $.expression))
          );
        })
      );
    },

    in_expression: ($) =>
      prec.left(
        PREC.IN,
        seq(field('left', $.expression), choice('in', alias(sym('_not_in'), '!in')), field('right', $.expression))
      ),

    is_expression: ($) =>
      prec.left(
        PREC.IN,
        seq(field('left', $.expression), choice('is', alias(sym('_not_is'), '!is')), field('right', $.type))
      ),

    as_expression: ($) =>
      prec.left(PREC.AS, seq(field('left', $.expression), choice('as', 'as?'), field('right', $.type))),

    spread_expression: ($) => seq('*', $.expression),

    range_expression: ($) => prec.left(PREC.RANGE, seq($.expression, choice('..', '..<'), $.expression)),

    infix_expression: ($) =>
      prec.left(PREC.INFIX, seq($.expression, optional(sym('_infix_position')), $.identifier, $.expression)),

    // Right-associative so that a trailing lambda after arguments belongs to the same call (`f(x) { … }`), as in
    // Kotlin, instead of calling the result of `f(x)`.
    call_expression: ($) =>
      prec.right(
        PREC.CALL,
        seq(
          $.expression,
          optional($.type_arguments),
          choice(
            $.value_arguments,
            // Only after arguments may a trailing lambda start on the next line.
            seq(optional(seq($.value_arguments, optional(sym('_next_line_lambda_position')))), $.annotated_lambda)
          )
        )
      ),

    annotated_lambda: ($) => seq(repeat($.annotation), optional($.label), $.lambda_literal),

    lambda_literal: ($) =>
      seq(
        '{',
        sym('_open_statements'),
        optional(seq(optional($.lambda_parameters), '->')),
        optionalSep1($.statement, sym('_semi')),
        '}',
        sym('_close_braces')
      ),

    lambda_parameters: ($) => seq(commaSep1($._lambda_parameter), optional(',')),

    _lambda_parameter: ($) =>
      choice($.variable_declaration, alias($._destructuring_lambda_parameter, $.multi_variable_declaration)),

    _destructuring_lambda_parameter: ($) =>
      seq(
        choice($._multi_variable_declaration, $._immutable_destructuring),
        optional(seq(alias(sym('_destructuring_type_start'), ':'), field('type', $.type)))
      ),

    anonymous_function: ($) =>
      prec.right(
        seq(
          optional($.context_parameters),
          'fun',
          optional(seq(optional($.type_modifiers), $._receiver_type, '.')),
          $.function_value_parameters,
          optional(seq(':', $.type)),
          optional($.type_constraints),
          $.function_body
        )
      ),

    index_expression: ($) => prec(PREC.CALL, seq($.expression, '[', commaSep1($.expression), optional(','), ']')),

    this_expression: ($) => seq(choice('this', seq('this@', $.identifier))),

    super_expression: ($) =>
      prec.right(
        choice(
          'super',
          seq('super', alias(sym('_type_arguments_start'), '<'), $.type, '>'),
          seq('super@', $.identifier),
          seq('super', alias(sym('_type_arguments_start'), '<'), $.type, '>', token.immediate('@'), $.identifier)
        )
      ),

    if_expression: ($) =>
      prec.right(
        seq(
          'if',
          '(',
          field('condition', $.expression),
          ')',
          choice(
            field('consequence', $._control_structure_body),
            ';',
            seq(
              optional(field('consequence', $._control_structure_body)),
              optional(';'),
              'else',
              choice(field('alternative', $._control_structure_body), ';')
            )
          )
        )
      ),

    // Unlike Kotlin's grammar, this excludes declarations, which the compiler rejects here anyway: allowing them
    // lets declarations nest in every expression context and exceeds tree-sitter's limit of 65535 parse states.
    _control_structure_body: ($) => choice($.block, $.expression),

    parenthesized_expression: ($) => seq('(', $.expression, ')'),

    collection_literal: ($) => seq('[', optionalCommaSep1($.expression), ']'),

    when_expression: ($) =>
      seq(
        'when',
        optional($.when_subject),
        '{',
        sym('_open_entries'),
        repeat(choice($.when_entry, seq(alias($._unseparated_when_entry, $.when_entry), $._else_when_entries))),
        '}',
        sym('_close_braces')
      ),

    // The scanner puts no separator before an `else` other than `else ->`, since it cannot tell whether an `if` at the
    // end of a statement body takes it. As in Kotlin, such an `if` takes it, `if_expression` being right-associative, and
    // otherwise the `else` starts the next entry, so a statement body needs no separator before an entry that starts so.
    // A semicolon before such an `else` is likewise the literal `;`, which `if_expression` takes first.
    _unseparated_when_entry: ($) => whenEntry($, whenEntryHead($), seq(field('body', $.statement), optional(';'))),

    // Unlike `repeat`, this right recursion lets a separator follow every statement body that `else` may follow, so the
    // parse states of those bodies merge with those of other statements instead of duplicating every expression state.
    _else_when_entries: ($) =>
      choice(
        alias($._else_when_entry, $.when_entry),
        seq(alias($._unseparated_else_when_entry, $.when_entry), $._else_when_entries)
      ),

    _unseparated_else_when_entry: ($) => whenEntry($, 'else', seq(field('body', $.statement), optional(';'))),

    _else_when_entry: ($) => whenEntry($, 'else', whenEntryBody($)),

    when_subject: ($) =>
      seq('(', optional(seq(repeat($.annotation), 'val', $.variable_declaration, '=')), $.expression, ')'),

    when_entry: ($) => whenEntry($, whenEntryHead($), whenEntryBody($)),

    _when_condition: ($) => choice($.expression, $.range_test, $.type_test),

    range_test: ($) => seq(choice(alias(sym('_in'), 'in'), alias(sym('_not_in'), '!in')), $.expression),

    type_test: ($) => seq(choice('is', alias(sym('_not_is'), '!is')), $.type),

    try_expression: ($) =>
      seq(
        'try',
        $.block,
        choice(
          seq(
            repeat1(prec.right(seq($.catch_block, optional(sym('_try_continuation_position'))))),
            optional($.finally_block)
          ),
          $.finally_block
        )
      ),

    catch_block: ($) => seq('catch', '(', repeat($.annotation), $.identifier, ':', $.type, optional(','), ')', $.block),

    finally_block: ($) =>
      choice(prec(1, seq(sym('_try_continuation_position'), 'finally', $.block)), seq('finally', $.block)),

    return_expression: ($) =>
      prec.right(
        seq(
          choice('return', seq('return@', field('label', $.identifier))),
          optional(sym('_return_value_position')),
          optional($.expression)
        )
      ),

    throw_expression: ($) => prec.right(seq('throw', $.expression)),

    continue_expression: ($) => choice('continue', seq('continue@', field('label', $.identifier))),

    break_expression: ($) => choice('break', seq('break@', field('label', $.identifier))),

    callable_reference: ($) =>
      prec(
        PREC.CALL,
        seq(optional(seq($.expression, optional($.type_arguments), optional('?'))), '::', choice($.identifier, 'class'))
      ),

    navigation_expression: ($) =>
      prec(
        PREC.CALL,
        seq(
          $.expression,
          choice('.', alias(sym('_q_dot'), '?.')),
          choice($.identifier, $.this_expression, $.parenthesized_expression)
        )
      ),

    object_literal: ($) => seq('object', optional(seq(':', $.delegation_specifiers)), $.class_body),

    string_literal: ($) =>
      choice(
        seq(
          '"',
          repeat(
            choice(
              alias(
                choice(token.immediate(prec(2, seq('\\', /[^bnrt'"\\$]/))), token.immediate(prec(1, /[^"\\$]+/)), '$'),
                sym('string_content')
              ),
              $.escape_sequence,
              $.interpolation
            )
          ),
          '"'
        ),
        seq(
          sym('_multi_dollar_string_start'),
          repeat(
            choice(
              alias(sym('_multi_dollar_string_content'), sym('string_content')),
              $.escape_sequence,
              alias($._multi_dollar_interpolation, $.interpolation)
            )
          ),
          sym('_multi_dollar_string_end')
        )
      ),

    multiline_string_literal: ($) =>
      choice(
        seq(
          '"""',
          repeat(choice(alias(sym('_multiline_string_content'), sym('string_content')), $.interpolation)),
          '"""'
        ),
        seq(
          sym('_multi_dollar_multiline_string_start'),
          repeat(
            choice(
              alias(sym('_multi_dollar_string_content'), sym('string_content')),
              alias($._multi_dollar_interpolation, $.interpolation)
            )
          ),
          sym('_multi_dollar_string_end')
        )
      ),

    interpolation: ($) => choice(seq('$', $._template_name), seq('${', $.expression, '}')),

    _template_name: ($) =>
      choice(
        // Immediate so that it outranks the string content that would otherwise absorb the name.
        alias(choice(sym('_plain_template_name'), token.immediate(prec(2, /`[^\r\n`]+`/))), $.identifier),
        alias(sym('_this_reference'), $.this_expression),
        // As in Kotlin, another hard keyword after `$` is an error: the scanner lexes it, and the grammar then expects
        // `_keyword_reference_end`, which is never scanned. The first alias keeps a name required in `interpolation`; the
        // second makes the end visible when error recovery inserts it as missing, which a hidden token would not be.
        seq(
          alias(sym('_keyword_reference'), $.identifier),
          alias(sym('_keyword_reference_end'), 'keyword_reference_end')
        )
      ),

    // In a string prefixed with n dollars (Kotlin 2.1), exactly n dollars start an interpolation; the scanner
    // returns them as one token only where they do.
    _multi_dollar_interpolation: ($) =>
      seq(
        sym('_multi_dollar_interpolation_start'),
        choice($._template_name, seq(token.immediate('{'), $.expression, '}'))
      ),

    character_literal: ($) => seq("'", choice(token.immediate(prec(1, /[^'\\\r\n]/)), $.escape_sequence), "'"),

    escape_sequence: () => token.immediate(prec(1, seq('\\', choice(/[^xu0-7]/, /u[0-9a-fA-F]{4}/)))),

    number_literal: () => {
      const decimalDigits = /[0-9](_*[0-9])*/;
      const hexDigits = /[0-9a-fA-F](_*[0-9a-fA-F])*/;
      const binDigits = /[01](_*[01])*/;

      return token(
        seq(choice(decimalDigits, seq(/0[xX]/, hexDigits), seq(/0[bB]/, binDigits)), optional(/([lL]|[uU][lL]?)/))
      );
    },

    float_literal: () => {
      const exponent = /[eE][+-]?[0-9](_*[0-9])*/;
      const decimalDigits = /[0-9](_*[0-9])*/;

      return token(
        seq(
          choice(
            seq(decimalDigits, exponent, optional(/[fF]/)),
            seq(optional(decimalDigits), '.', decimalDigits, optional(exponent), optional(/[fF]/)),
            seq(decimalDigits, /[fF]/)
          )
        )
      );
    },

    variance_modifier: () => choice('in', 'out'),

    type_parameter_modifiers: ($) => repeat1(choice($.reification_modifier, $.variance_modifier, $.annotation)),

    _import_qualified_identifier: ($) => seq($.identifier, repeat(seq(sym('_import_continue'), '.', $.identifier))),

    qualified_identifier: ($) => seq($.identifier, repeat(seq('.', $.identifier))),

    label: () => token(seq(PLAIN_NAME, '@')),

    _identifier: ($) => choice($.identifier, $._reserved_identifier),

    identifier: () => token(choice(PLAIN_NAME, /`[^\r\n`]+`/)),

    _reserved_identifier: ($) =>
      alias(
        choice(
          'abstract',
          'actual',
          'annotation',
          'const',
          'constructor',
          'crossinline',
          'data',
          'enum',
          'expect',
          'external',
          'final',
          'get',
          'infix',
          'inline',
          'inner',
          'internal',
          'lateinit',
          'noinline',
          'open',
          'operator',
          'out',
          'override',
          'private',
          'protected',
          'public',
          'sealed',
          'set',
          'suspend',
          'tailrec',
          'value',
          'vararg',
          'context'
        ),
        $.identifier
      ),

    shebang: () => /#!.*/,

    line_comment: () => token(seq('//', /.*/)),
  },
});

/**
 * @param {RuleOrLiteral} rule
 * @param {RuleOrLiteral} separator
 */
function sep1(rule, separator) {
  return seq(rule, repeat(seq(separator, rule)));
}

/**
 * @param {RuleOrLiteral} rule
 * @param {RuleOrLiteral} separator
 */
function optionalSep1(rule, separator) {
  return optional(seq(rule, repeat(seq(separator, rule)), optional(separator)));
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
function optionalCommaSep1(rule) {
  return optional(seq(rule, repeat(seq(',', rule)), optional(',')));
}

/**
 * Creates the arguments of a call or an annotation.
 *
 * @param {GrammarSymbols} $
 * @param {RuleOrLiteral} open
 *
 */
function valueArguments($, open) {
  return seq(open, optionalCommaSep1($.value_argument), ')');
}

/**
 * @param {GrammarSymbols} $
 * @param {RuleOrLiteral} head
 * @param {RuleOrLiteral} body
 */
function whenEntry($, head, body) {
  return seq(head, optional(seq('if', field('guard', $.expression))), '->', body);
}

/**
 * @param {GrammarSymbols} $
 */
function whenEntryHead($) {
  return choice(seq(commaSep1(field('condition', $._when_condition)), optional(',')), 'else');
}

/**
 * @param {GrammarSymbols} $
 */
function whenEntryBody($) {
  // The scanner leaves a semicolon before an `else` entry to the literal `;` (see `_unseparated_when_entry`).
  return choice(
    seq(field('body', $.block), optional(choice(sym('_semi'), ';'))),
    seq(field('body', $.statement), sym('_semi'))
  );
}
