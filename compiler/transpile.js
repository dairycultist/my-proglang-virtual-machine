function fail(msg) {
    console.log(msg);
    process.exit(1);
}

export default function transpile(functions, globalVars) {

    // honestly making each scene an object whose "methods" take itself as an argument is not a bad idea...
    // compiled into an enum which has a generic "Scene" type containing the _init and _process method prototypes

    let lines = [ "#include <stdio.h>", "" ];

    for (const v of globalVars) {
        lines.push("static " + v[1].type + " " + v[1].name + ";");
    }

    for (const f of functions) {

        lines.push("");

        lines.push("static " + f[1].type + " " + f[1].name + "(" + (() => {
            let parameters = [];
            for (const parameter of f[1].parameters)
                parameters.push(parameter.type + " " + parameter.name);
            return parameters.join(", ");
        })() + ") {");

        for (const statement of f[2]) {
            lines.push("hi");
        }

        lines.push("}");
    }
    
    return lines.join("\n"); `
    #include <stdio.h>

    int main() {
        printf("cat\\n");
    }
    `;
}