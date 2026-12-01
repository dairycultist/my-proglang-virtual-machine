# declarative programming game engine

built on nodes with relationships and constraints; one little imperative change can propagate through the whole tree as nodes update themselves to reflect the new data

the data stored by a node is directly accessible to all and only its descendants. siblings can communicate by passing data through a shared parent data node, by iterating over the children of their parent, by getting each other's nodes via absolute paths ($path/to/node)...

nodes (that have transforms) don't inherit transforms from their parent unless the parent is a TransformGroup; the parent-child relationship is primarily for sharing data

there's also just a bare Group node that does literally nothing

data nodes run their code when they're instantiated in order to initialize themself; otherwise, they don't do anything, only storing data for other nodes to access

graphical nodes run their code before rendering; they're not allowed to mutate data in data nodes, and no other node is allowed to mutate a graphical node's properties

event nodes run their code in response to some event (an input, a frame, whatever); can mutate data in data nodes

```
Data { menuOpen = false; timer = 35; selectedRoom = 2; }
↳Text { text = floor(timer / 3600) + "AM"; }
↳OnFrame { timer++; }
↳OnKey<Esc> { menuOpen = !menuOpen; }
↳OnKey<A> { selectedRoom--; }
↳OnKey<D> { selectedRoom++; }
↳Group
 ↳Data { inRoom = 3; }
  ↳Sprite { visible = menuOpen and selectedRoom == inRoom; }
  ↳OnFrame { ... }
 ↳Data { inRoom = 5; }
  ↳Sprite { visible = menuOpen and selectedRoom == inRoom; }
  ↳OnFrame { ... }
```
