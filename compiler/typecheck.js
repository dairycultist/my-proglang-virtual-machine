function fail(msg) {
    console.log(msg);
    process.exit(1);
}

function exploreBranch(declarations) {
    
    declarations = [...declarations]; // shallow copy cuz we don't wanna mess with our following recursions

}

// doesn't actually modify the tree, just fails if strong typing isn't obeyed (assignment, expression evaluation,
// function parameters, etc)
export default function typecheck(functions, globalVars) {

    const declarations = [];

    // populate all global declarations. we don't have to consider linkage since the linker made sure
    // statements aren't accessing declarations they aren't supposed to
    for (const f of functions)
        declarations.push(f);

    for (const v of globalVars)
        declarations.push(v);

    // explore each function
    for (const f of functions) {



        console.log(f);
    }

    return [ functions, globalVars ];
}