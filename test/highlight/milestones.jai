// Mixed named/unnamed return values
decode :: () -> string, success: bool {
// <- function
//              ^ type

}

// Module parameters with := defaults
#module_parameters(DC_DEBUG := false);
// <- keyword.directive

// Run with comma modifier
#run,stallable build();
// <- keyword.directive

// Procedure with #no_aoc modifier
random_get :: () -> u64 #no_aoc {
// <- function
//                  ^ type
//                      ^ keyword.directive
}

// Prefix dereference
deref_test :: () {
// <- function
    count := (.*) cast(*s64) data;
//                ^ keyword
//                      ^ type
}

// Using #as in struct field
Inheritor :: struct {
//           ^ keyword.type
    using #as base: Entity;
//  ^ keyword
//        ^ keyword.directive
//                  ^ type
}

// Using,except with identifiers
Filtered :: struct {
// <- type.definition
    using,except(a, b) inner: Inner;
//  ^ keyword
//                             ^ type
}

// Unary plus operator
math_test :: () {
// <- function
    line("A", +dist, -dist);
//            ^ operator
//                   ^ operator
}

// Import with string modifier
#import,string "code";
// <- keyword.import

// Compound logical assignment
compound_test :: () {
// <- function
    success &&= check();
//          ^ operator
    flag ||= other();
//       ^ operator
}

// Operator ! overload
operator ! :: inline (a: S128) -> bool {
// <- keyword
//       ^ operator
//                        ^ type
}

// Cast with force modifier
force_test :: () {
// <- function
    x := cast,force(U128) a;
//       ^ keyword
//                  ^ type
}

// Program export directive
#program_export
// <- keyword.directive
#program_export "entry"
// <- keyword.directive

// New procedure modifiers
cpp_fn :: () #cpp_method #foreign lib;
// <- function
//           ^ keyword.directive

// Static if case form
#if OS == {
// <- keyword.directive
    case .WINDOWS;
//  ^ keyword
    case .LINUX;
//  ^ keyword
}

// Line directive
line_test :: () {
// <- function
    x := #line;
//       ^ keyword.directive
}

// Compile-time expression
ct_test :: () {
// <- function
    if #compile_time return;
//     ^ keyword.directive
}

// Discard parameter modifier
discard_fn :: (#discard x: int) {}
// <- function
//             ^ keyword.directive

// Braceless static if with else
#if CPU == .X64  #load "x64.jai";
// <- keyword.directive
else             #load "generic.jai";
// <- keyword.conditional

// Exists expression
exists_test :: () {
// <- function
    if #exists(context.foo) {}
//     ^ keyword.directive
}

// Deprecated with message
old_fn :: () #deprecated "use new_fn()" #foreign lib;
// <- function
//           ^ keyword.directive
//                       ^ string

// For with pointer then reverse
ptr_rev :: () {
// <- function
    for * < array {}
//      ^ operator
}

// Add context with type inference (:=)
#add_context read := 0;
// <- keyword.directive

// Add context with #as and using
#add_context #as using base: Context_Base;
// <- keyword.directive

// Import with trailing comma in params
Mod :: #import "X"(A = 1, B = 2,);
// <- constant
//     ^ keyword.import
//               ^ string
