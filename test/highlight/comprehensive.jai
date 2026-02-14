// ============================================================================
// Enum features
// ============================================================================

// Enum flags with backing type and #specified
Flags :: enum_flags u32 #specified {
// <- type.definition
//       ^ keyword.type
//                  ^ type
//                      ^ keyword.directive
    READ :: 0x1;
//  ^ constant
//          ^ number
    WRITE :: 0x2;
//  ^ constant
    EXEC :: 0x4;
//  ^ constant
}

// Enum with #complete modifier
Direction :: enum #complete {
// <- type.definition
//           ^ keyword.type
//                ^ keyword.directive
    NORTH;
//  ^ constant
    SOUTH;
    EAST;
    WEST;
}

// Enum with explicit values
Priority :: enum u8 {
// <- type.definition
//          ^ keyword.type
//               ^ type
    LOW :: 1;
//  ^ constant
//         ^ number
    MEDIUM :: 5;
    HIGH :: 10;
}

// ============================================================================
// Struct features
// ============================================================================

// Polymorphic struct with parameters and #modify
Container :: struct (T: Type, N: int = 10) #modify {
// <- type.definition
//           ^ keyword.type
//                   ^ variable.parameter
//                            ^ variable.parameter
//                                         ^ keyword.directive
    return true;
//         ^ constant.builtin
} {
    data: [N] T;
//  ^ property
    count: int;
//  ^ property
//         ^ type
}

// Struct with #no_padding
Compact :: struct #no_padding {
// <- type.definition
//         ^ keyword.type
//                ^ keyword.directive
    a: u8;
//  ^ property
//     ^ type
    b: u32;
//  ^ property
}

// Struct with #packed
PackedNode :: struct #packed {
// <- type.definition
//            ^ keyword.type
//                   ^ keyword.directive
    tag: u8;
//  ^ property
    value: s32;
}

// Struct with #type_info_none
OpaqueHandle :: struct #type_info_none {
// <- type.definition
//              ^ keyword.type
//                     ^ keyword.directive
    data: *void;
//  ^ property
//         ^ type
}

// Struct with #place
Overlapped :: struct {
// <- type.definition
    raw: [8] u8;
//  ^ property
    #place raw;
//  ^ keyword.directive
    as_int: s64;
//  ^ property
}

// ============================================================================
// Procedure features
// ============================================================================

// Macro with #expand
my_macro :: () #expand {
// <- function
//              ^ keyword.directive
    `defer free(ptr);
}

// C calling convention
c_callback :: () #c_call #no_context {
// <- function
//               ^ keyword.directive
//                       ^ keyword.directive
}

// Compiler intrinsic
compiler_fn :: () #compiler {
// <- function
//                ^ keyword.directive
}

// Symmetric function
add_things :: (a: int, b: int) -> int #symmetric {
// <- function
//             ^ variable.parameter
//                ^ type
//                     ^ variable.parameter
//                        ^ type
//                                ^ type
//                                    ^ keyword.directive
    return a + b;
}

// Procedure with #no_alias
fast_copy :: (dst: *void, src: *void) #no_alias {
// <- function
//            ^ variable.parameter
//                  ^ type
//                        ^ variable.parameter
//                              ^ type
//                                    ^ keyword.directive
}

// Procedure with #modify block
poly_with_modify :: (x: $T) -> T #modify {
// <- function
//                   ^ variable.parameter
//                       ^ type
//                             ^ type
//                               ^ keyword.directive
    return true;
} {
    return x;
//  ^ keyword.return
}

// Return with #must
must_use :: () -> int #must {
// <- function
//                ^ type
//                    ^ keyword.directive
    return 0;
}

// No debug
nodebug_fn :: () #no_debug {
// <- function
//               ^ keyword.directive
}

// No ABC (array bounds check)
noabc_fn :: () #no_abc {
// <- function
//             ^ keyword.directive
}

// ============================================================================
// Type system
// ============================================================================

// Distinct type
Meters :: #type,distinct float;
// <- constant
//        ^ keyword.directive

// Isa type
SafePtr :: #type,isa *void;
// <- constant
//         ^ keyword.directive

// Procedure type with #type
Callback :: #type (x: int) -> bool;
// <- constant
//          ^ keyword.directive
//                 ^ variable.parameter
//                    ^ type

// Context type parameter
with_context :: (ctx: #Context) {
// <- function
//               ^ variable.parameter
//                    ^ type.builtin
}

// Parameterized type usage
use_params :: () {
// <- function
    p : Pair(int);
//      ^ type
}

// Polymorphic type with interface constraint
constrained :: (x: $T/interface Hashable) -> T {
// <- function
//              ^ variable.parameter
//                 ^ operator
//                  ^ type
//                                           ^ type
    return x;
}

// ============================================================================
// Expression features
// ============================================================================

expr_test :: () {
// <- function

    // Cast with trunc modifier
    a := cast,trunc(u8) 256;
//       ^ keyword
//                  ^ type
//                      ^ number

    // Cast with no_check modifier
    b := cast,no_check(s32) ptr;
//       ^ keyword
//                     ^ type

    // Autocast
    c := xx value;
//       ^ keyword

    // Char literal
    ch := #char "A";
//        ^ keyword.directive
//               ^ string

    // Here string
    s := #string END
//       ^ keyword.directive
hello world
END

    // Code literal
    code := #code { x := 1; };
//          ^ keyword.directive

    // Code with modifier
    typed_code := #code,typed x + 1;
//                ^ keyword.directive

    // Built-in expressions
    t := type_of(x);
//       ^ keyword
    sz := size_of(int);
//        ^ keyword
    ti := type_info(float);
//        ^ keyword
    init := initializer_of(MyStruct);
//          ^ keyword
    ct := is_constant(42);
//        ^ keyword

    // Caller expressions
    loc := #caller_location;
//         ^ keyword.directive
    caller := #caller_code;
//             ^ keyword.directive

    // File and this
    path := #filepath;
//          ^ keyword.directive
    this := #this;
//          ^ keyword.directive

    // Location expression
    info := #location(expr_test);
//          ^ keyword.directive

    // Bake expression
    baked := #bake_arguments print(fmt = "%");
//           ^ keyword.directive

    // Procedure of call
    proc := #procedure_of_call print("hello");
//          ^ keyword.directive
//                             ^ function.call

    // Inline / no_inline
    fast := inline compute(42);
//          ^ keyword
//                 ^ function.call
    slow := no_inline compute(42);
//          ^ keyword
//                    ^ function.call

    // Library expression
    lib := #library "mylib.so";
//         ^ keyword.directive
//                  ^ string

    // Lambda expression
    lambda := x => x + 1;

    // Void literal
    v := void;
//       ^ constant.builtin

    // Unary dot expression (enum value)
    my_enum := .VALUE;
//              ^ variable

    // Spread in call
    result := call(..args);
//                 ^ operator

    // Named arguments
    named := call(x = 5, y = 10);
//                ^ variable
//                       ^ variable

    // Array literal with type
    arr := int.[1, 2, 3];
//              ^ number

    // Struct literal
    v3 := Vector3.{ x = 1.0, y = 2.0 };
//                  ^ property
//                       ^ number.float
//                           ^ property

    // Range expression
    r := 0..10;
//        ^ operator
//          ^ number

    // Index expression
    elem := arr[0];
//              ^ number

    // Field access (after non-identifier to get field_expression, not scoped_identifier)
    field := arr[0].member;
//                  ^ property

    // Dereference
    val := ptr.*;
//            ^ operator

    // Boolean literals
    yes := true;
//         ^ constant.builtin
    no := false;
//        ^ constant.builtin

    // Null literal
    empty := null;
//           ^ constant.builtin

    // Numeric literals
    hex := 0xFF;
//         ^ number
    bin := 0b1010;
//         ^ number
    oct := 0o777;
//         ^ number
    hfloat := 0h3F800000;
//            ^ number.float
    exp := 1e10;
//         ^ number.float
    dec := 3.14;
//         ^ number.float
}

// ============================================================================
// Control flow features
// ============================================================================

control_test :: () {
// <- function

    // For with custom iterator
    for :my_iterator array { }
//  ^ keyword.repeat

    // For with element and index bindings
    for elem, idx: array { }
//  ^ keyword.repeat

    // For with backtick bindings
    for `item, `idx: array { }
//  ^ keyword.repeat
//      ^ operator
//       ^ variable.special
//             ^ operator
//              ^ variable.special

    // While with named binding
    while val := get_next() { }
//  ^ keyword.repeat

    // If-case with #complete
    if #complete value == {
//  ^ keyword.conditional
//     ^ keyword.directive
        case 0;
//      ^ keyword
        case 1;
//      ^ keyword
            #through;
//          ^ keyword.directive
        case;
//      ^ keyword
    }

    // Ifx expression
    result := ifx cond then a else b;
//            ^ keyword.conditional
//                     ^ keyword.conditional
//                            ^ keyword.conditional

    // Multi-declaration
    a, b, c := 1, 2, 3;

    // Discard
    _ := x;
//  ^ comment

    // Typed declaration
    typed : int = 42;
//          ^ type

    // Uninitialized declaration
    uninit : int = ---;

    // Default-initialized declaration
    zeroed : int;
//           ^ type

    // Dynamic array type
    dyn : [..] int;
//             ^ type

    // Slice type
    sl : [] float;
//          ^ type

    // Fixed array type
    fixed : [10] u8;
//               ^ type

    // Pointer type
    ptr : *int;
//        ^ operator
//         ^ type

    // Assignment operators
    x += 1;
//    ^ operator
    x -= 1;
//    ^ operator
    x *= 2;
//    ^ operator
    x /= 2;
//    ^ operator
    x %= 3;
//    ^ operator
    x &= mask;
//    ^ operator
    x |= flag;
//    ^ operator
    x ^= bits;
//    ^ operator
    x <<= 1;
//    ^ operator
    x >>= 1;
//    ^ operator

    // Binary operators
    _ := a + b;
//         ^ operator
    _ := a - b;
//         ^ operator
    _ := a * b;
//         ^ operator
    _ := a / b;
//         ^ operator
    _ := a % b;
//         ^ operator
    _ := a && b;
//         ^ operator
    _ := a || b;
//         ^ operator
    _ := a & b;
//         ^ operator
    _ := a | b;
//         ^ operator
    _ := a ^ b;
//         ^ operator
    _ := a << b;
//         ^ operator
    _ := a >> b;
//         ^ operator
    _ := a < b;
//         ^ operator
    _ := a <= b;
//         ^ operator
    _ := a > b;
//         ^ operator
    _ := a >= b;
//         ^ operator

    // Unary operators
    _ := -x;
//       ^ operator
    _ := !x;
//       ^ operator
    _ := ~x;
//       ^ operator

    // Return
    return;
//  ^ keyword.return
}

// ============================================================================
// Directive features
// ============================================================================

// Placeholder
#placeholder SOME_TYPE
// <- keyword.directive

// Scope export
#scope_export
// <- keyword.directive

// Assert with message
#assert(1 > 0, "math works");
// <- keyword.directive
//               ^ string

// Foreign import
#foreign_import "libc.so";
// <- keyword.import

// Run block
#run { }
// <- keyword.directive

// Static if with else
#if true { } else { }
// <- keyword.directive
//  ^ constant.builtin
//           ^ keyword.conditional

// ============================================================================
// Union definition
// ============================================================================

MultiVal :: union {
// <- type.definition
//          ^ keyword.type
    as_int: s64;
//  ^ property
//          ^ type
    as_float: float64;
//  ^ property
    as_ptr: *void;
//  ^ property
}

// ============================================================================
// Operator overload features
// ============================================================================

operator [] :: inline (a: MyArray, index: int) -> *int {
// <- keyword
//       ^ operator
//                     ^ variable.parameter
//                        ^ type
//                                 ^ variable.parameter
//                                        ^ type
//                                                 ^ type
    return null;
}

operator []= :: (a: *MyArray, index: int, val: int) {
// <- keyword
//       ^ operator
//               ^ variable.parameter
}

// ============================================================================
// Miscellaneous features
// ============================================================================

// Using enum at top level
using Color_Ext :: enum {
//    ^ type.definition
//                 ^ keyword.type
    MAGENTA;
//  ^ constant
    CYAN;
}

// No-reset declaration
#no_reset counter := 0;
// <- keyword.directive

// String with escape sequences
string_test :: () {
// <- function
    s := "hello\nworld\t!\0";
//       ^ string
//             ^ string.escape
//                    ^ string.escape
//                       ^ string.escape
    hex := "\x41\x42";
//          ^ string.escape
    unicode := "\u0041";
//              ^ string.escape
}

// Notes with string
@"json_name"
// <- attribute
note_field :: 0;

// Multiple notes
@Serializable
// <- attribute
@Deprecated
// <- attribute
old_const :: 0;

// Scoped identifier access
scoped_test :: () {
// <- function
    Math.sin(x);
//  ^ module
//       ^ function.call
    Std.Collections.List;
//  ^ module
}

// Complex return types
multi_ret :: () -> result: *u8, count: int, ok: bool {
// <- function
//                          ^ type
//                                     ^ type
//                                              ^ type
    return null, 0, false;
}

// Procedure with using parameter
using_param :: (using obj: *Entity) {
// <- function
//              ^ keyword
//                    ^ variable.parameter
//                          ^ type
}

// Block comment
/* this is a block /* nested */ comment */
// <- comment

// Procedure type as variable type
cb_holder :: () {
// <- function
    callback : #type (x: int) -> bool;
//             ^ keyword.directive
//                    ^ variable.parameter
//                       ^ type
}
