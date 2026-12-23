# Moving the sprites that came still

`rigs/<form>.json` says, by hand, what moves on one Pokemon. `rig.py` turns the still sprite and its rig into a 4.8 second loop, for the normal and the shiny colours, and `make.py` writes it as `sprites/ani/<form>.gif` and `sprites/ani-shiny/<form>.gif`.

    python tools/animate/look.py <folder> <form> ...            the sprite nine times its size on a numbered grid (0 to 95, x right, y down), to write a rig from
    python tools/animate/make.py --check <folder> <form> ...    one picture: first the parts in colour, then eleven frames of the loop (the 9th and 10th are the blink)
    python tools/animate/make.py <form> ... | --all             the GIFs

## A rig

    {"kind": "stand", "breath": 2, "eyes": [[x0, y0, x1, y1]],
     "parts": [{"n": "tail", "poly": [[x, y], ...], "at": [x, y], "move": "swing", "amp": 6, "beat": 1, "phase": 0.2, "lag": 0.3}]}

- **kind**: how the body lives. `stand` and `heavy` breathe with the feet planted (`heavy` is broad), `coil` sways like a snake, `float` hangs in the air, `fly` bobs on its wing beat. **breath**: how many pixels it rises (1 to 3; 2 for most, 1 for small ones).
- **fill** (default 4): how many pixels the body is carried on under a part that moves away. Raise it (6 to 24) for a slit that will not close; it is drawn over parts marked `behind`.
- **eyes**: a box round each open eye, corners included, as tight as it can be. They blink, and go where the part under them goes. Leave out for no eyes, closed eyes, or eyes of light.
- **parts**: 2 to 6 of them, whatever the eye expects to move: tail, ears, arms, wings, flames, leaves, hair, cannons, tentacles, a head on a clear neck.
  - **poly**: a rough outline round the part, a pixel or two outside its dark edge, and cut across it at the joint. Whole patches of colour mostly inside come along by themselves, patches mostly outside stay. `"exact": true` turns that off and takes just what is inside: for fire, water, leaves, fur and anything without a dark outline.
  - **at**: the joint, on the body, a little inside it. It stays still.
  - **move** and **amp**: `swing` turns on the joint, amp in degrees: 3 to 5 for heavy or short things, 5 to 8 for arms and ears, up to 10 for thin tails. **lag** (0 to 0.35) bends it like a whip: 0 for stiff things (cannons, claws, heads), 0.2 to 0.3 for tails, ears, ribbons. `flap` is a swing that folds, for wings: 9 to 16. `flicker` is fire or gas: amp 2 to 4 pixels, **dir** the way it burns, beat 4 or 5. `sway` leans in place, joined along its foot: leaves, hair, grass, antennae standing up, amp 1.5 to 3 pixels. `bob` slides, amp 1 to 2 pixels, **dir**: only for things not joined on (orbiting stones, a floating crown).
  - **beat**: how many times in the loop, whole numbers only. 1 is slow and heavy, 2 is easy, 4 to 6 is a wing or fire. **phase** (0 to 1) sets parts apart so they never move as one: give each its own.
  - **behind**: true when the part goes behind the body (a far arm, a tail or wings behind the back).

## What makes one good

The biggest thing on it moves the most and the slowest. Nothing tears: where a part leaves the body there is no hole and no doubled outline. If a joint shows a gap, move `at` further into the body or lower `amp`. If a part drags a piece of the body along, or leaves its outline behind, mend the `poly`. Three good parts are better than six poor ones.
