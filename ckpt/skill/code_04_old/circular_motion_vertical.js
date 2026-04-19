/** 
    * Performs a circular motion vertically, parameterized by radius, speed, and steps.
    */
   
async function circular_motion_vertical(radius = 30, motionSpeed = 0.25, steps = 36) {
    try {
        const angleStep = (2 * Math.PI) / steps;
        for (let i = 0; i < steps; i++) {
            const x = radius * Math.cos(i * angleStep);
            const z = radius * Math.sin(i * angleStep);
            await bot.move(x, 0, z, motionSpeed);
        }
        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}