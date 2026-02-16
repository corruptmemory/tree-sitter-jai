// Variable declarations
x := 5;
// <- variable

count : int = 0;
// <- variable

// Constant declarations
PI :: 3.14159;
// <- constant

MAX_SIZE :: 1024;
// <- constant

// Procedure declarations
main :: () {
// <- function
}

add :: (a: int, b: int) -> int {
// <- function
    return a + b;
}

// Operator overloads
operator + :: (a: Vector, b: Vector) -> Vector {
// <- function
}

// Type definitions — struct
Vector3 :: struct {
// <- type.definition
    x: float;
}

// Type definitions — enum
Color :: enum {
// <- type.definition
    RED;
    GREEN;
    BLUE;
}

// Type definitions — enum_flags
Flags :: enum_flags {
// <- type.definition
    A;
    B;
}

// Type definitions — union
Value :: union {
// <- type.definition
    i: int;
    f: float;
}

// Discard
_ := get_value();
// <- comment
