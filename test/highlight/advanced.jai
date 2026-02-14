// Scoped identifiers
Foo :: #import "Foo";
// <- constant

// Polymorphic function with return type
make :: (x: $T) -> T { return x; }
// <- function
//           ^ type
//                 ^ type

// Procedures with parameters
f :: (name: string, count: int) { }
//    ^ variable.parameter
//          ^ type
//                  ^ variable.parameter
//                         ^ type

main :: () {
// <- function
    // Scoped identifier call
    Foo.bar();
//  ^ module
//      ^ function.call

    // Struct literal with field initializers
    v := Vector3.{ x = 1.0, y = 2.0 };
//                 ^ property
//                          ^ property

    // Dereference and pointer
    ptr : *int;
//        ^ operator
//         ^ type
    val := ptr.*;
//            ^ operator

    // Array types
    arr : [10] float;
//             ^ type

    // Range
    for 0..n { }
//  ^ keyword.repeat
//       ^ operator

    // Ifx
    result := ifx cond then a else b;
//            ^ keyword.conditional
//                     ^ keyword.conditional
//                            ^ keyword.conditional

    // Push context
    push_context ctx { }
//  ^ keyword
}

// Directives at top level
#scope_file
// <- keyword.directive
#scope_module
// <- keyword.directive

// Named notes
@MyNote
// <- attribute
@"string note"
// <- attribute
