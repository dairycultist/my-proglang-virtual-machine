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
        [ "TYPE_INT", /^int$/i ],
        [ "TYPE_FLOAT", /^float$/i ],
        [ "TYPE_BOOL", /^bool$/i ],
        [ "BOOL", /^(true|false)$/i ],
        [ "AND", /^and$/i ],
        [ "OR", /^or$/i ],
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

        const allOperators = [
            "EQUALS", "NOT_EQUALS", "LESS_THAN", "GREATER_THAN", "LESS_EQ_THAN", "GREATER_EQ_THAN",
            "PLUS", "MINUS", "OR",
            "MULTIPLY", "DIVIDE", "AND",
        ];

        const doesRightPrecede = (leftOperator, rightOperator) => {

            if (leftOperator == rightOperator)
                return false;

            const ranking = [
                // lowest
                [ "OR" ],
                [ "AND" ],
                [ "EQUALS", "NOT_EQUALS", "LESS_THAN", "GREATER_THAN", "LESS_EQ_THAN", "GREATER_EQ_THAN" ],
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

        const parseOperand = (tokens, expressionIsInsertable) => {

            let expression = null;

            // unary operator
            if (match(tokens, "MINUS")) {
                tokens.shift();
                expression = [ "NEGATIVE" ];
            } else if (match(tokens, "NOT")) {
                tokens.shift();
                expression = [ "NOT" ];
            }
            
            // the meat and potatoes
            if (match(tokens, "PAREN_OPEN")) {

                tokens.shift();
                if (Array.isArray(expression)) {
                    expression.push(parseExpression(tokens));
                } else {
                    expression = parseExpression(tokens);
                }
                consume(tokens, "PAREN_CLOSE");
                expressionIsInsertable[0] = false;

            } else if (match(tokens, "INT") || match(tokens, "FLOAT") || match(tokens, "BOOL") || match(tokens, "KEYWORD")) {

                if (Array.isArray(expression)) {
                    expression.push(tokens[0]);
                } else {
                    expression = tokens[0];
                }
                tokens.shift();
                expressionIsInsertable[0] = true;

            } else {
                fail("Invalid structure found during parsing.");
            }

            return expression;
        };

        let expression = parseOperand(tokens, []);
        let expressionIsInsertable = [ false ]; // the first expression is never insertable; there're no operators to have precedent over!

        // parse operator + argument pairs
        while (tokens.length != 0 && tokens[0] != "PAREN_CLOSE" && tokens[0] != "COMMA") {

            let operator;

            if (tokens[0] && allOperators.includes(tokens[0][0])) {
                operator = tokens[0][0];
                tokens.shift();
                // 1 + 2 * 3  ->  1  ->  ["+", 1, 2]  ->  ["+", 1, ["*", 2, 3]]
                // 1 * 2 + 3  ->  1  ->  ["*", 1, 2]  ->  ["+", ["*", 1, 2], 3]
                if (expressionIsInsertable[0]) {
                    
                    // get the last operator expression's second operand, then *its* second
                    // operand, etc until the second operand isn't an operator expression
                    let opExpressions = [ expression ];

                    while (allOperators.includes(opExpressions[opExpressions.length - 1][2][0]))
                        opExpressions.push(opExpressions[opExpressions.length - 1][2]);

                    // pop off operator expressions until we reach one our (right) operator
                    // precedes, or until we run out of operator expressions
                    while (opExpressions.length > 0 && !doesRightPrecede(opExpressions[opExpressions.length - 1][0], operator))
                        opExpressions.pop();

                    if (opExpressions.length == 0)
                        expression = [operator, expression, parseOperand(tokens, expressionIsInsertable) ];
                    else
                        opExpressions[opExpressions.length - 1][2] = [operator, opExpressions[opExpressions.length - 1][2], parseOperand(tokens, expressionIsInsertable) ];

                } else {
                    expression = [operator, expression, parseOperand(tokens, expressionIsInsertable) ];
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
if ((x == 10 or y != -5.2) and 6 < 7 or 5 > 2 and x + y <= y and y >= 4 + 10 - 2 * 4 / x * 5 + 5) {
}
`;

const tree = parse(tokenize(code));

console.log(JSON.stringify(tree, null, "  "));