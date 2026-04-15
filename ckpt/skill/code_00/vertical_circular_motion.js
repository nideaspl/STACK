/**
 * Skill to do a vertical circular motion.
 */
async function vertical_circular_motion() {
    const radius = 50; // 5cm radius
    const steps = 36; // Number of steps in the circle
    const angleIncrement = (2 * Math.PI) / steps;

    for (let i = 0; i < steps; i++) {
        const angle = i * angleIncrement;
        const x = 0; // No forward/backward movement
        const y = radius * Math.cos(angle); // Left/right movement
        const z = radius * Math.sin(angle); // Up/down movement

        await bot.moveTo(x, y, z);
        await sleep(100);
    }
}