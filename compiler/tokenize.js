/* tokenize(...)
 * string: A string containing the contents of a SINGLE code file.
 *
 * Returns an array of tokens. Each token takes the format [ "TOKEN_TYPE", "optional value" ].
 */

function fail(token) {
    console.log("Unrecognized token: " + token);
    process.exit(1);
}

const tokenTypes = [
    // must not start with a number, must contain a letter, and can only have alphanumeric + underscore.
    // reserved keywords are parsed into their own token type so the parser can more easily distinguish
    // them (e.g. to prevent you using a primitive as a variable name)
    [ "ID_FLAG", /^@/ ],
    [ "KEYWORD", /^([a-zA-Z][0-9a-zA-Z_]*|_[0-9a-zA-Z_]*[a-zA-Z][0-9a-zA-Z_]*)/ ],
    [ "STRING", /^"(.*?[^\\]|)"/ ],
    // number values don't include negative; "-" is both a binary and unary operator
    [ "FLOAT", /^([0-9]+\.[0-9]+)/ ],
    [ "INT", /^([0-9]+)/ ],
    [ "PAREN_OPEN", /^\(/ ],
    [ "PAREN_CLOSE", /^\)/ ],
    [ "STMT_END", /^;/ ],
    [ "BLOCK_START", /^{/ ],
    [ "BLOCK_END", /^}/ ],
    [ "COMMA", /^,/ ],
    [ "EQUALS", /^==/ ],
    [ "LESS_EQ_THAN", /^<=/ ],
    [ "GREATER_EQ_THAN", /^>=/ ],
    [ "LESS_THAN", /^</ ],
    [ "GREATER_THAN", /^>/ ],
    [ "NOT_EQUALS", /^!=/ ],
    [ "ASSIGN", /^=/ ],
    [ "NOT", /^!/ ],
    [ "PLUS", /^\+/ ],
    [ "MINUS", /^-/ ],
    [ "MULTIPLY", /^\*/ ],
    [ "DIVIDE", /^\// ],
];

const reservedKeywordTypes = [
    [ "IF", /^if$/i ],
    [ "ELIF", /^elif$/i ],
    [ "ELSE", /^else$/i ],
    [ "FUNCTION", /^fn$/i ],
    // PRIMITIVE, VOID, and KEYWORD (in contexts where it would represent a custom types) all become
    // TYPE during parsing. this is also why void has a capture group, to distinguish it from the
    // other types after its label changes
    [ "PRIMITIVE", /^(int|float|bool|sprite|model|font|sound|string)$/i ],
    [ "VOID", /^(void)$/i ],
    [ "BOOL", /^(true|false)$/i ],
    [ "AND", /^and$/i ],
    [ "OR", /^or$/i ],
];

////////////////////////////////////////////////////////////////////////////////////////////////////

export default function tokenize(string) {

    const tokens = [];

    while (string.length > 0) {

        // whitespace only serves to separate tokens; regexes don't and shouldn't consider whitespace
        string = string.trim();

        // find which token we match with
        let match = null, matchedTokenName;

        for (const type of tokenTypes) {

            match = string.match(type[1]);

            if (match) {
                matchedTokenName = type[0];
                string = string.replace(match[0], "");
                break;
            }
        }

        // didn't match any of the tokens
        if (!match)
            fail(string.split(/\s/, 1)[0]);

        // we don't need the match, just the capture group(s) (if any)
        match.shift();

        // if the token is a keyword, check if it matches any of our reserved keywords
        if (matchedTokenName == "KEYWORD") {

            for (const type of reservedKeywordTypes) {

                const reservedMatch = match[0].match(type[1]);

                if (reservedMatch) {
                    matchedTokenName = type[0];
                    reservedMatch.shift();
                    match = reservedMatch;
                    break;
                }
            }
        }

        // store the token (plus its capture group(s) if any)
        tokens.push([ matchedTokenName, ...match ]);
    }

    return tokens;
}