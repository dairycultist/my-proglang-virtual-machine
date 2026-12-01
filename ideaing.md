# declarative programming game engine

built on nodes with relationships and constraints; one little imperative change can propagate through the whole tree as nodes update themselves to reflect the new data

the data stored by a node is directly accessible to all and only its descendants. siblings communicate by passing data through a shared parent data node

nodes (that have transforms) don't inherit transforms from their parent unless the parent is a TransformGroup; the parent-child relationship is primarily for sharing data

**data nodes** run their code when they're instantiated in order to initialize themself; otherwise, they don't do anything, only storing data for other nodes to access

**graphical nodes** run their code before rendering; they're not allowed to mutate data in data nodes, and no other node is allowed to mutate a graphical node's properties

**event nodes** run their code in response to some event (an input, a frame, whatever); can mutate data in data nodes

**group nodes** run their code before rendering, like graphical nodes; they are able to influence their children in certain set ways
- **Group** does literally nothing
- **TransformGroup** any transformations this group undergoes are copied onto its descendants
- **ActivationGroup** if the `active` property is set to false, all graphical node children will stop rendering/updating, and all event node children will stop responding to events

```
Data { menuOpen = false; timer = 35; selectedRoom = 2; creatures=["bunny","cat"] }
↳Text { text = floor(timer / 3600) + "AM"; }
↳OnFrame { timer++; }
↳OnKey<Esc> { menuOpen = !menuOpen; }
↳OnKey<A> { selectedRoom--; }
↳OnKey<D> { selectedRoom++; }
↳Group
 ↳Data { inRoom = 3; enabled = true; name = "bunny"; }
  ↳ActivationGroup { active = enabled and creatures.contains(name); }
   ↳Sprite { visible = menuOpen and selectedRoom == inRoom; }
   ↳OnFrame { ... }
 ↳Data { inRoom = 5; enabled = true; name = "cat"; }
  ↳ActivationGroup { active = enabled and creatures.contains(name); }
   ↳Sprite { visible = menuOpen and selectedRoom == inRoom; }
   ↳OnFrame { ... }
```
