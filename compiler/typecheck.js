function fail(msg) {
    console.log(msg);
    process.exit(1);
}

// function exploreBranch(declarations) {
    
// }

// doesn't actually modify the tree, just fails if strong typing isn't obeyed (assignment, expression evaluation,
// function parameters, etc)
export default function typecheck(functions, globalVars) {



    for (const f of functions) {



        console.log(f);
    }

    return [ functions, globalVars ];
}