function fail(msg) {
    console.log(msg);
    process.exit(1);
}

export default function transpile(functions, globalVars) {

    let lines = [ "#include <stdio.h>", "" ];

    for (const v of globalVars) {
        lines.push("static " + v.type + " " + v.name + ";");
    }

    for (const f of functions) {

        lines.push("");

        lines.push("static " + f.type + " " + f.name + "(" + (() => {
            let parameters = [];
            for (const parameter of f.parameters)
                parameters.push(parameter.type + " " + parameter.name);
            return parameters.join(", ");
        })() + ") {");

        for (const statement of f.body) {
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