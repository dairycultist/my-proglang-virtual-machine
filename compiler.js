function fail(msg) {
    console.log(msg);
    process.exit(1);
}

function tokenize(string) {

    const tokenTypes = [
        [ "KEYWORD", /^([a-zA-Z][0-9a-zA-Z_]*|_[0-9a-zA-Z_]*[a-zA-Z][0-9a-zA-Z_]*)/ ], // must not start with a number, must contain a letter, and can only have alphanumeric + underscore
        [ "FLOAT", /^([0-9]+\.[0-9]+)/ ],
        [ "INT", /^([0-9]+)/ ], // doesn't include negative; - is both a binary and unary operator
        [ "PAREN_OPEN", /^\(/ ],
        [ "PAREN_CLOSE", /^\)/ ],
        [ "STMT_END", /^;/ ],
        [ "BLOCK_START", /^{/ ],
        [ "BLOCK_END", /^}/ ],
        [ "COMMA", /^,/ ],
        [ "EQUALS", /^==/ ],
        [ "NOT_EQUALS", /^!=/ ],
        [ "ASSIGN", /^=/ ],
        [ "NOT", /^!/ ],
        [ "PLUS", /^\+/ ],
        [ "MINUS", /^-/ ],
        [ "MULTIPLY", /^\*/ ],
        [ "DIVIDE", /^\// ],
        // AND, OR, NOT, LESS_THAN, GREATER_THAN, LESS_EQ_THAN, GREATER_EQ_THAN
    ];

    const reservedKeywordTypes = [
        [ "IF", /^if$/i ],
        [ "ELIF", /^elif$/i ],
        [ "ELSE", /^else$/i ],
        [ "FUNCTION", /^fn$/i ],
        [ "TYPE_INT", /^int$/i ],
        [ "TYPE_FLOAT", /^float$/i ],
        [ "TYPE_BOOL", /^bool$/i ],
        [ "BOOL", /^(true|false)$/i ],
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
        if (!match)
            fail("Unrecognized token: " + string.split(/\s/, 1)[0]);

        match.shift();

        // store the token (plus its capture groups if any)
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

        tokens.push([ matchedTokenName, ...match ]);
    }

    return tokens;
}

function parse(tokens) {

    const match = (tokens, ...pattern) => {
        for (let i = 0; i < pattern.length; i++) {
            if (!tokens[i] || tokens[i][0] != pattern[i])
                return false;
        }
        return true;
    };

    const consume = (tokens, ...pattern) => {
        for (let i = 0; i < pattern.length; i++) {
            if (tokens[0] && tokens[0][0] == pattern[i]) {
                tokens.shift();
            } else {
                fail("Invalid structure found during parsing.");
            }
        }
    };

    const parseExpression = (tokens) => {

        const doesRightPrecede = (leftOperator, rightOperator) => {

            if (leftOperator == rightOperator)
                return false;

            const ranking = [
                // lowest
                [ "EQUALS", "NOT_EQUALS" ],
                [ "PLUS", "MINUS" ],
                [ "MULTIPLY", "DIVIDE" ],
                // highest
            ];

            let leftRank, rightRank;

            for (let i = 0; i < ranking.length; i++) {
                for (const op of ranking[i]) {
                    if (leftOperator == op) {
                        leftRank = i;
                    } else if (rightOperator == op) {
                        rightRank = i;
                    }
                }
            }

            return leftRank < rightRank;
        };

        const parseOperand = (tokens) => {

            let expression = null;

            // unary operator
            if (match(tokens, "MINUS")) {
                tokens.shift();
                expression = [ "NEGATIVE" ];
            } else if (match(tokens, "NOT")) {
                tokens.shift();
                expression = [ "NOT" ];
            }
            
            if (match(tokens, "PAREN_OPEN")) {
                tokens.shift();
                if (Array.isArray(expression)) {
                    expression.push(parseExpression(tokens));
                } else {
                    expression = parseExpression(tokens);
                }
                consume(tokens, "PAREN_CLOSE");
            } else if (match(tokens, "INT") || match(tokens, "FLOAT") || match(tokens, "BOOL") || match(tokens, "KEYWORD")) {
                if (Array.isArray(expression)) {
                    expression.push(tokens[0]);
                } else {
                    expression = tokens[0];
                }
                tokens.shift();
            } else {
                fail("Invalid structure found during parsing.");
            }

            return expression;
        };

        let expression = parseOperand(tokens);

        // parse operator + argument pairs
        while (tokens.length != 0 && tokens[0] != "PAREN_CLOSE" && tokens[0] != "COMMA") {

            let operator;

            if (match(tokens, "EQUALS") || match(tokens, "NOT_EQUALS") || match(tokens, "PLUS") || match(tokens, "MINUS") || match(tokens, "MULTIPLY") || match(tokens, "DIVIDE")) {
                operator = tokens[0][0];
                tokens.shift();
                // 1 + 2 * 3  ->  1  ->  ["+", 1, 2]  ->  ["+", 1, ["*", 2, 3]]
                // 1 * 2 + 3  ->  1  ->  ["*", 1, 2]  ->  ["+", ["*", 1, 2], 3]
                if (Array.isArray(expression) && doesRightPrecede(expression[0], operator)) {
                    expression[2] = [operator, expression[2], parseOperand(tokens) ];
                } else {
                    expression = [operator, expression, parseOperand(tokens) ];
                }
            } else {
                fail("Invalid structure found during parsing.");
            }
        }

        return expression;
    };

    const parseStatements = (tokens) => {

        // note to self: the parsing of function arguments is gonna involve a loop checking whether we've reached a COMMA or a PAREN_CLOSE

        const statements = [];

        while (tokens.length != 0 && tokens[0] != "BLOCK_END") {

            const statement = [];

            if (match(tokens, "IF", "PAREN_OPEN")) {

                consume(tokens, "IF", "PAREN_OPEN");
                statement.push("IF");
                statement.push(parseExpression(tokens));
                consume(tokens, "PAREN_CLOSE", "BLOCK_START");
                statement.push(parseStatements(tokens));
                consume(tokens, "BLOCK_END");

                let substatement = statement;

                while (match(tokens, "ELIF", "PAREN_OPEN")) {

                    consume(tokens, "ELIF", "PAREN_OPEN");
                    substatement.push([[ "IF" ]]);
                    substatement = substatement[3][0];
                    substatement.push(parseExpression(tokens));
                    consume(tokens, "PAREN_CLOSE", "BLOCK_START");
                    substatement.push(parseStatements(tokens));
                    consume(tokens, "BLOCK_END");
                }

                if (match(tokens, "ELSE")) {

                    consume(tokens, "ELSE");
                    consume(tokens, "BLOCK_START");
                    substatement.push(parseStatements(tokens));
                    consume(tokens, "BLOCK_END");
                }
            } else {
                fail("Invalid structure found during parsing.");
            }

            statements.push(statement);
        }

        return statements;
    };

    return parseStatements(tokens);
}

//////////////////////////////////////////////////////////////////////////////

const code = `
if (x) {
} elif (x) {
} else {
}
`;

const tree = parse(tokenize(code));

console.log(JSON.stringify(tree, null, "  "));