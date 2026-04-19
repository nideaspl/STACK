/** 
    * Perform a quick triangular motion horizontally for a specified duration.
    */
   
async function triangular_motion(duration = 10000, speed = 0.5) {
    const startTime = Date.now();
    while (Date.now() - startTime < duration) {
        // Move to the first vertex of the triangle
        await bot.move(20, 0, 0, speed);
        await bot.move(-10, 10, 0, speed);
        await bot.move(-10, -10, 0, speed);
    }
    return { success: true };
}