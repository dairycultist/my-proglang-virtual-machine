import { fail, print } from "./util.js";

function typeOf(expression, declarations) {

    print(expression);
}

function exploreBranch(declarations, statements) {
    
    declarations = { ...declarations }; // shallow copy cuz we don't wanna mess with our following recursions

    for (const statement of statements) {

        // evaluate all expressions
        for (const expression of statement.expressions)
            typeOf(expression, declarations);

        // store all declarations, checking for collisions
        for (const d of statement.declarations) {

            if (Object.hasOwn(declarations, d.name))
                fail("Duplicate declaration.");

            declarations[d.name] = d;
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

    // populate all global declarations. we don't have to consider linkage since the linker made sure
    // statements aren't accessing declarations they aren't supposed to, and it also handled collisions
    for (const f of functions)
        declarations[f.name] = f;

    for (const v of globalVars)
        declarations[v.name] = v;

    // explore each function
    for (const f of functions) {

        const localDeclarations = { ...declarations };

        for (const parameter of f.parameters)
            localDeclarations[parameter.name] = parameter;

        exploreBranch(localDeclarations, f.body);
    }

    return [ functions, globalVars ];
}