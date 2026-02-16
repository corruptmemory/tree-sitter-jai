// Struct field names
Vector3 :: struct {
    x : float;
//  ^ property
    y : float;
//  ^ property
    z : float;
//  ^ property
}

// Multiple field names
Pair :: struct {
    a, b : int;
//  ^ property
//     ^ property
}

// Enum values
Direction :: enum {
    NORTH;
//  ^ constant
    SOUTH;
//  ^ constant
    EAST;
//  ^ constant
    WEST;
//  ^ constant
}

// Enum values with explicit values
Error :: enum u32 {
    OK :: 0;
//  ^ constant
    FAIL :: 1;
//  ^ constant
}

// Field initializers in struct literals
main :: () {
    v := Vector3.{ x = 1.0, y = 2.0, z = 3.0 };
//                 ^ property
//                          ^ property
//                                   ^ property
}

// Field access in expressions
get_length :: () {
    v : Vector3;
    v.x;
//    ^ property
    v.y;
//    ^ property
}
