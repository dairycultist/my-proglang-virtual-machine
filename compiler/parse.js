/* parse(...)
 * tokens: The array of tokens returned by tokenize(...).
 *
 * Returns an array containing:
 * [0] An array representing the code's AST.
 * [1] The code's ID (either its scene ID or "Shared" for the config file).
 * [2] The screen width (only if ID = "Shared").
 * [3] The screen height (only if ID = "Shared").
 */

// just binary operators
const operatorRankings = [
    // lowest
    [ "OR" ],
    [ "AND" ],
    [ "EQUALS", "NOT_EQUALS", "LESS_THAN", "GREATER_THAN", "LESS_EQ_THAN", "GREATER_EQ_THAN" ],
    [ "PLUS", "MINUS" ],
    [ "MULTIPLY", "DIVIDE" ],
    // highest
];

const statementTypes = [
    [
        [ "FUNCTION" ], (statement, tokens) => {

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
                fail();
            }
        }
    ],
    [
        [ "IF" ], (statement, tokens) => {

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
        }
    ],
    [
        [ "PRIMITIVE|KEYWORD", "KEYWORD" ], (statement, tokens) => {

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
                fail();
            }
        }
    ],
    [
        [ "KEYWORD", "ASSIGN" ], (statement, tokens) => {

            statement.push("ASSIGN");
            statement.push(tokens[0][1]);
            tokens.shift();
            tokens.shift();
            statement.push(parseExpression(tokens));
            consume(tokens, "STMT_END");
        }
    ],
    [ // if all else fails, fail!
        [], (statement, tokens) => {
            fail();
        }
    ],
];

////////////////////////////////////////////////////////////////////////////////////////////////////

function fail() {
    console.log("Invalid structure found during parsing.");
    process.exit(1);
}

const allOperators = (() => {
    const construct = [];
    for (const rank of operatorRankings)
        for (const op of rank)
            construct.push(op);
    return construct;
})();

const match = (tokens, ...pattern) => {

    for (let i = 0; i < pattern.length; i++) {

        // no token to compare
        if (!tokens[i])
            return false;

        // check if token matches any value in the disjunction (e.g. "A" will match against "A|B")
        const parts = pattern[i].split("|");
        let found = false;

        for (const part of parts) {

            if (tokens[i][0] == part) {
                found = true;
                break;
            }
        }

        if (!found)
            return false;
    }

    return true;
};

const consume = (tokens, ...pattern) => {
    for (let i = 0; i < pattern.length; i++) {
        if (tokens[0] && tokens[0][0] == pattern[i]) {
            tokens.shift();
        } else {
            fail();
        }
    }
};

const parseExpression = (tokens) => {

    const doesRightPrecede = (leftOperator, rightOperator) => {

        if (leftOperator == rightOperator)
            return false;

        let leftRank, rightRank;

        for (let i = 0; i < operatorRankings.length; i++) {
            for (const op of operatorRankings[i]) {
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
            fail();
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
            fail();
        }
    }

    return expression;
};

const parseStatements = (tokens) => {

    const statements = [];

    while (tokens.length != 0 && tokens[0] != "BLOCK_END") {

        const statement = [];

        for (const type of statementTypes) {

            if (match(tokens, ...type[0])) {

                type[1](statement, tokens);
                break;
            }
        }

        statements.push(statement);
    }

    return statements;
};

export default function parse(tokens) {

    let id = "";
    let width = undefined;
    let height = undefined;

    // first parse out the ID (and screen dimensions if this is "Shared")
    consume(tokens, "ID_FLAG");
    if (match(tokens, "KEYWORD"))
        id = tokens[0][1];
    consume(tokens, "KEYWORD");

    if (id == "Shared") {
        consume(tokens, "PAREN_OPEN");
        if (match(tokens, "INT"))
            width = parseInt(tokens[0][1]);
        consume(tokens, "INT", "COMMA");
        if (match(tokens, "INT"))
            height = parseInt(tokens[0][1]);
        consume(tokens, "INT", "PAREN_CLOSE");
    }

    // then parse the actual code
    return [ parseStatements(tokens), id, width, height ];
}