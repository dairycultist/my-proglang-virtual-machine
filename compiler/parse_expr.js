const { fail, print, match, consume } = require("./util.js");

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

const allOperators = (() => {
    const construct = [];
    for (const rank of operatorRankings)
        for (const op of rank)
            construct.push(op);
    return construct;
})();

module.exports = parseExpression;
function parseExpression(tokens) {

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
                expression = { name: tokens[0][1] };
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