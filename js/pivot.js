// The user-specified point about which the texture coordinates are scaled.
//
// It is stored in normalised parameter coordinates, s and t in [0,1], which
// are exactly the texture coordinates the Model writes. Converting to the
// surface parameters is therefore a single linear map, and the same pair of
// numbers serves both as the centre of the texture transform and as the
// position of the on-screen marker.
//
// Keys: A/D move the point along u, W/S move it along v. Movement is
// continuous while the key is held, and the step is scaled by the frame time
// so the speed does not depend on the frame rate.

export class Pivot {
    constructor(speed = 0.35) {
        this.s = 0.5;
        this.t = 0.5;
        this.speed = speed;          // units of the [0,1] domain per second
        this.held = new Set();

        const code = e => e.code;
        window.addEventListener('keydown', e => {
            if (!TRACKED.has(code(e))) return;
            this.held.add(code(e));
            e.preventDefault();      // stop W/S/A/D from scrolling the page
        });
        window.addEventListener('keyup', e => this.held.delete(code(e)));
        // A key released while the window is not focused never fires keyup.
        window.addEventListener('blur', () => this.held.clear());
    }

    update(dt) {
        const d = this.speed * dt;
        let moved = false;
        if (this.held.has('KeyD')) { this.s += d; moved = true; }
        if (this.held.has('KeyA')) { this.s -= d; moved = true; }
        if (this.held.has('KeyW')) { this.t += d; moved = true; }
        if (this.held.has('KeyS')) { this.t -= d; moved = true; }
        if (moved) {
            // Clamp rather than wrap: the point marks a place on a finite
            // patch of surface, and wrapping would make it jump across it.
            this.s = Math.min(1, Math.max(0, this.s));
            this.t = Math.min(1, Math.max(0, this.t));
        }
        return moved;
    }

    // Normalised coordinates -> the parameters the surface is defined on.
    toSurface(domain) {
        return [
            domain.uMin + (domain.uMax - domain.uMin) * this.s,
            domain.vMin + (domain.vMax - domain.vMin) * this.t,
        ];
    }
}

const TRACKED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
