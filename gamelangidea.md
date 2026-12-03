A programming language + compiler oriented towards making cross-platform 2D and simple 3D games. By simple 3D, I mean the only 3D utility offered is loading obj models and rendering them without shading (i.e. flat-shaded).

The compiler will take in code (written in my own programming language) and resources, transpile to C, and then build for Linux, Windows, and MacOS. All in a single command!

### Project structure

In the root folder is a project file, a scenes folder, and a resources folder.

- The **project file** defines what variables are in the global scope, which means that they are accessible by all scenes and persist between scene changes.
- The **scenes folder** contains code files implementing scene logic and rendering (somehow, idk yet). Logic is split into completely isolated scenes, which can only transmit information to one another through the shared global scope.
- The **resources folder** contains all the resource files that scenes may reference; mainly `.obj` and `.png` files.

### The programming language

Simplicity, simplicity...

Strong-typed, imperative

Types include `int`, `float`, `sprite`, `model`, and `string`.
