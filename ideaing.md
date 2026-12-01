# declarative programming game engine

built on nodes with relationships and constraints; one little imperative change can propagate through the whole tree as nodes adjust themselves to fit the new data

the data stored by a node is accessible to all and only its descendents

nodes (that have transforms) don't inherit transforms from their parent unless the parent is a TransformGroup; the parent-child relationship is primarily for sharing data

there's also just a bare Group node that does literally nothing

```
Data { menuOpen = false; timer = 35; }
↳Text { text = "timer: " + timer; } // runs before rendering; is not allowed to mutate data, and no other node is allowed to mutate this node's properties
↳OnFrame { timer++; } // runs every frame; can mutate data
↳OnKey<Esc> { menuOpen = !menuOpen; }
```
