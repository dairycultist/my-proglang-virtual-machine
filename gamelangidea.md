A programming language + compiler oriented towards making cross-platform 2D and simple 3D games. By simple 3D, I mean the only 3D utility offered is loading obj models and rendering them without shading (i.e. flat-shaded).

The compiler will take in code (written in my own programming language) and resources, transpile to C, and then build for Linux, Windows, and MacOS. All in a single command!

### Project structure

A project must contain:
- A `./src/` folder containing exactly one "shared" code file and one or more "scene" code files.
- A `./res/` folder containing all the resource files that scenes may reference; `.obj`, `.png`, `.ttf`, and `.ogg` files.

Within its respective folder, a file can be nested in folders arbitrarily. This has zero influence on how `src` files are loaded, but will change how `res` files are referenced in code (as it is by their path).

- The **shared file** contains code defining:
  - What variables are in the global scope (which means that they are accessible by all scenes and persist between scene changes).
  - Helper functions accessible by all scenes (useful for, say, having a consistent pause-menu implementation across scenes).
  - The dimensions, in pixels, of your program's window (making apps that can dynamically change aspect ratios is a nightmare; the window contents just scale up/down and letterbox to keep their aspect ratio).
- The **scene files** are code files each implementing an individual scene's logic and rendering. Scenes can only transmit information to one another through the shared global scope; when the scene changes, all variables local to that scene are discarded. The global variables within a scene file are only accessible within that scene file and are deinitialized when that scene is unloaded.

### The programming language

Each code file must begin with `@` followed by that file's unique ID. This ID is used to reference that file for scene changes. If the ID is `Shared` then the file does not represent a scene, but the "shared" file as defined above, and the ID must be followed by arguments representing the screen's width and height. (e.g. `@Shared(300, 200)`).

All scene files must define, at minimum, an `_init()` and `_process(float delta)` function. The shared file only needs to define a `_init()` file, within which it must call `_change_scene(string scene_id)` before returning.

Simplicity, simplicity...

Strong-typed, imperative, arrays resize dynamically, structs

The primitive types are `int`, `float`, `bool`, `sprite`, `model`, `font`, `sound`, and `string`. Values that aren't of type `bool` cannot be truthy/falsey.

There are three functions for drawing (with a bunch of overloads I'd guess for more fine-grained drawing, like rotating, scaling, or even setting the blend mode of a sprite):
- `draw_sprite(sprite s, float x, float y)`
  - Depends on `set_viewport(float x, float y, float a)` (viewport is just the word for 2D camera here)
- `draw_model(model m, float x, float y, float z)`
  - Depends on `set_camera(float x, float y, float z, float a_x, float a_y, float a_z)`
- `draw_string(string s, float size, float x, float y)`
  - Depends on `set_font(font f)`

Maaaaybe also `draw_model_icon` which renders the model as if it were a sprite, independent of the camera.
