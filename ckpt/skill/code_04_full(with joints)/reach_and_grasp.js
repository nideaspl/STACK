/** 
    * Reaches an object using base and shoulder, announces 'Target reached', and opens the gripper at the end. The object name and steps are parameters.
    */
   
async function reach_and_grasp(objectName, steps) {
    // Step 1: Reach the object using base and shoulder
    await reach_object_with_base_and_shoulder(objectName, steps);

    // Step 2: Announce target reached
    await bot.speakToHuman("Target reached.");

    // Step 3: Open the gripper
    await bot.openGripper();
}