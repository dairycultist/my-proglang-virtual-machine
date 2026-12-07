/* parse(...)
 * tokens: The array of tokens returned by tokenize(...).
 *
 * Returns an array containing:
 * [0] An array representing the code's AST (symbols are unchanged; that's the linker's job!).
 * [1] The code's ID (either its scene ID or "Shared" for the config file).
 * [2] The screen width (only if ID = "Shared").
 * [3] The screen height (only if ID = "Shared").
 */

// just binary operators
// since operators (binary AND unary) are treated the same as functions during linking,
// we prefix them with ! to prevent non-obvious collisions with user-defined functions
const operatorRankings = [
    // lowest
    [ "!OR" ],
    [ "!AND" ],
    [ "!EQUALS", "!NOT_EQUALS", "!LESS_THAN", "!GREATER_THAN", "!LESS_EQ_THAN", "!GREATER_EQ_THAN" ],
    [ "!PLUS", "!MINUS" ],
    [ "!MULTIPLY", "!DIVIDE" ],
    // highest
];

// TODO describe the statement and expression structure in the top comment
// expression.prototype = for functions/operators. the linker will modify this when linking to ensure global uniqueness + include its args for overloading
// expression.type      = for literals (and variables for now; will probably change those to "name")

const statementTypes = [
    [
        [ "FUNCTION" ], (statement, tokens) => {

            statement.type = "Function";

            consume(tokens, "FUNCTION");

            if (match(tokens, "PRIMITIVE|KEYWORD|VOID", "KEYWORD")) {
                
                const parameters = [];

                statement.declarations.push({ "type": tokens[0][1], "name": tokens[1][1], "parameters": parameters, "body": null });
                
                consume(tokens, tokens[0][0], "KEYWORD", "PAREN_OPEN");

                while (match(tokens, "PRIMITIVE", "KEYWORD") || match(tokens, "KEYWORD", "KEYWORD")) {

                    parameters.push({ "type": tokens[0][1], "name": tokens[1][1] });
                    consume(tokens, tokens[0][0], "KEYWORD");
                    if (match(tokens, "COMMA"))
                        consume(tokens, "COMMA");
                }

                consume(tokens, "PAREN_CLOSE", "BLOCK_START");

                // the statements must be included in the function declaration because top-level statements can technically only declare (everything else gets stripped away during linking)
                statement.declarations[0].body = parseStatements(tokens);
                statement.blocks.push(statement.declarations[0].body);

                consume(tokens, "BLOCK_END");

            } else {
                fail("Invalid structure found during parsing.");
            }
        }
    ],
    [
        [ "IF" ], (statement, tokens) => {

            statement.type = "If";

            consume(tokens, "IF", "PAREN_OPEN");
            statement.expressions.push(parseExpression(tokens));
            consume(tokens, "PAREN_CLOSE", "BLOCK_START");
            statement.blocks.push(parseStatements(tokens));
            consume(tokens, "BLOCK_END");

            let substatement = statement;

            while (match(tokens, "ELIF")) {

                consume(tokens, "ELIF", "PAREN_OPEN");
                substatement.blocks.push([ { type: "If", declarations: [], expressions: [ parseExpression(tokens) ], blocks: [] } ]);
                substatement = substatement.blocks[1][0];
                consume(tokens, "PAREN_CLOSE", "BLOCK_START");
                substatement.blocks.push(parseStatements(tokens));
                consume(tokens, "BLOCK_END");
            }

            if (match(tokens, "ELSE")) {

                consume(tokens, "ELSE");
                consume(tokens, "BLOCK_START");
                substatement.blocks.push(parseStatements(tokens));
                consume(tokens, "BLOCK_END");
            }
        }
    ],
    [
        [ "PRIMITIVE|KEYWORD", "KEYWORD" ], (statement, tokens) => {

            statement.type = "Declare";
            statement.declarations.push({ type: tokens[0][1], name: tokens[1][1] });

            consume(tokens, tokens[0][0]);

            if (match(tokens, "KEYWORD", "STMT_END")) {
                consume(tokens, "KEYWORD", "STMT_END");
            } else if (match(tokens), "KEYWORD", "ASSIGN") {
                // a bit of a hack to let the assignment handler consume our assignment for us;
                // if this isn't a declaration by itself, we leave the keyword in the tokens array
            } else {
                fail("Invalid structure found during parsing.");
            }
        }
    ],
    [
        [ "KEYWORD", "ASSIGN" ], (statement, tokens) => {

            statement.type = "Assign";

            const variable = { "type": "?" + tokens[0][1] };
            tokens.shift();
            tokens.shift();
            // we're making the assignment statement store an assignment expression so
            // that the typechecker will automatically process it without extra logic
            statement.expressions.push({ prototype: "!ASSIGN", arguments: [ variable, parseExpression(tokens) ] });
            consume(tokens, "STMT_END");
        }
    ],
    [ // if all else fails, fail!
        [], (statement, tokens) => {
            fail("Invalid structure found during parsing.");
        }
    ],
];

////////////////////////////////////////////////////////////////////////////////////////////////////

import { fail, print } from "./util.js";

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
            fail("Invalid structure found during parsing.");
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

        let expression;
        let unaryType = "";

        // detect unary operator
        if (match(tokens, "MINUS|NOT")) {
            unaryType = tokens[0][0] == "MINUS" ? "!NEGATIVE" : "!NOT";
            tokens.shift();
        }
        
        // the meat and potatoes
        // TODO add function calls (note to self: the parsing of function arguments is gonna involve a loop checking whether we've reached a COMMA or a PAREN_CLOSE)
        if (match(tokens, "PAREN_OPEN")) {

            // wrap in unary { prototype: "!PAREN", arguments: [ expr ] } to prevent the next operator from trying to take precedence over our contents
            tokens.shift();
            expression = { prototype: "!PAREN", arguments: [ parseExpression(tokens) ] };
            consume(tokens, "PAREN_CLOSE");

        } else if (match(tokens, "INT") || match(tokens, "FLOAT") || match(tokens, "BOOL") || match(tokens, "STRING") || match(tokens, "KEYWORD")) {

            if (tokens[0][0] == "KEYWORD")
                expression = { type: "?" + tokens[0][1] };
            else
                expression = { type: tokens[0][0].toLowerCase(), value: tokens[0][1] };
            tokens.shift();

        } else {
            fail("Invalid structure found during parsing.");
        }

        // wrap in previously detected unary operator
        // we could technically strip a parentheses here since a unary
        // operator fulfills the same role, but it doesn't really matter
        if (unaryType)
            expression = { prototype: unaryType, arguments: [ expression ] };

        return expression;
    };

    let expression = parseOperand(tokens);

    // parse operator + argument pairs
    while (tokens.length != 0 && tokens[0] != "PAREN_CLOSE" && tokens[0] != "COMMA" && tokens[0] != "STMT_END") {

        let operator;

        if (tokens[0] && allOperators.includes("!" + tokens[0][0])) {

            operator = tokens[0][0];
            tokens.shift();

            // 1 + 2 * 3  ->  1  ->  ["+", 1, 2]  ->  ["+", 1, ["*", 2, 3]]
            // 1 * 2 + 3  ->  1  ->  ["*", 1, 2]  ->  ["+", ["*", 1, 2], 3]
            if (allOperators.includes(expression.prototype)) {
                
                // get the last operator expression's second operand, then *its* second
                // operand, etc until the second operand isn't an operator expression
                let opExpressions = [ expression ];

                while (Object.hasOwn(opExpressions.at(-1), "arguments") && opExpressions.at(-1).arguments[1] && allOperators.includes(opExpressions.at(-1).arguments[1].prototype))
                    opExpressions.push(opExpressions.at(-1).arguments[1]);

                // pop off operator expressions until we reach one our (right) operator
                // precedes, or until we run out of operator expressions
                while (opExpressions.length > 0 && !doesRightPrecede(opExpressions.at(-1).prototype, operator))
                    opExpressions.pop();

                if (opExpressions.length == 0)
                    expression = { prototype: operator, arguments: [ expression, parseOperand(tokens) ] };
                else
                    opExpressions.at(-1).arguments[1] = { prototype: operator, arguments: [ opExpressions.at(-1).arguments[1], parseOperand(tokens) ] };

            } else {
                expression = { prototype: operator, arguments: [ expression, parseOperand(tokens) ] };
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

        const statement = {
            type: "",
            declarations: [], // stuff like "int x" for function, variable, and parameter declarations
            expressions: [],
            blocks: [] // since a statement can have multiple blocks, like if-else. this contains arrays of statements
        };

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