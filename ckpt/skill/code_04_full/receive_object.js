/** 
    * Receives an object from a human by detecting, approaching, and grasping it safely.
    */
   
async function receive_object(object_name, grasp_distance_threshold = 0.2) {
    try {
        // Step 1: Start monitoring the object
        await bot.startMonitoringObject(object_name);

        // Step 2: Detect the object
        let isDetected = await bot.isObjectDetected(object_name);
        if (!isDetected) {
            await bot.speakToHuman(`I cannot detect the ${object_name}. Please ensure it is visible.`);
            return { success: false, reason: `Object ${object_name} not detected.` };
        }

        // Step 3: Approach the object until within grasping distance
        let distance = await bot.distanceBetweenObjects(object_name, "robot");
        while (distance > grasp_distance_threshold) {
            await bot.move(10, 0, 0, 0.25); // Move forward incrementally
            await sleep(500); // Wait before rechecking
            distance = await bot.distanceBetweenObjects(object_name, "robot");
        }

        // Step 4: Open the gripper to prepare for receiving
        await bot.openGripper();
        await bot.speakToHuman(`Please place the ${object_name} in my gripper.`);

        // Step 5: Wait for the human to place the object
        let handDetected = await bot.isHandDetected();
        while (!handDetected) {
            await sleep(500); // Wait and recheck
            handDetected = await bot.isHandDetected();
        }

        // Step 6: Close the gripper to secure the object
        await bot.closeGripper();
        const isGripperClosed = await bot.isGripperClosed();
        if (!isGripperClosed) {
            await bot.speakToHuman(`Failed to grasp the ${object_name}. Please try again.`);
            return { success: false, reason: `Gripper failed to close on ${object_name}.` };
        }

        await bot.speakToHuman(`I have successfully received the ${object_name}.`);
        return { success: true };
    } catch (error) {
        await bot.resetPosition();
        return { success: false, reason: error.message };
    }
}