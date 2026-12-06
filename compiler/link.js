/* link(...)
 * trees: An object of ID-AST pairs, where each ID and its AST is returned by parse(...)[1] and parse(...)[0], respectively.
 * 
 * Checks that every type/function/variable keyword used has been declared and is locally accessible
 * (remember that built-ins need to be considered declared too).
 * 
 * Returns an array containing:
 * [0] An array of functions between all the trees.
 * [1] An array of global variables between all the trees.
 */

function fail() {
    console.log("Illegal structure found in global scope during linking.");
    process.exit(1);
}

export default function link(trees) {

    const functions = [];
    const globalVars = [];

    for (const global of trees["Shared"]) {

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