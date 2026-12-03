function tokenize(string) {

    const tokenTypes = [
        [ "KEYWORD", /^([a-zA-Z][a-zA-Z_]*|[a-zA-Z_]*[a-zA-Z])/ ],
        [ "NUMBER",  /^([0-9]+(?:\.[0-9]+)?)/ ], // doesn't include negative; - is both a binary and unary operator (+ as well)
        [ "PAREN_LEFT", /^\(/ ],
        [ "PAREN_RIGHT", /^\)/ ],
        [ "STMT_END", /^;/ ],
        [ "BLOCK_START", /^{/ ],
        [ "BLOCK_END", /^}/ ],
        [ "COMMA", /^,/ ],
        [ "ASSIGN", /^=/ ],
        [ "PLUS", /^\+/ ],
        [ "MINUS", /^-/ ],
    ];

    const reservedKeywordTypes = [
        [ "IF", /^if$/i ],
        [ "ELIF", /^elif$/i ],
        [ "ELSE", /^else$/i ],
    ];

    const tokens = [];

    while (string.length > 0) {

        // not gonna include spaces in the regexes just trim every time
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
        if (!match) {
            console.log("Unrecognized token: " + string.split(/\s/, 1)[0]);
            process.exit(1);
        }

        match.shift();

        // store the token (plus its capture groups if any)
        // if the token is a keyword, check if it matches any of our reserved keywords
        if (matchedTokenName == "KEYWORD") {

            for (const type of reservedKeywordTypes) {

                const reservedMatch = match[0].match(type[1]);

                if (reservedMatch) {
                    matchedTokenName = type[0];
                    match = [];
                    break;
                }
            }
        }

        tokens.push([ matchedTokenName, ...match ]);
    }

    return tokens;
}

function parse(tokens) {

    for (const token of tokens)
        console.log(token);
}

//////////////////////////////////////////////////////////////////////////////

const code = `
if (cat) {
    my_cat = 20-120.1;
}
`;

const tree = parse(tokenize(code));