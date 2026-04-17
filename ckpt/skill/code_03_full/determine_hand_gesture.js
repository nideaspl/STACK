/** 
    * Determines the type of hand gesture (e.g., 'grasped', 'pre-grasp', or 'none') using the robot's perception system.
    */
   
async function determine_hand_gesture() {
    try {
        // Identify the type of hand gesture
        const gestureType = await bot.handGestureType();

        // Return the result as a structured object
        return { success: true, gesture: gestureType };
    } catch (error) {
        // Handle any errors during gesture detection
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}