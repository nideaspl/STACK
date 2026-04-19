/** 
    * Performs a triangular motion horizontally without grasping any object. The motion is parameterized by distance and speed.
    */
   
async function triangular_motion_horizontal(motionDistance = 30, motionSpeed = 0.25) {
    try {
        // Perform triangular motion horizontally

        // Move to the first vertex of the triangle
        await bot.move(motionDistance, 0, 0, motionSpeed);

        // Move to the second vertex of the triangle
        await bot.move(-motionDistance / 2, motionDistance, 0, motionSpeed);

        // Move to the third vertex of the triangle
        await bot.move(-motionDistance / 2, -motionDistance, 0, motionSpeed);

        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}