/** 
    * Approaches an object, grasps it, performs a triangular motion, and verifies grasp stability.
    */
   
async function triangular_motion_with_grasp(object_name) {
    try {
        // Step 1: Approach the object and open the gripper
        const approachResult = await approach_and_open_gripper(object_name, 0.15);
        if (!approachResult.success) {
            return { success: false, reason: "Failed to approach the object." };
        }

        // Step 2: Close the gripper to grasp the object
        await bot.closeGripper();

        // Step 3: Perform triangular motion
        const motionDistance = 30; // 30 mm
        const motionSpeed = 0.25; // Default speed

        // Move to the first vertex of the triangle
        await bot.move(motionDistance, 0, 0, motionSpeed);
        await bot.move(-motionDistance / 2, motionDistance, 0, motionSpeed);
        await bot.move(-motionDistance / 2, -motionDistance, 0, motionSpeed);

        // Step 4: Verify grasp stability
        const verifyResult = await verify_grasp(object_name, 0.05);
        if (!verifyResult.success) {
            return { success: false, reason: "Grasp verification failed." };
        }

        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}