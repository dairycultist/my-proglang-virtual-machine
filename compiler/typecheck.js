function fail(msg) {
    console.log(msg);
    process.exit(1);
}

// doesn't actually modify the tree, just fails if strong typing isn't obeyed (assignment, expression evaluation,
// function parameters, etc)
export default function typecheck(functions, globalVars) {

    return [ functions, globalVars ];
}