A programming language + compiler oriented towards making cross-platform 2D and simple 3D games. By simple 3D, I mean the only 3D utility offered is loading obj models and rendering them without shading (i.e. flat-shaded).

The concept of scenes complicate a lot of gamedev for me, so I wanted to make a language whose structure makes handling them a lot simpler.

The compiler will take in code (written in my own programming language) and resources, transpile to C, and then build for Linux, Windows, and MacOS. All in a single command!

Making apps that can dynamically change aspect ratios is a nightmare, so your program just defines a fixed screen size (in pixels) which is scaled up/down and letterboxed to keep their aspect ratio within the window.

### Project structure

A project must contain:
- A `./src/` folder containing one or more code files.
- A `./res/` folder containing all the resource files that scenes may reference; planned are `.obj`, `.png`, `.ttf`, `.ogg`, `.txt`, and `.json` files.

Within its respective folder, a file can be nested in folders arbitrarily. This has zero influence on how `src` files are loaded, but will change how `res` files are referenced in code (as it is by their path).

### The programming language

```
// config can only be defined once across the entire project, it determines which scene
// the program loads into (must have a 0-parameter constructor), what the width and height
// of the screen should be, and the name of the app/window
config Level 300 200 "My Fun Game";

// global variables are shared by all scenes and persist between scene changes
int health;

// helper functions accessible by all scenes
fn void draw_player(int x, int y) {
  ...
}

scene Level {

  // only functions defined in this scene can access these variables
  // scenes cannot define variables or functions whose names collide with those in the global scope
  // when a different scene is loaded, these variables will be deinitialized
  int x;
  int y;

  // scene constructors initialize scene variables. they don't return anything, and they can have any parameters
  Level1(int spawn_x, int spawn_y) {
    x = spawn_x;
    y = spawn_y;
  }

  // function overloading exists (for constructors, regular functions, and built-ins)
  Level1() {
    x = 0;
    y = 0;
  }

  fn void process(float delta) {
    if (health < 0) {
      // scenes can only transmit information to one another through the shared global scope + the load function's arguments
      GameOver();
    }
    draw_player(x, y);
    ...
  }
}

scene GameOver {

  GameOver() {
    ...
  }
}
```

Strong-typed, imperative

there's no casting or coercion (and thus no truthy/falsey non-bool values), it's just built-in functions like `int _floor(float f)`

The primitive types are `int`, `float`, `bool`, `sprite`, `model`, `font`, `sound`, and `string`.

There are three functions for drawing (with a bunch of overloads I'd guess for more fine-grained drawing, like rotating, scaling, or even setting the blend mode of a sprite):
- `draw_sprite(sprite s, float x, float y)`
  - Depends on `set_viewport(float x, float y, float a)` (viewport is just the word for 2D camera here)
- `draw_model(model m, float x, float y, float z)`
  - Depends on `set_camera(float x, float y, float z, float a_x, float a_y, float a_z)`
- `draw_string(string s, float size, float x, float y)`
  - Depends on `set_font(font f)`

Maaaaybe also `draw_model_icon` which renders the model as if it were a sprite, independent of the camera.

### TODO to figure out

- Arrays (probably dynamically resizing)
- ADTs (probably structs)
