/** 
    * Hold an object in the gripper and perform a shaking motion using triangular movement for a specified duration.
    */
   
async function hold_and_shake(object_name, amplitude, speed, duration) {
    // Step 1: Close the gripper to hold the object
    await bot.closeGripper();

    // Step 2: Perform triangular motion for the specified duration
    const startTime = Date.now();
    while (Date.now() - startTime < duration * 1000) {
        await triangular_motion(amplitude, speed);
    }

    // Step 3: Stop shaking (optional: open gripper if needed)
    // await bot.openGripper();
}