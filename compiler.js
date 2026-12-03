const tokenTypes = [
    [ /^cat/, "CAT" ],
    [ /^(-?[0-9]+(?:\.[0-9]+)?)/, "NUMBER" ],
];

// not gonna include spaces in the regexes just trim every time

// parse string into tree
let string = `cat -123.41 cat cat      1203 cat 23.3`;
const tokens = [];

while (string.length > 0) {

    string = string.trim();

    let match = null, matchedTokenName;

    for (const type of tokenTypes) {

        match = string.match(type[0]);

        if (match) {
            matchedTokenName = type[1];
            string = string.replace(match[0], "");
            break;
        }
    }

    // didn't match any of the tokens
    if (!match) {

        console.log("Unrecognized token");
        return;
    }

    match.shift();
    let token = [ matchedTokenName, ...match ];

    console.log(token);
}