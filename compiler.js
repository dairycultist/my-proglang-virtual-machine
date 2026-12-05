function fail(msg) {
    console.log(msg);
    process.exit(1);
}

function tokenize(string) {

    const tokenTypes = [
        [ "KEYWORD", /^([a-zA-Z][0-9a-zA-Z_]*|_[0-9a-zA-Z_]*[a-zA-Z][0-9a-zA-Z_]*)/ ], // must not start with a number, must contain a letter, and can only have alphanumeric + underscore
        [ "STRING", /^"(.*?[^\\]|)"/ ],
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
        // mostly just here to prevent you using a primitive as a keyword (e.g. for a variable), so we don't have to check later
        // PRIMITIVE, VOID, and of course KEYWORD (for custom types) all become TYPE during parsing (this is also why void has a
        // capture group, to distinguish it from the other types after its label changes)
        [ "PRIMITIVE", /^(int|float|bool|sprite|model|font|sound|string)$/i ],
        [ "VOID", /^(void)$/i ],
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
            
            // the meat and potatoes
            // TODO add function calls (note to self: the parsing of function arguments is gonna involve a loop checking whether we've reached a COMMA or a PAREN_CLOSE)
            if (match(tokens, "PAREN_OPEN")) {

                // wrap in unary [ "PAREN", [...] ] to prevent the next operator from trying to take precedence over our contents
                tokens.shift();
                if (Array.isArray(expression)) {
                    expression.push([ "PAREN", parseExpression(tokens) ]);
                } else {
                    expression = [ "PAREN", parseExpression(tokens) ];
                }
                consume(tokens, "PAREN_CLOSE");

            } else if (match(tokens, "INT") || match(tokens, "FLOAT") || match(tokens, "BOOL") || match(tokens, "STRING") || match(tokens, "KEYWORD")) {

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

        let expression = parseOperand(tokens, []);

        // parse operator + argument pairs
        while (tokens.length != 0 && tokens[0] != "PAREN_CLOSE" && tokens[0] != "COMMA" && tokens[0] != "STMT_END") {

            let operator;

            if (tokens[0] && allOperators.includes(tokens[0][0])) {
                operator = tokens[0][0];
                tokens.shift();
                // 1 + 2 * 3  ->  1  ->  ["+", 1, 2]  ->  ["+", 1, ["*", 2, 3]]
                // 1 * 2 + 3  ->  1  ->  ["*", 1, 2]  ->  ["+", ["*", 1, 2], 3]
                if (allOperators.includes(expression[0])) {
                    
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
                        expression = [operator, expression, parseOperand(tokens) ];
                    else
                        opExpressions[opExpressions.length - 1][2] = [operator, opExpressions[opExpressions.length - 1][2], parseOperand(tokens) ];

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

        const statements = [];

        while (tokens.length != 0 && tokens[0] != "BLOCK_END") {

            const statement = [];

            if (match(tokens, "FUNCTION")) {

                consume(tokens, "FUNCTION");
                statement.push("FUNCTION");

                if (match(tokens, "PRIMITIVE", "KEYWORD") || match(tokens, "KEYWORD", "KEYWORD") || match(tokens, "VOID", "KEYWORD")) {

                    tokens[0][0] = "TYPE";

                    statement.push(tokens[0]);
                    statement.push(tokens[1]);
                    consume(tokens, tokens[0][0], "KEYWORD", "PAREN_OPEN");

                    let parameters = [];
                    while (match(tokens, "PRIMITIVE", "KEYWORD") || match(tokens, "KEYWORD", "KEYWORD")) {

                        tokens[0][0] = "TYPE";

                        parameters.push([ tokens[0], tokens[1] ]);
                        consume(tokens, tokens[0][0], "KEYWORD");
                        if (match(tokens, "COMMA"))
                            consume(tokens, "COMMA");
                    }
                    statement.push(parameters);

                    consume(tokens, "PAREN_CLOSE", "BLOCK_START");
                    statement.push(parseStatements(tokens));
                    consume(tokens, "BLOCK_END");

                } else {
                    fail("Invalid structure found during parsing.");
                }

            } else if (match(tokens, "IF")) {

                consume(tokens, "IF", "PAREN_OPEN");
                statement.push("IF");
                statement.push(parseExpression(tokens));
                consume(tokens, "PAREN_CLOSE", "BLOCK_START");
                statement.push(parseStatements(tokens));
                consume(tokens, "BLOCK_END");

                let substatement = statement;

                while (match(tokens, "ELIF")) {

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

            } else if (match(tokens, "PRIMITIVE", "KEYWORD") || match(tokens, "KEYWORD", "KEYWORD")) {

                tokens[0][0] = "TYPE";
                statement.push("DECLARE");
                statement.push(tokens[0]);
                statement.push(tokens[1]);
                consume(tokens, "TYPE");

                if (match(tokens, "KEYWORD", "STMT_END")) {
                    consume(tokens, "KEYWORD", "STMT_END");
                } else if (match(tokens), "KEYWORD", "ASSIGN") {
                    // a bit of a hack to let the assignment handler consume our assignment for us;
                    // if this isn't a declaration by itself, we leave the keyword in the tokens array
                } else {
                    fail("Invalid structure found during parsing.");
                }

            } else if (match(tokens, "KEYWORD", "ASSIGN")) {

                statement.push("ASSIGN");
                statement.push(tokens[0][1]);
                tokens.shift();
                tokens.shift();
                statement.push(parseExpression(tokens));
                consume(tokens, "STMT_END");

            } else {
                fail("Invalid structure found during parsing.");
            }

            statements.push(statement);
        }

        return statements;
    };

    return parseStatements(tokens);
}

// splits the tree into an array of functions, and one of global variables
// then checks that every type/function/variable keyword used has been declared and is locally accessible
// (remember that built-ins need to be considered too)
function link(tree) {

    const functions = [];
    const globalVars = [];

    for (const global of tree) {

        if (global[0] == "FUNCTION") {
            functions.push(global);
        } else if (global[0] == "DECLARE") {
            globalVars.push(global);
        } else {
            fail("Illegal structure found in global scope during linking.");
        }
    }

    return [ functions, globalVars ];
}

// doesn't actually modify the tree, just fails if strong typing isn't obeyed (assignment, expression evaluation,
// function parameters, etc)
function typecheck(functions, globalVars) {

    return [ functions, globalVars ];
}

function transpile(functions, globalVars) {

    // honestly making each scene an object whose "methods" take itself as an argument is not a bad idea...
    // compiled into an enum which has a generic "Scene" type containing the _init and _process method prototypes

    let lines = [ "#include <stdio.h>", "" ];

    for (const v of globalVars) {
        lines.push("static " + v[1][1] + " " + v[2][1] + ";");
    }

    for (const f of functions) {

        lines.push("");

        lines.push("static " + f[1][1] + " " + f[2][1] + "(" + (() => {

            let parameters = [];

            for (const parameter of f[3]) {
                parameters.push(parameter[0][1] + " " + parameter[1][1]);
            }

            return parameters.join(", ");
        })() + ") {");

        for (const statement of f[4]) {
            lines.push("hi");
        }

        lines.push("}");
    }
    
    return lines.join("\n"); `
    #include <stdio.h>

    int main() {
        printf("cat\\n");
    }
    `;
}

//////////////////////////////////////////////////////////////////////////////

// the intention is that any C code generated by this compiler is valid, so we're gonna have to do a few checks
// built-in functions are prefixed with _

const code = `
int five;

fn void _process(float delta, John john) {

    if (!(true and x != 3) or false) {
        robot x = 10;

        x = "the monkey said \\"I want a banana\\"" + "hi";
    }

    five = 5;
}
`;

const cCode = transpile(...typecheck(...link(parse(tokenize(code)))));

console.log(cCode);

// JSON.stringify(tree, null, "  ")