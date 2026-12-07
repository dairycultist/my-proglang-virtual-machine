import { fail, print } from "./util.js";

export default function transpile(functions, globalVars) {

    let lines = [ "#include <stdio.h>", "" ];

    for (const v of globalVars) {
        lines.push("static " + v.type + " " + v.value + ";");
    }

    for (const f of functions) {

        lines.push("");

        lines.push("static " + f.type + " " + f.value + "(" + (() => {
            let parameters = [];
            for (const parameter of f.parameters)
                parameters.push(parameter.type + " " + parameter.value);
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