// Mouse orbit + wheel zoom. Two Euler angles are enough here and they keep
// the surface upright, which a full arcball would not.

export class Orbit {
    constructor(canvas, onChange) {
        this.yaw = 0.6;
        this.pitch = -0.35;
        this.distance = 7;
        let dragging = false, lastX = 0, lastY = 0;

        canvas.addEventListener('mousedown', e => {
            dragging = true; lastX = e.clientX; lastY = e.clientY;
        });
        window.addEventListener('mouseup', () => { dragging = false; });
        window.addEventListener('mousemove', e => {
            if (!dragging) return;
            this.yaw   += (e.clientX - lastX) * 0.01;
            this.pitch += (e.clientY - lastY) * 0.01;
            // Stop the camera from rolling over the poles.
            this.pitch = Math.max(-Math.PI / 2 + 0.01,
                         Math.min(Math.PI / 2 - 0.01, this.pitch));
            lastX = e.clientX; lastY = e.clientY;
            onChange();
        });
        canvas.addEventListener('wheel', e => {
            e.preventDefault();
            this.distance *= Math.exp(e.deltaY * 0.001);
            this.distance = Math.max(1.5, Math.min(40, this.distance));
            onChange();
        }, { passive: false });
    }
}
