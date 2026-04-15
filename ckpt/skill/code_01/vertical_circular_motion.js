/**
 * Perform vertical circular motion.
 */
async function vertical_circular_motion(radius = 50, steps = 36) {
    const angleIncrement = (2 * Math.PI) / steps;

    for (let i = 0; i < steps; i++) {
        const angle = i * angleIncrement;

        const x = 0;
        const y = radius * Math.cos(angle);
        const z = radius * Math.sin(angle);

        await move_to(x, y, z);
        await sleep(100);
    }
}
