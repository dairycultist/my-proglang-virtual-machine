/* typecheck(...)
 * functions: An array of all functions within a codebase as outputed by link(...)[0].
 * globalVars: An array of all global variables within a codebase as outputed by link(...)[1].
 *
 * Evaluates the type of all expressions in the codebase (taking into account both
 * global and local declarations)
 * 
 * Returns its parameters in an array to facilitate function chaining.
 */

import { fail, print } from "./util.js";

const operators = {
    // "?" just checks if the two arguments are of the same type, then returns bool
    // "n,type" check if n arguments are of the the named type, then return that type
    "PLUS": [ "2,int", "2,float", "2,string" ],
    "EQUALS": [ "?" ]
};

function typeOf(expression, declarations) {

    // either an immediate value (its program type is just its internal type lowercased, e.g. "INT" objects represent "int" primitives)
    // or a variable (look up its type)
    if (Object.hasOwn(expression, "value"))
        return expression.type == "KEYWORD" ? declarations[expression.value].type : expression.type.toLowerCase();

    // evaluating operators (unary and binary)
    switch (expression.type) {
        case "OR":
            if (typeOf(expression.arguments[0], declarations) != "bool" || typeOf(expression.arguments[1], declarations) != "bool")
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "AND":
            if (typeOf(expression.arguments[0], declarations) != "bool" || typeOf(expression.arguments[1], declarations) != "bool")
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "EQUALS":
            if (typeOf(expression.arguments[0], declarations) != typeOf(expression.arguments[1], declarations))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "NOT_EQUALS":
            if (typeOf(expression.arguments[0], declarations) != typeOf(expression.arguments[1], declarations))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "LESS_THAN":
            if (!((typeOf(expression.arguments[0], declarations) == "int" && typeOf(expression.arguments[1], declarations) == "int") || (typeOf(expression.arguments[0], declarations) == "float" && typeOf(expression.arguments[1], declarations) == "float")))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "GREATER_THAN":
            if (!((typeOf(expression.arguments[0], declarations) == "int" && typeOf(expression.arguments[1], declarations) == "int") || (typeOf(expression.arguments[0], declarations) == "float" && typeOf(expression.arguments[1], declarations) == "float")))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "LESS_EQ_THAN":
            if (!((typeOf(expression.arguments[0], declarations) == "int" && typeOf(expression.arguments[1], declarations) == "int") || (typeOf(expression.arguments[0], declarations) == "float" && typeOf(expression.arguments[1], declarations) == "float")))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "GREATER_EQ_THAN":
            if (!((typeOf(expression.arguments[0], declarations) == "int" && typeOf(expression.arguments[1], declarations) == "int") || (typeOf(expression.arguments[0], declarations) == "float" && typeOf(expression.arguments[1], declarations) == "float")))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "PLUS":
            if (!((typeOf(expression.arguments[0], declarations) == "int" && typeOf(expression.arguments[1], declarations) == "int") || (typeOf(expression.arguments[0], declarations) == "float" && typeOf(expression.arguments[1], declarations) == "float")))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "MINUS":
            if (!((typeOf(expression.arguments[0], declarations) == "int" && typeOf(expression.arguments[1], declarations) == "int") || (typeOf(expression.arguments[0], declarations) == "float" && typeOf(expression.arguments[1], declarations) == "float")))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "MULTIPLY":
            if (!((typeOf(expression.arguments[0], declarations) == "int" && typeOf(expression.arguments[1], declarations) == "int") || (typeOf(expression.arguments[0], declarations) == "float" && typeOf(expression.arguments[1], declarations) == "float")))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "DIVIDE":
            if (!((typeOf(expression.arguments[0], declarations) == "int" && typeOf(expression.arguments[1], declarations) == "int") || (typeOf(expression.arguments[0], declarations) == "float" && typeOf(expression.arguments[1], declarations) == "float")))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "NEGATIVE":
            if (typeOf(expression.arguments[0], declarations) != "int" && typeOf(expression.arguments[0], declarations) != "float")
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "NOT":
            if (typeOf(expression.arguments[0], declarations) != "bool")
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        case "ASSIGN":
            print(expression);
            if (typeOf(expression.arguments[0], declarations) != typeOf(expression.arguments[1], declarations))
                fail("Operation " + expression.type + " has a wrongly typed argument!");
            return typeOf(expression.arguments[0], declarations);
        default:
            fail("Operation" + expression.type + "does not exist to be typechecked! Something is wrong with the compiler!");
    }
}

function exploreBranch(declarations, statements) {
    
    declarations = { ...declarations }; // shallow copy cuz we don't wanna mess with our following recursions

    for (const statement of statements) {

        // evaluate all expressions
        for (const expression of statement.expressions)
            typeOf(expression, declarations);

        // store all declarations
        for (const d of statement.declarations) {

            if (Object.hasOwn(declarations, d.value)) // TODO the linker should check for collisions instead, but it's here for now
                fail("Duplicate declaration.");

            declarations[d.value] = d;
        }

        // explore all blocks
        for (const block of statement.blocks)
            exploreBranch(declarations, block);
    }
}

// doesn't actually modify the tree, just fails if strong typing isn't obeyed (assignment, expression evaluation,
// function parameters, etc)
export default function typecheck(functions, globalVars) {

    const declarations = {};

    // populate all global declarations. the linker already made sure statements aren't accessing
    // declarations they aren't supposed to, aren't globally colliding with each other, and that
    // keywords in use have been declared, so we can focus on JUST typechecking
    for (const f of functions)
        declarations[f.value] = f;

    for (const v of globalVars)
        declarations[v.value] = v;

    // explore each function
    for (const f of functions) {

        const localDeclarations = { ...declarations };

        for (const parameter of f.parameters)
            localDeclarations[parameter.value] = parameter;

        exploreBranch(localDeclarations, f.body);
    }

    return [ functions, globalVars ];
}