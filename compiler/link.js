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
 * Returns an array containing:
 * [0] An array of functions between all the trees.
 * [1] An array of global variables between all the trees.
 */

// TODO function (both calls AND declarations) should have their "value" modified to include info on its parameter types (since overloading)
// TODO this means that function linking involves performing typechecking...

import { fail, print } from "./util.js";

export default function link(trees) {

    if (!Object.hasOwn(trees, "Shared"))
        fail("No code file has been labeled with ID \"Shared\".");

    const typeDecs = [ "int", "float", "bool", "sprite", "model", "font", "sound", "string", "void" ];
    const functionDecs = [];
    const variableDecs = [];

    // TODO validate and rekeyword

    // now that we've validated that linking is obeyed, return the things
    const functions = [];
    const globalVars = [];

    for (const id of Object.keys(trees)) {

        for (const global of trees[id]) {

            if (global.type == "FUNCTION") {
                functions.push(...global.declarations);
            } else if (global.type == "DECLARE") {
                globalVars.push(...global.declarations);
            } else {
                fail("Illegal structure found in global scope during linking.");
            }
        }
    }

    return [ functions, globalVars ];
}