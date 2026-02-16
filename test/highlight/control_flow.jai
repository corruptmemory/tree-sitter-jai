main :: () {
    // if/else
    if x > 0 {
//  ^ keyword.conditional
    } else {
//    ^ keyword.conditional
    }

    // ifx
    y := ifx flag then 1 else 0;
//       ^ keyword.conditional
//                ^ keyword.conditional
//                       ^ keyword.conditional

    // for loop
    for array {
//  ^ keyword.repeat
    }

    // while loop
    while running {
//  ^ keyword.repeat
    }

    // return
    return;
//  ^ keyword.return

    // break / continue
    for items {
        break;
//      ^ keyword.repeat
        continue;
//      ^ keyword.repeat
    }

    // remove
    for items {
        remove it;
//      ^ keyword.repeat
    }

    // case
    if value == {
        case 1;
//      ^ keyword
        case 2;
//      ^ keyword
    }

    // using / defer / push_context
    using namespace;
//  ^ keyword
    defer cleanup();
//  ^ keyword
    push_context ctx {
//  ^ keyword
    }

    // cast / xx
    n := cast(int) x;
//       ^ keyword
    m := xx y;
//       ^ keyword

    // struct / enum / union keywords
    S :: struct { x: int; }
//       ^ keyword.type
    E :: enum { A; }
//       ^ keyword.type
    U :: union { i: int; }
//       ^ keyword.type

    // inline / no_inline
    inline process();
//  ^ keyword
}
