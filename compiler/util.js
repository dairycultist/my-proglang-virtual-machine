module.exports = { fail, print, match, consume };

function fail(msg) {
    console.log(msg);
    console.log("Program was not compiled.");
    process.exit(1);
}

function print(json) {
    console.log(JSON.stringify(
        json,
        (key, value) => {
            return !isNaN(key) || (value && (!Array.isArray(value) || value.length != 0)) ? value : undefined;
        },
        "  "
    ));
}

function match(tokens, ...pattern) {

    for (let i = 0; i < pattern.length; i++) {

        // no token to compare
        if (!tokens[i])
            return false;

        // check if token matches any value in the disjunction (e.g. "A" will match against "A|B")
        const parts = pattern[i].split("|");
        let found = false;

        for (const part of parts) {

            if (tokens[i][0] == part) {
                found = true;
                break;
            }
        }

        if (!found)
            return false;
    }

    return true;
};

function consume(tokens, ...pattern) {
    for (let i = 0; i < pattern.length; i++) {
        if (tokens[0] && tokens[0][0] == pattern[i]) {
            tokens.shift();
        } else {
            fail("Invalid structure found during parsing.");
        }
    }
};