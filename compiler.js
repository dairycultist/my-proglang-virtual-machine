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

// parse string into tree
let string = `
if (cat) {
    my_cat = 20-120.1;
}
`;
const tokens = [];

while (string.length > 0) {

    // not gonna include spaces in the regexes just trim every time
    string = string.trim();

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
        return;
    }

    match.shift();
    let token = [ matchedTokenName, ...match ];

    console.log(token);
}