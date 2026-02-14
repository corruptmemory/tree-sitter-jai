// <- comment
/* block comment */
// <- comment

// Declarations
x := 5;
// <- variable
PI :: 3.14159;
// <- constant

// Types
Vector3 :: struct {
// <- type.definition
//         ^ keyword.type
    x: float;
//  ^ property
//     ^ type
}

Color :: enum u8 {
// <- type.definition
//       ^ keyword.type
    RED;
//  ^ constant
}

// Procedure
main :: () {
// <- function
    if x > 0 {
//  ^ keyword.conditional
        print("hello\n");
//      ^ function.call
//            ^ string
//                  ^ string.escape
    } else {
//    ^ keyword.conditional
    }

    for array {
//  ^ keyword.repeat
        break;
//      ^ keyword.repeat
        continue;
//      ^ keyword.repeat
        remove it;
//      ^ keyword.repeat
    }

    while x > 0 {
//  ^ keyword.repeat
    }

    return 42;
//  ^ keyword.return

    defer free(ptr);
//  ^ keyword
//        ^ function.call

    using x;
//  ^ keyword

    cast(int) x;
//  ^ keyword

    xx x;
//  ^ keyword

    #asm { }
//  ^ keyword.directive
}

// Directives
#import "Basic";
// <- keyword.import
#load "file.jai";
// <- keyword.import

#run { }
// <- keyword.directive

// Operators
a + b;
//^ operator
a == b;
//^ operator

// Notes
@MyNote
// <- attribute

// Literals
42;
// <- number
3.14;
// <- number.float
true;
// <- constant.builtin
null;
// <- constant.builtin
