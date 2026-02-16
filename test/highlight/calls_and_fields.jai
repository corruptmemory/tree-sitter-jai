// Function calls
main :: () {
    print("hello");
//  ^ function.call
    do_thing(1, 2);
//  ^ function.call
}

// Scoped function calls
init :: () {
    Math.sqrt(2.0);
//  ^ module
//       ^ function.call
    Basic.print("hi");
//  ^ module
//        ^ function.call
}

// Field access
get_x :: () {
    p : Point;
    p.x;
//    ^ property
    p.y;
//    ^ property
}

// Field initializer in struct literal
make_point :: () {
    v := Vector3.{ x = 1.0, y = 2.0 };
//                 ^ property
//                          ^ property
}

// Enum value access
set_color :: () {
    c := Color.RED;
//             ^ property
}
