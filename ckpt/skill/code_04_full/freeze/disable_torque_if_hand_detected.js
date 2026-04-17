/** 
    * Disables the robot's torque safely if a human hand is detected in the camera's field of view.
    */
   
async function disable_torque_if_hand_detected() {
    try {
        const handDetected = await bot.isHandDetected();
        if (handDetected) {
            await bot.speakToHuman("Human hand detected. Disabling torque for safety.");
            await bot.countDownThreeTwoOne();
            await bot.disableTorque();
            return { success: true };
        } else {
            return { success: false, reason: "No human hand detected." };
        }
    } catch (error) {
        await bot.speakToHuman("Error occurred while checking for human hand or disabling torque.");
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}