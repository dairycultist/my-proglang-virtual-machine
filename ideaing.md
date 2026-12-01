# declarative programming game engine

built on nodes with relationships and constraints; one little imperative change can propagate through the whole tree as nodes update themselves to reflect the new data

Generally, nodes don't inherit transforms from their parent; the parent-child relationship is primarily for sharing data. The data stored by a data node is directly accessible to all and only its descendants; siblings communicate by passing data through a shared ancestor data node. Store data above you so you can share it with others!! You should only have to look UP to find data you need for processing; nodes below or beside you should put their data up there that you need!

Figuring out initialization order is gonna be really important (for data initialization. reflection of child nodes needs to be set up before those reflections are used, ancestor data nodes should be loaded before their descendant data nodes so that the latter's initialization can depend on the former's).

**Special data types:**
- Alert : literally just a boolean except it automatically sets itself to false after one frame.
- Node : lets you store a node, which allows nodes that don't have a familial relationship with that node to still access that node. reflection!
- AnimationState : composed of a string `name` representing what animation to be currently playing, a float `time` (doesn't wrap, but will be modulo-ed by whatever AnimationEvent is using it to keep track of where to play the animation), and a float `deltaTime` which determines how much the time variable changes per second

## Nodes

Nodes are the veins of your program, their structure in the node tree determining where blood (data) comes from and where it can go. The code that nodes contain are the organs; they store, access, change, and themselves change from the blood (data). Some nodes have intrinsic properties that determine how they *look* (only the node's own code can directly access/mutate these; other nodes can only do so indirectly through shared data the code depends on) -- your skin is an organ, too, and its color can be changed by your liver (if it's, well, diseased) because of the blood they share!

Nodes have a parent node, an arbitrary amount of child nodes, a body of code that runs in a certain context and does not maintain a state itself (100% private to this node), and private properties that this node's code can mutate. A node's personal properties are prefixed with `_` to distinguish them from properties exposed by ancestor data nodes (which may not be prefixed with such).

**Data nodes** run their code when they're instantiated in order to initialize their data; after that, they only store data for other nodes to access and do not run further code. They are the only node type that can flag variables they declare with `property`, indicating they persist after the code terminates. An error occurs if a descendant data node of a data node X declares a property whose name has already been declared by X. A warning occurs if a node does the same but with a local variable (taking away the code's ability to access that property).

**Graphical nodes** run their code before rendering solely to update how they look based on the data. These run in the editor, meaning you can change data node's properties and see how it changes the visuals in real time.

**Event nodes** run their code in response to some event (an input, a frame, whatever).
- **AnimationEvent** Procedural animation is going to be more than enough for most animations (*especially* UI). But for complex animations, you may want a more artist-oriented system. Instead of running code you write, this node comes with a convenient GUI editor for animating properties this node has access to (like Godot's). It must be linked to an AnimationState property somewhere in its ancestry to determine what animation to play and how.

**Group nodes** run their code before rendering, like graphical nodes; they are able to influence their children in certain set ways.
- **Group** has no special functionality. You can iterate over all its children in its code though!
- **TransformGroup** when this node modifies its `transform` property, the corresponding transformation is copied onto its descendants (given they have the `transform` property)
- **VisibilityGroup** the `visible` property of this group is copied to all its descendants, wherein if false, all graphical node children will stop rendering/updating

|                                                                  | Data | Graphical | Event | Group |
|------------------------------------------------------------------|------|-----------|-------|-------|
| Its own properties                                               | R/W  | R/W       | R/W   | R/W   |
| Ancestor data nodes' properties                                  | R/W  | R         | R/W   | R/W   |
| Properties of nodes stored in<br>ancestor data nodes' properties | R/W  | R         | R/W   | R/W   |
| Descendant nodes' properties                                     | ❌   | ❌        | ❌    | R/W   |

## Example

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
