# declarative programming game engine

built on nodes with relationships and constraints; one little imperative change can propagate through the whole tree as nodes update themselves to reflect the new data

The data stored by a data node is directly accessible to all and only its descendants; siblings communicate by passing data through a shared ancestor data node.

Generally, nodes don't inherit transforms from their parent; the parent-child relationship is primarily for sharing data.

A node's personal properties are prefixed with `_` to distinguish them from properties exposed by ancestor data nodes. Nodes are not able to mutate each other's personal properties, except: data nodes can be mutated by their descendants, and group nodes can mutate their descendants.

For the sake of completeness, I will have a way of accessing any node via an absolute path, letting you modify data of data nodes you aren't a descendant of, instance children into certain branches, etc.

**Data nodes** run their code when they're instantiated in order to initialize their data; after that, they only store data for other nodes to access and do not run further code. They are the only node type that can flag variables they declare with `property`, indicating they persist after the code terminates.

**Graphical nodes** run their code before rendering; they're not allowed to mutate external data.

**Event nodes** run their code in response to some event (an input, a frame, whatever); they can mutate data they have access to.

**Group nodes** run their code before rendering, like graphical nodes; they are able to influence their children in certain set ways.
- **Group** does literally nothing
- **TransformGroup** when this node modifies its `transform` property, the corresponding transformation is copied onto its descendants (given they have the `transform` property)
- **ActivationGroup** the `active` property of this group is copied to all its descendants, wherein if false, all graphical node children will stop rendering/updating, and all event node children will stop responding to events
- **VisibilityGroup** the `visible` property of this group is copied to all its descendants, wherein if false, all graphical node children will stop rendering/updating

```
Data { property menuOpen = false; intermediary = 5 * 3; property timer = intermediary; property selectedRoom = 2; property creatures = ["bunny","cat"]; }
↳Text { _text = floor(timer / 3600) + "AM"; }
↳OnFrame { timer++; }
↳OnKey<Esc> { menuOpen = !menuOpen; }
↳OnKey<A> { selectedRoom--; }
↳OnKey<D> { selectedRoom++; }
↳Group
 ↳Data { property inRoom = 3; property enabled = true; property name = "bunny"; }
  ↳ActivationGroup { _active = enabled and creatures.contains(name); }
   ↳Sprite { _visible = menuOpen and selectedRoom == inRoom; }
   ↳OnFrame { ... }
 ↳Data { property inRoom = 5; property enabled = true; property name = "cat"; }
  ↳ActivationGroup { _active = enabled and creatures.contains(name); }
   ↳Sprite { _visible = menuOpen and selectedRoom == inRoom; }
   ↳OnFrame { ... }
```
