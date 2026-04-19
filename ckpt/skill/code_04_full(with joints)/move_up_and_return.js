/** 
    * Moves the robotic arm upward by a specified distance in mm (limited to 5 cm) and then returns to the original position.
    */
   
async function move_up_and_return(distance_mm) {
    try {
        // Convert mm to robot units (1 cm = 10 units)
        const distance_units = distance_mm * 10;

        // Move upward by the specified distance
        await bot.move(0, 0, Math.min(distance_units, 50), 0.25); // Limit movement to 50 units (5 cm)

        // Return to the original position
        await bot.move(0, 0, -Math.min(distance_units, 50), 0.25);

        return { success: true };
    } catch (error) {
        // Safety reset in case of failure
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}