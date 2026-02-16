// Import directives
#import "Basic";
// <- keyword.import
#load "utils.jai";
// <- keyword.import

// Scope directives
#scope_file;
// <- keyword.directive
#scope_module;
// <- keyword.directive
#scope_export;
// <- keyword.directive

// Run directive
#run main();
// <- keyword.directive

// Static if
#if DEBUG {
// <- keyword.directive
}

// Assert
#assert SIZE > 0;
// <- keyword.directive

// Procedure modifiers
handler :: () #expand {
//            ^ keyword.directive
}

foreign_fn :: () #c_call #foreign lib;
//               ^ keyword.directive
//                       ^ keyword.directive

// Struct modifiers
Packed :: struct #packed {
//               ^ keyword.directive
    x: int;
}

// Code / insert / string
main :: () {
    code := #code { x := 1; };
//          ^ keyword.directive
    #insert code;
//  ^ keyword.directive

    // Compile-time constants
    loc := #caller_location;
//         ^ keyword.directive
    is_ct := #compile_time;
//           ^ keyword.directive
}

// Type directive
MyProc :: #type (int) -> int;
//        ^ keyword.directive
