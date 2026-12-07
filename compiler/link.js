/* link(...)
 * trees: An object of ID-AST pairs, where each ID and its AST is returned
 * by parse(...)[1] and parse(...)[0], respectively.
 * 
 * Checks that every type/function/variable keyword used has been declared
 * and is locally accessible (remember that built-ins need to be considered
 * declared too). Functions require checking both the return type as well
 * as the parameters.
 * 
 * Ensures each keyword is unique between files by prefixing them (and all
 * instances where they occur) with that file's ID.
 * 
 * Ensures each tree defines, at minimum, _init() and _process(float delta),
 * except Shared which must define just an _start().
 * 
 * Ensures there are no name collisions between functions/variables/types
 * declared in Shared and a scene (between scenes is fine).
 * 
 * Evaluates the type of all expressions in the codebase (taking into account
 * both global and local declarations) and renames operators and functions
 * to take into account function overloading.
 * 
 * Returns an array containing:
 * [0] An array of functions between all the trees.
 * [1] An array of global variables between all the trees.
 */

// TODO function (both calls AND declarations) should have their "value" modified to include info on its parameter types (since overloading)
// TODO this means that function linking involves performing typechecking...
// I need to perform typechecking during linking, because a function call's function name isn't enough information to perform linking to a declaration when function overloading exists!
// and if I'm doing that I'd also benefit from typechecking and relabeling built-in operators since + between ints is way different than between floats, and the transpiler should know that.

import { fail, print } from "./util.js";

function validateExprType(expression, typeDecs, functionDecs, variableDecs) {

    // TODO ensure global uniqueness (for type, prototype, and name) + for prototype, include its args for overloading

    let type = null;

    // only immediates have a "value", and their type is stored in the expression itself
    if (Object.hasOwn(expression, "value")) {

        type = expression.type;

    // "?" represents a variable lookup (for now)
    } else if (Object.hasOwn(expression, "type") && expression.type.startsWith("?")) {

        type = variableDecs[expression.type.substring(1)];

    // "prototype" means function lookup (which includes built-in functions, unary and binary operators, and user-defined functions)
    } else if (Object.hasOwn(expression, "prototype")) {

        // modify expression.prototype to include its argument types
        // we also make a version with :? if all the arguments are the same in case that matches
        let alternatePrototype = expression.prototype;
        let consistentArgType = "";

        for (const argument of expression.arguments) {

            const argType = validateExprType(argument, typeDecs, functionDecs, variableDecs);

            if (consistentArgType == "") {
                consistentArgType = argType;
            } else if (consistentArgType != argType) {
                consistentArgType = null;
            }

            expression.prototype += ":" + argType;
            alternatePrototype   += ":?";
        }

        // look up to see if any functions exist with this name + argument types
        for (const prototype of functionDecs) {

            if (prototype.startsWith(expression.prototype) || (consistentArgType && prototype.startsWith(alternatePrototype))) {

                expression.prototype = prototype;
                type = prototype.split("=")[1];
                if (type == "?")
                    type = consistentArgType;
                break;
            }
        }
    }

    if (!typeDecs.includes(type))
        fail("Unrecognized type during linking typechecking.");

    return type;
}

export default function link(trees) {

    if (!Object.hasOwn(trees, "Shared"))
        fail("No code file has been labeled with ID \"Shared\".");
    
    const typeDecs = [ "int", "float", "bool", "sprite", "model", "font", "sound", "string", "void" ];
    const functionDecs = [
        // "functionName=argumentType1:argumentType2=returnType"
        "!OR:bool:bool=bool",
        "!AND:bool:bool=bool",
        "!EQUALS:?:?=bool",
        "!NOT_EQUALS:?:?=bool",
        "!LESS_THAN:int:int=int", "!LESS_THAN:float:float=float",
        "!GREATER_THAN:int:int=int", "!GREATER_THAN:float:float=float",
        "!LESS_EQ_THAN:int:int=int", "!LESS_EQ_THAN:float:float=float",
        "!GREATER_EQ_THAN:int:int=int", "!GREATER_EQ_THAN:float:float=float",
        "!PLUS:int:int=int", "!PLUS:float:float=float", "!PLUS:string:string=string",
        "!MINUS:int:int=int", "!MINUS:float:float=float",
        "!MULTIPLY:int:int=int", "!MULTIPLY:float:float=float",
        "!DIVIDE:int:int=int", "!DIVIDE:float:float=float",
        "!NEGATIVE:int=int", "!NEGATIVE:float=float",
        "!NOT:bool=bool",
        "!ASSIGN:?:?=void",
        "!PAREN:?=?"
    ];
    const variableDecs = {};

    // TODO validate and rekeyword
    variableDecs[trees["Shared"][1].blocks[0][0].declarations[0].name] = trees["Shared"][1].blocks[0][0].declarations[0].type;
    console.log(validateExprType(trees["Shared"][1].blocks[0][1].expressions[0], typeDecs, functionDecs, variableDecs));

    // now that we've validated that linking is obeyed, we can consolidate all globals
    // into a big array (one for functions, another for global variables, and TODO
    // another for types) while resting assured that symbols are unique across the
    // codebase and code isn't accessing symbols it shouldn't have access to
    const functions = [];
    const variables = [];

    for (const id of Object.keys(trees)) {

        for (const global of trees[id]) {

            if (global.type == "Function") {
                functions.push(...global.declarations);
            } else if (global.type == "Declare") {
                variables.push(...global.declarations);
            } else {
                fail("Illegal structure found in global scope during linking.");
            }
        }
    }

    return [ functions, variables ];
}









// function exploreBranch(declarations, statements) {
    
//     declarations = { ...declarations }; // shallow copy cuz we don't wanna mess with our following recursions

//     for (const statement of statements) {

//         // evaluate all expressions
//         for (const expression of statement.expressions)
//             validateExprType(expression, declarations);

//         // store all declarations
//         for (const d of statement.declarations) {

//             if (Object.hasOwn(declarations, d.name)) // TODO the linker should check for collisions instead, but it's here for now
//                 fail("Duplicate declaration.");

//             declarations[d.name] = d;
//         }

//         // explore all blocks
//         for (const block of statement.blocks)
//             exploreBranch(declarations, block);
//     }
// }

// // doesn't actually modify the tree, just fails if strong typing isn't obeyed (assignment, expression evaluation,
// // function parameters, etc)
// function typecheck(functions, globalVars) {

//     const declarations = {};

//     // populate all global declarations. the linker already made sure statements aren't accessing
//     // declarations they aren't supposed to, aren't globally colliding with each other, and that
//     // keywords in use have been declared, so we can focus on JUST typechecking
//     for (const f of functions)
//         declarations[f.name] = f;

//     for (const v of globalVars)
//         declarations[v.name] = v;

//     // explore each function
//     for (const f of functions) {

//         const localDeclarations = { ...declarations };

//         for (const parameter of f.parameters)
//             localDeclarations[parameter.name] = parameter;

//         exploreBranch(localDeclarations, f.body);
//     }

//     return [ functions, globalVars ];
// }