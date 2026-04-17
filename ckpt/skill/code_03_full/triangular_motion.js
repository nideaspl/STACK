/** 
    * Performs a triangular motion horizontally with a specified base length and speed. The motion starts from the current position, moves forward, diagonally, and returns to the starting point.
    */
   
async function triangular_motion(base_length = 100, speed = 0.25) {
    try {
        // Move forward to the first vertex of the triangle
        await bot.move(base_length, 0, 0, speed);

        // Move diagonally to the second vertex
        await bot.move(-base_length / 2, base_length, 0, speed);

        // Return to the starting point
        await bot.move(-base_length / 2, -base_length, 0, speed);

        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}