/** 
    * Performs a triangular motion horizontally for a specified duration, side length, and speed.
    */
   
async function perform_triangular_motion(duration, side_length, speed) {
    const startTime = Date.now();

    while (Date.now() - startTime < duration * 1000) {
        // Move to the first vertex of the triangle
        await bot.move(side_length, 0, 0, speed);

        // Move to the second vertex of the triangle
        await bot.move(-side_length / 2, side_length * Math.sqrt(3) / 2, 0, speed);

        // Return to the starting point
        await bot.move(-side_length / 2, -side_length * Math.sqrt(3) / 2, 0, speed);
    }
}