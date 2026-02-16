#include "tree_sitter/parser.h"

#include <string.h>

enum TokenType {
    BLOCK_COMMENT,
    HERE_STRING_BODY,
    ASM_BODY,
    ERROR_SENTINEL,
    BACKSLASH_IDENTIFIER,
    TRAILING_DOT_FLOAT,
};

static void advance(TSLexer *lexer) { lexer->advance(lexer, false); }
static void skip(TSLexer *lexer) { lexer->advance(lexer, true); }

static bool scan_block_comment(TSLexer *lexer) {
    if (lexer->lookahead != '/') return false;
    advance(lexer);
    if (lexer->lookahead != '*') return false;
    advance(lexer);

    unsigned depth = 1;
    while (depth > 0 && !lexer->eof(lexer)) {
        if (lexer->lookahead == '/') {
            advance(lexer);
            if (lexer->lookahead == '*') {
                advance(lexer);
                depth++;
            }
        } else if (lexer->lookahead == '*') {
            advance(lexer);
            if (lexer->lookahead == '/') {
                advance(lexer);
                depth--;
            }
        } else {
            advance(lexer);
        }
    }

    lexer->result_symbol = BLOCK_COMMENT;
    return true;
}

static bool scan_here_string_body(TSLexer *lexer) {
    // We've already matched #string and optional flags in the grammar.
    // Now we need to read: <whitespace> DELIMITER <newline> CONTENT DELIMITER
    //
    // The scanner sees the character stream starting right after #string[,flags].

    // Skip horizontal whitespace (spaces/tabs), not newlines
    while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
        advance(lexer);
    }

    // If we see a comma, the grammar still needs to consume the modifier
    if (lexer->lookahead == ',') return false;

    // Read the delimiter word
    char delimiter[256];
    unsigned dlen = 0;
    while (lexer->lookahead != '\n' && lexer->lookahead != '\r' &&
           !lexer->eof(lexer) && dlen < sizeof(delimiter) - 1) {
        delimiter[dlen++] = (char)lexer->lookahead;
        advance(lexer);
    }

    // Trim trailing whitespace from delimiter
    while (dlen > 0 && (delimiter[dlen - 1] == ' ' || delimiter[dlen - 1] == '\t')) {
        dlen--;
    }
    delimiter[dlen] = '\0';

    if (dlen == 0) return false;

    // Skip the newline after the delimiter
    if (lexer->lookahead == '\r') advance(lexer);
    if (lexer->lookahead == '\n') advance(lexer);

    // Now scan content until we find the delimiter at the start of a line
    while (!lexer->eof(lexer)) {
        // Mark end of content before attempting delimiter match
        lexer->mark_end(lexer);

        // Skip leading whitespace on this line (delimiter can be indented)
        while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
            advance(lexer);
        }

        // Check if current position matches the delimiter
        bool match = true;
        for (unsigned i = 0; i < dlen; i++) {
            if (lexer->eof(lexer) || (char)lexer->lookahead != delimiter[i]) {
                match = false;
                break;
            }
            advance(lexer);
        }

        if (match) {
            // Check that delimiter is followed by whitespace, newline, EOF, or punctuation
            // ')' and ';' can follow when here-string is used as a function argument:
            //   append(*builder, #string DONE\n...\nDONE);
            if (lexer->eof(lexer) || lexer->lookahead == '\n' ||
                lexer->lookahead == '\r' || lexer->lookahead == ' ' ||
                lexer->lookahead == '\t' || lexer->lookahead == ';' ||
                lexer->lookahead == ')' || lexer->lookahead == ',') {
                lexer->mark_end(lexer);
                lexer->result_symbol = HERE_STRING_BODY;
                return true;
            }
        }

        // Not a match — skip to end of this line
        // First, if we advanced into a partial match, the characters are consumed.
        // We need to continue scanning from after the mark_end point.
        // Actually, we already advanced past the attempted match, so just continue
        // to end of line.
        while (!lexer->eof(lexer) && lexer->lookahead != '\n') {
            advance(lexer);
        }
        if (lexer->lookahead == '\n') {
            advance(lexer);
        }
    }

    // Reached EOF without finding closing delimiter — still return what we have
    lexer->mark_end(lexer);
    lexer->result_symbol = HERE_STRING_BODY;
    return true;
}

static bool scan_asm_body(TSLexer *lexer) {
    // Expects to be called when the grammar has matched #asm [features].
    // We consume the entire { ... } block as an opaque token.

    if (lexer->lookahead != '{') return false;
    advance(lexer);

    unsigned depth = 1;
    while (depth > 0 && !lexer->eof(lexer)) {
        if (lexer->lookahead == '{') {
            advance(lexer);
            depth++;
        } else if (lexer->lookahead == '}') {
            depth--;
            if (depth == 0) {
                advance(lexer);
                break;
            }
            advance(lexer);
        } else if (lexer->lookahead == '/') {
            advance(lexer);
            if (lexer->lookahead == '/') {
                // Line comment — skip to end of line
                while (!lexer->eof(lexer) && lexer->lookahead != '\n') {
                    advance(lexer);
                }
            } else if (lexer->lookahead == '*') {
                // Block comment — skip to */
                advance(lexer);
                unsigned cdepth = 1;
                while (cdepth > 0 && !lexer->eof(lexer)) {
                    if (lexer->lookahead == '/' && !lexer->eof(lexer)) {
                        advance(lexer);
                        if (lexer->lookahead == '*') { advance(lexer); cdepth++; }
                    } else if (lexer->lookahead == '*') {
                        advance(lexer);
                        if (lexer->lookahead == '/') { advance(lexer); cdepth--; }
                    } else {
                        advance(lexer);
                    }
                }
            }
        } else if (lexer->lookahead == '"') {
            // String literal — skip to closing quote
            advance(lexer);
            while (!lexer->eof(lexer) && lexer->lookahead != '"') {
                if (lexer->lookahead == '\\') advance(lexer); // skip escape
                if (!lexer->eof(lexer)) advance(lexer);
            }
            if (lexer->lookahead == '"') advance(lexer);
        } else {
            advance(lexer);
        }
    }

    lexer->mark_end(lexer);
    lexer->result_symbol = ASM_BODY;
    return true;
}

static inline bool is_ident_start(int32_t c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '_';
}

static inline bool is_ident_char(int32_t c) {
    return is_ident_start(c) || (c >= '0' && c <= '9');
}

static bool scan_backslash_identifier(TSLexer *lexer) {
    // Backslash identifiers: left\_margin, month\      _starting_at_0
    // Pattern: [a-zA-Z_][a-zA-Z0-9_]* ( \ [whitespace]* [_a-zA-Z] [a-zA-Z0-9_]* )+
    // The \ can be followed by optional whitespace (spaces/tabs) before the next
    // identifier continuation. This is Jai's visual line-break syntax for identifiers.
    // Only returns true if at least one \ is present in the identifier.
    // If no backslash, returns false so the regular identifier rule handles it.

    if (!is_ident_start(lexer->lookahead)) return false;

    bool has_backslash = false;

    // Consume identifier characters, checkpointing before each backslash
    while (!lexer->eof(lexer)) {
        if (is_ident_char(lexer->lookahead)) {
            advance(lexer);
        } else if (lexer->lookahead == '\\') {
            // Checkpoint before consuming backslash
            lexer->mark_end(lexer);
            advance(lexer);
            // Skip optional whitespace after backslash (spaces/tabs only, not newlines)
            while (!lexer->eof(lexer) && (lexer->lookahead == ' ' || lexer->lookahead == '\t')) {
                advance(lexer);
            }
            if (!lexer->eof(lexer) && is_ident_start(lexer->lookahead)) {
                has_backslash = true;
                advance(lexer);
            } else {
                // Backslash not followed by ident start — end token before the backslash
                // mark_end was called before the backslash, so the token boundary is correct
                break;
            }
        } else {
            break;
        }
    }

    if (!has_backslash) return false;

    lexer->mark_end(lexer);
    lexer->result_symbol = BACKSLASH_IDENTIFIER;
    return true;
}

static bool scan_trailing_dot_float(TSLexer *lexer) {
    // Match: [0-9][0-9_]*. where . is NOT followed by:
    //   digit (would be regular float like 123.45)
    //   .     (would be range operator ..)
    //   {     (struct literal .{)
    //   [     (array literal .[)
    //   *     (dereference .*)
    //   letter/underscore (field access)
    // This handles Jai's trailing-dot float syntax: 2340. means 2340.0

    if (lexer->lookahead < '0' || lexer->lookahead > '9') return false;

    // Consume digits and underscores
    while (!lexer->eof(lexer) &&
           ((lexer->lookahead >= '0' && lexer->lookahead <= '9') ||
            lexer->lookahead == '_')) {
        advance(lexer);
    }

    // Must be followed by a dot
    if (lexer->lookahead != '.') return false;

    // Checkpoint before consuming the dot
    lexer->mark_end(lexer);
    advance(lexer);

    // Check what follows the dot
    if (!lexer->eof(lexer)) {
        int32_t next = lexer->lookahead;
        if ((next >= '0' && next <= '9') ||  // regular float
            next == '.' ||                     // range operator
            next == '{' ||                     // struct literal
            next == '[' ||                     // array literal
            next == '*' ||                     // dereference
            is_ident_start(next)) {            // field access
            // Not a trailing-dot float — revert to before the dot
            return false;
        }
    }

    // It's a trailing-dot float (e.g., 2340.)
    lexer->mark_end(lexer);
    lexer->result_symbol = TRAILING_DOT_FLOAT;
    return true;
}

void *tree_sitter_jai_external_scanner_create(void) { return NULL; }
void tree_sitter_jai_external_scanner_destroy(void *payload) {}
unsigned tree_sitter_jai_external_scanner_serialize(void *payload, char *buffer) { return 0; }
void tree_sitter_jai_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {}

bool tree_sitter_jai_external_scanner_scan(void *payload, TSLexer *lexer,
                                            const bool *valid_symbols) {
    // If all symbols are valid, we're in error recovery — don't interfere
    if (valid_symbols[ERROR_SENTINEL]) {
        return false;
    }

    // Skip whitespace before checking
    while (lexer->lookahead == ' ' || lexer->lookahead == '\t' ||
           lexer->lookahead == '\r' || lexer->lookahead == '\n') {
        skip(lexer);
    }

    if (valid_symbols[BLOCK_COMMENT] && lexer->lookahead == '/') {
        return scan_block_comment(lexer);
    }

    if (valid_symbols[HERE_STRING_BODY]) {
        return scan_here_string_body(lexer);
    }

    if (valid_symbols[ASM_BODY] && lexer->lookahead == '{') {
        return scan_asm_body(lexer);
    }

    if (valid_symbols[BACKSLASH_IDENTIFIER] && is_ident_start(lexer->lookahead)) {
        return scan_backslash_identifier(lexer);
    }

    if (valid_symbols[TRAILING_DOT_FLOAT] &&
        lexer->lookahead >= '0' && lexer->lookahead <= '9') {
        return scan_trailing_dot_float(lexer);
    }

    return false;
}
