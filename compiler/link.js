function fail() {
    console.log("Illegal structure found in global scope during linking.");
    process.exit(1);
}

// TODO should take trees dictionary. it still returns the same thing, but when linking makes sure that it obeys visibility

// splits the tree into an array of functions, and one of global variables
// then checks that every type/function/variable keyword used has been declared and is locally accessible
// (remember that built-ins need to be considered too)
export default function link(tree) {

    const functions = [];
    const globalVars = [];

    for (const global of tree) {

        if (global[0] == "FUNCTION") {
            functions.push(global);
        } else if (global[0] == "DECLARE") {
            globalVars.push(global);
        } else {
            fail();
        }
    }

    return [ functions, globalVars ];
}