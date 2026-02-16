// Numeric literals
x := 42;
//   ^ number
y := 0xFF;
//   ^ number
z := 0b1010;
//   ^ number
w := 0o777;
//   ^ number
a := 3.14;
//   ^ number.float
b := 1e10;
//   ^ number.float
c := 0h3F80;
//   ^ number.float
d := 100_000;
//   ^ number

// String literals
s := "hello world";
//   ^ string
t := "escape\n";
//   ^ string
//          ^ string.escape
u := "hex \x0A end";
//   ^ string
//        ^ string.escape
v := "tab\there";
//   ^ string
//       ^ string.escape

// Boolean / null / void
flag := true;
//      ^ constant.builtin
neg := false;
//     ^ constant.builtin
ptr := null;
//     ^ constant.builtin
nothing : void;
//        ^ constant.builtin
