main :: () {
    // Arithmetic
    a := 1 + 2;
//         ^ operator
    b := 3 - 1;
//         ^ operator
    c := 2 * 3;
//         ^ operator
    d := 6 / 2;
//         ^ operator
    e := 7 % 3;
//         ^ operator

    // Comparison
    f := a == b;
//         ^ operator
    g := a != b;
//         ^ operator
    h := a < b;
//         ^ operator
    i := a >= b;
//         ^ operator

    // Logical
    j := f && g;
//         ^ operator
    k := f || g;
//         ^ operator

    // Bitwise
    l := a & b;
//         ^ operator
    m := a | b;
//         ^ operator
    n := a ^ b;
//         ^ operator
    o := a << 2;
//         ^ operator

    // Unary
    p := !flag;
//       ^ operator
    q := -value;
//       ^ operator
    r := ~bits;
//       ^ operator

    // Assignment operators
    a += 1;
//    ^ operator
    b -= 1;
//    ^ operator
    c *= 2;
//    ^ operator

    // Dereference
    ptr.*  ;
//      ^ operator

    // Range
    for 0..10 {
//       ^ operator
    }

    // Brackets
    arr := int.[1, 2, 3];
//            ^ punctuation.bracket
//                      ^ punctuation.bracket
    s := Point.{ x = 1.0 };
//            ^ punctuation.bracket
//                        ^ punctuation.bracket
    func(x);
//      ^ punctuation.bracket
//        ^ punctuation.bracket
    arr[0];
//     ^ punctuation.bracket
//       ^ punctuation.bracket
    { }
//  ^ punctuation.bracket
//    ^ punctuation.bracket

    // Delimiters
    a, b := 1, 2;
//   ^ punctuation.delimiter
    x : int = 0;
//    ^ punctuation.delimiter
    P :: struct { };
//    ^ punctuation.delimiter
}
