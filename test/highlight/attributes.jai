// Note attributes
@deprecated
// <- attribute
handler :: () { }

@"This is a note"
// <- attribute
special :: () { }

main :: () {
    @NoProfile
//  ^ attribute
    expensive_call();
}
