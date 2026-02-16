// Types in variable declarations
count : int;
//       ^ type

name : string = "hello";
//     ^ type

// Types in struct fields
Point :: struct {
    x : float;
//      ^ type
    y : float;
//      ^ type
}

// Types in parameters
print_value :: (value: int) {
//                     ^ type
}

transform :: (data: Matrix, scale: float) -> Vector {
//                  ^ type
//                                 ^ type
}

// Types in return type
get_name :: () -> string {
//                ^ type
    return "name";
}

// Types in cast
n := cast(int) x;
//        ^ type

// Enum backing type
Status :: enum u8 {
//              ^ type
    OK;
}

// Parameters with names
process :: (input: Data, count: int) {
//          ^ variable.parameter
//                       ^ variable.parameter
}
