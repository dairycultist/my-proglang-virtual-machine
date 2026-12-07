module.exports = { fail, print };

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